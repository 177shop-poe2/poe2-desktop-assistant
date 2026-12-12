// 177shop 流放之路2桌面助手（Tauri 2）
// 红线：不读游戏内存、不注入、不自动化操作。只做三件事：
// 1) 把 .filter/.mp3 写进游戏配置目录；2) 读剪贴板文本；3) 置顶悬浮窗。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use base64::{engine::general_purpose::STANDARD, Engine as _};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

#[derive(Serialize)]
struct DirInfo {
    path: String,
    exists: bool,
}

#[derive(Deserialize)]
struct InstallFile {
    name: String,
    base64: String,
}

/// 游戏配置目录：文档\My Games\Path of Exile 2（国际服/国服客户端同路径约定）
fn filter_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let docs = app
        .path()
        .document_dir()
        .map_err(|e| format!("找不到文档目录：{e}"))?;
    Ok(docs.join("My Games").join("Path of Exile 2"))
}

#[tauri::command]
fn game_filter_dir(app: AppHandle) -> Result<DirInfo, String> {
    let dir = filter_dir(&app)?;
    Ok(DirInfo {
        exists: dir.is_dir(),
        path: dir.to_string_lossy().into_owned(),
    })
}

#[tauri::command]
fn list_filters(app: AppHandle) -> Result<Vec<String>, String> {
    let dir = filter_dir(&app)?;
    let mut names = Vec::new();
    if dir.is_dir() {
        for entry in std::fs::read_dir(&dir).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            let name = entry.file_name().to_string_lossy().into_owned();
            if name.to_lowercase().ends_with(".filter") {
                names.push(name);
            }
        }
    }
    names.sort();
    Ok(names)
}

/// 只允许 .filter / .mp3，且文件名不带路径，防写到目录外。
fn safe_name(name: &str) -> Result<String, String> {
    let base = name.rsplit(['/', '\\']).next().unwrap_or(name).trim();
    let lower = base.to_lowercase();
    if base.is_empty() || base.contains("..") {
        return Err(format!("文件名不合法：{name}"));
    }
    if !(lower.ends_with(".filter") || lower.ends_with(".mp3")) {
        return Err(format!("只允许安装 .filter / .mp3：{name}"));
    }
    Ok(base.to_string())
}

#[tauri::command]
fn install_files(app: AppHandle, files: Vec<InstallFile>) -> Result<Vec<String>, String> {
    let dir = filter_dir(&app)?;
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建游戏目录失败：{e}"))?;
    let mut installed = Vec::new();
    for f in files {
        let name = safe_name(&f.name)?;
        let bytes = STANDARD
            .decode(f.base64.as_bytes())
            .map_err(|e| format!("文件解码失败 {name}：{e}"))?;
        // 覆盖前留一份 .bak，装错能找回
        let target = dir.join(&name);
        if target.exists() {
            let _ = std::fs::copy(&target, dir.join(format!("{name}.bak")));
        }
        std::fs::write(&target, bytes).map_err(|e| format!("写入失败 {name}：{e}"))?;
        installed.push(name);
    }
    Ok(installed)
}

#[tauri::command]
fn read_clipboard(app: AppHandle) -> Result<String, String> {
    app.clipboard()
        .read_text()
        .map_err(|e| format!("剪贴板读取失败：{e}"))
}

/// 只读游戏日志尾部（识别等级/区域）：不注入、不读内存。
#[tauri::command]
fn read_client_log(app: AppHandle) -> Result<String, String> {
    let docs = app.path().document_dir().map_err(|e| e.to_string())?;
    let base = docs.join("My Games").join("Path of Exile 2");
    for cand in [
        base.join("logs").join("Client.txt"),
        base.join("logs").join("LatestClient.txt"),
        base.join("Client.txt"),
    ] {
        if cand.is_file() {
            let data = std::fs::read(&cand).map_err(|e| e.to_string())?;
            let start = data.len().saturating_sub(256 * 1024);
            return Ok(String::from_utf8_lossy(&data[start..]).into_owned());
        }
    }
    Err("未找到游戏日志 Client.txt（进游戏走几步再试）".to_string())
}

/// 打开/聚焦置顶悬浮窗（kind = calc | timer | guide）
#[tauri::command]
fn open_overlay(app: AppHandle, kind: String) -> Result<(), String> {
    let label = format!("overlay-{kind}");
    if let Some(win) = app.get_webview_window(&label) {
        let _ = win.show();
        let _ = win.set_focus();
        return Ok(());
    }
    let (title, w, h) = match kind.as_str() {
        "timer" => ("开荒计时", 300.0, 380.0),
        "guide" => ("伴随提示", 340.0, 420.0),
        _ => ("DPS 计算器", 360.0, 340.0),
    };
    // 注意：打包版 WebviewUrl::App 带 #锚点会加载不到资源（白屏），
    // 类型改用 initialization_script 注入，URL 只给纯路径。
    let kind_js = format!("window.__OVERLAY_KIND__ = '{}';", kind);
    WebviewWindowBuilder::new(&app, &label, WebviewUrl::App("overlay.html".into()))
        .initialization_script(&kind_js)
        .title(title)
        .inner_size(w, h)
        .always_on_top(true)
        .resizable(true)
        .build()
        .map_err(|e| e.to_string())?;
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() != ShortcutState::Pressed {
                        return;
                    }
                    match shortcut.key {
                        Code::KeyN => { let _ = app.emit("guide-next", ()); }
                        Code::KeyH => {
                            if let Some(win) = app.get_webview_window("overlay-guide") {
                                let _ = win.hide();
                            }
                        }
                        Code::KeyG => { let _ = open_overlay(app.clone(), "guide".to_string()); }
                        Code::KeyT => { let _ = open_overlay(app.clone(), "timer".to_string()); }
                        _ => { let _ = open_overlay(app.clone(), "calc".to_string()); }
                    }
                })
                .build(),
        )
        .setup(|app| {
            // Ctrl+Shift+C 计算器 / Ctrl+Shift+T 计时；被占用时静默失败，不影响主窗口
            let calc = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyC);
            let timer = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyT);
            let _ = app.global_shortcut().register(calc);
            let _ = app.global_shortcut().register(timer);
            // 伴随提示：Ctrl+Shift+G 显示 / N 下一步 / H 隐藏
            for code in [Code::KeyG, Code::KeyN, Code::KeyH] {
                let s = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), code);
                let _ = app.global_shortcut().register(s);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            game_filter_dir,
            list_filters,
            install_files,
            read_clipboard,
            read_client_log,
            open_overlay
        ])
        .run(tauri::generate_context!())
        .expect("177shop 桌面助手启动失败");
}
