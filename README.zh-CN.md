# EasyLink-Web

[English](README.md) · 简体中文

EasyLink 易连的简体中文官网。首页提供四个平台的直达下载、安装和升级说明、文件互传指引、音视频预览与 Windows 11 x64 摄像头、麦克风使用说明。苹果设备指南位于 [#apple](https://easylinklabs.github.io/EasyLink-Web/#apple)，明确区分易连的开发构建和苹果系统的连续互通相机。

[体验易连交互原型](https://easylinklabs.github.io/EasyLink-Web/demo/v2/) · [V1](https://easylinklabs.github.io/EasyLink-Web/demo/)。文件传输和音视频均为模拟。安装 Playwright 与 Chromium 后运行 `python3 tests/check_demo.py` 验证手机和电脑操作流程。图标来自 [Lucide](demo/lucide-license.txt)。

## 离线自检

部署时从固定提交下载[摄像头自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/dd790a5d68efd773917a5f82a6e89cb198f3efc1/tools/windows/camera-check.html)，核对 SHA-256 后以 `EasyLink-Camera-Check.html` 提供下载。该页仅在本机文件或本机回环地址启用设备查找，官网不会调用摄像头。更新时同步核对工作流的提交和摘要。本地测试下载入口时，先按工作流把该文件放到与 `index.html` 相同的目录。

[麦克风自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/190d96a0851503cb5080d7bac541d53183276497/tools/windows/microphone-check.html)以相同方式固定版本，提供 `EasyLink-Microphone-Check.html` 下载。用户从本地文件启动后单独授权，只读取用户明确选中的虚拟麦克风。自检使用浏览器内的 Opus 解码和电平检测，不录音或外放。官网不会调用麦克风。

## 版本与下载

- 安卓按钮指向[客户端最新公开发布](https://github.com/EasyLinkLabs/EasyLink/releases/latest)中的 `EasyLink-Android.apk`。在发布固定签名 APK 前，安卓保留 v0.8.0。新旧签名不同时须先另存收件并验证副本再卸载。
- Windows 独立预览使用 `windows-v0.8.1-preview.1` 下的 `EasyLink-Setup-x64.exe` 和单独的 `SHA256SUMS.txt`。先确认这两个文件可公开下载，再部署网页。只有在 `index.html` 明确选中的预览版才会展示在下载区。脚本读取 `#windows-link` 的标签，一旦主渠道提供相同或更高版本的完整 APK 和 EXE，Windows 将自动切回 `latest/download`，并与安卓共用校验清单。后续请同步更新静态下载地址、说明和标签，为禁用脚本或接口限流的用户保留正确入口。
- Windows 11 x64 的「会议设备设置」按需安装组件。VB-CABLE 标准版来自 VB-Audio，需遵守[厂商许可](https://vb-audio.com/Services/licensing.htm)。网站和主安装包都不分发此驱动。
- 苹果开发包使用独立的预发布标签，避免改变安卓与 Windows 的 latest 下载。发布时在对应 Apple build checks 的成功提交上创建空的预发布草稿，标签格式为 `apple-v0.8.0-dev.1`。在主仓库运行 [Publish Apple developer preview](https://github.com/EasyLinkLabs/EasyLink/actions/workflows/apple-preview.yml)，输入构建运行 ID 和草稿标签。Mac DMG 和备用 ZIP 临时签名且未经公证，iOS IPA 未签名，需要开发者签名。各发布渠道都应附带 `SHA256SUMS.txt`。
- 页面在浏览器本地判断设备，仅强调相应入口并展开其安装说明，不会自动下载安装包。所有选项始终可用。识别结果不会附加到请求。网站通过两次不带登录凭据和来源网址的 GET 请求读取 GitHub 公开版本信息。与其他网络请求一样，GitHub 可以看到客户端 IP、浏览器请求头等信息。
- `downloads.js` 从 GitHub Releases 的 `/latest` 获取安卓和 Windows 版本号，标题沿用 `EasyLink v0.8.0 测试版 · build-N`。标签从旧的 `build-N` 切换为 `v0.8.0`。发布说明中以 `**本轮更新**　` 开头的一行用作纯文本摘要，最长 360 字符。脚本按发布时间排列公开发布列表的第一页，选取最近的完整苹果开发包和最多八条历史记录。忽略草稿、渠道不符、附件不全或下载路径不匹配的记录。
- 发布后同步更新 `index.html` 内的版本号、更新摘要、独立预发布标签和历史记录。禁用脚本、直接打开本地文件、GitHub 限流或请求失败时，原始链接仍可用。网站无法代替安装时的签名验证。

## 本地预览与测试

直接打开 `index.html` 可浏览静态内容。也可以在当前目录运行 `python3 -m http.server 8080 --bind 127.0.0.1` 后访问 http://127.0.0.1:8080/ 。网站无需打包或安装前端依赖。发布前请同步核对[主应用](https://github.com/EasyLinkLabs/EasyLink)和[开发计划](https://github.com/EasyLinkLabs/EasyLink-Docs)的实际状态。

安装 Python Playwright 及 Chromium 后运行 `python3 tests/check_site.py`。测试按 Pages 工作流复制公开文件，使用本地模拟的 GitHub 响应检查设备提示、直链、Windows 独立预览和主渠道切换、历史排序、异常响应、禁用脚本与不同屏宽。若同级存在 EasyLink-Docs 仓库，还会核对两份离线自检页的固定摘要和下载内容，否则只用本地样例测试下载行为。

导航栏和浏览器标签页共用 `mark.svg`。更新图标时，用 Inkscape 导出 iOS 主屏幕图标，并将 `index.html` 中三处图标的 `?v=` 参数改为新 SVG 的 SHA-256 前八位，避免命中旧缓存。

```sh
inkscape mark.svg -w 180 -b '#086557' -y 1 --export-png-color-mode=RGB_8 -o apple-touch-icon.png
```

## GitHub Pages

[官网](https://easylinklabs.github.io/EasyLink-Web/) 使用 [Pages 工作流](https://github.com/EasyLinkLabs/EasyLink-Web/actions/workflows/pages.yml) 部署。在 main 更新首页、下载脚本、样式、SVG 或主屏幕图标会自动发布，也可以在 Actions 手动运行。新增资源时请同步更新工作流的发布文件清单与触发路径。站内资源保持相对路径，以兼容项目子目录。
