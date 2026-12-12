# 发布步骤（拿到 GitHub 权限后照此执行）

前置：fine-grained PAT，仓库范围选 177shop-poe2 下新建仓库（建议名 `poe2-desktop-assistant`），
权限 Contents: Read and write + Actions: Read and write。令牌经安全保管库交接，不进聊天/文件。

```bash
# 1) 在 GitHub 建空仓库 poe2-desktop-assistant 后：
git remote add origin https://github.com/177shop-poe2/poe2-desktop-assistant.git
git push -u origin main
# 2) 先手动触发 workflow_dispatch 验证构建能过（产出 artifact）
# 3) 验证通过后打标签发正式 Release：
git tag v0.1.0 && git push origin v0.1.0
# 4) Release 出包后回填网站下载页 poe2-desktop-tools.html 的下载按钮
#    （链接指向 GitHub Releases 资产，注明确切体积与 SHA256）
```

注意：首构建可能暴露 Rust 依赖/权限声明小问题（云端无 Rust 工具链未本地编译），
按 Actions 日志修一轮即可，逻辑层已有 Node 自测兜底。
