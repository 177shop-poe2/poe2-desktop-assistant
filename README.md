# 流放之路2桌面助手 · 177SHOP

177shop.com 出品的《流放之路 2》桌面小工具，一个安装包四件功能：

| 功能 | 说明 |
|---|---|
| 过滤器管理器 | 把本站[过滤器制作工具](https://177shop.com/poe2-filter-maker.html)生成的 `.filter` 和语音包 `.mp3` 一键装进游戏目录（`文档\My Games\Path of Exile 2`），覆盖前自动留 `.bak` |
| 悬浮计算器 | `Ctrl+Shift+C` 呼出置顶小窗，武器 DPS 对比 + 抗性达标检查，游戏里不切窗口 |
| 开荒计时悬浮窗 | `Ctrl+Shift+T` 呼出置顶计时窗，章节打点记录每章用时 |
| 剪贴板装备解析 / 伴随提示悬浮窗（Ctrl+Shift+G/N/H） | 游戏里对装备按 `Ctrl+C`，助手读剪贴板自动算面板 DPS、暴击期望、抗性、生命（简中/英文文本都认） |

## 红线

**不读游戏内存、不注入、不自动化操作。** 只做文件写入（游戏配置目录）、剪贴板读取、置顶悬浮窗三件事，不碰游戏进程。

## 下载

官网下载页：https://177shop.com/poe2-desktop-tools.html
或到本仓库 Releases 下载最新 NSIS 安装包（Windows 10/11 64 位，需 WebView2，Win11 自带）。

安装包暂未做代码签名，Windows SmartScreen 弹出时选「更多信息 → 仍要运行」。介意的话可以自己按下面步骤从源码构建。

## 技术路线

- **Tauri 2**（Rust + 系统 WebView2）：安装包几 MB，远小于 Electron 的上百 MB；前端纯 HTML/CSS/JS 无构建步骤，与 177shop.com 纯静态路线一致。
- 计算逻辑（装备解析/DPS/抗性）在 `src/js/logic.js`，浏览器与 Node 测试共用一份，`node tests/logic.test.js` 自测。
- Windows 包由 **GitHub Actions windows runner** 构建（云端 Linux 交叉编译 WebView2/NSIS 不现实）：推 `v*` 标签自动发 Release，手动触发产出 artifact。

## 本地开发

```bash
npm install
npm test            # 逻辑自测
npx tauri dev       # 开发运行（需 Rust 工具链）
npx tauri build     # 打包（Windows 上产出 NSIS 安装包）
```

## 免责声明

本站为玩家自制工具站，与 Grinding Gear Games 无关；《流放之路》及《Path of Exile》为 Grinding Gear Games 的商标。工具数值仅供参考，以游戏内实际为准。
