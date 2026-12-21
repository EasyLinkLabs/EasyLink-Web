# EasyLink-Web

EasyLink 易连的简体中文项目介绍页。首页提供安卓和 Windows 测试版下载、文件互传和收件指引、音视频预览与 Windows 11 x64 摄像头、麦克风使用说明。苹果设备指南位于 [#apple](https://easylinklabs.github.io/EasyLink-Web/#apple)，明确区分易连的开发构建和苹果系统的连续互通相机。

部署时从固定提交下载[摄像头自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/dd790a5d68efd773917a5f82a6e89cb198f3efc1/tools/windows/camera-check.html)，核对 SHA-256 后以 `EasyLink-Camera-Check.html` 提供下载。该页仅在本机文件或本机回环地址启用设备查找，官网不会调用摄像头。更新时同步核对工作流的提交和摘要。本地测试下载入口时，先按工作流把该文件放到与 `index.html` 相同的目录。

[麦克风自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/190d96a0851503cb5080d7bac541d53183276497/tools/windows/microphone-check.html)以相同方式固定版本，提供 `EasyLink-Microphone-Check.html` 下载。用户从本地文件启动后单独授权，只读取用户明确选中的虚拟麦克风。自检使用浏览器内的 Opus 解码和电平检测，不录音或外放。官网不会调用麦克风。

下载按钮直接指向 [主应用的最新公开发布](https://github.com/EasyLinkLabs/EasyLink/releases/latest) 中的 `EasyLink-Android.apk` 和 `EasyLink-Setup-x64.exe`。更新版本时请保持这两个附件名不变，并确认下载入口无需登录即可访问。

直接打开 `index.html` 即可本地浏览，也可以在当前目录运行 `python3 -m http.server 8080 --bind 127.0.0.1` 后访问 http://127.0.0.1:8080/ 。

页面只使用 HTML、CSS 和本地图片，无需安装前端依赖或联网加载外部资源。发布前请同步核对 [主应用](https://github.com/EasyLinkLabs/EasyLink) 和 [开发计划](https://github.com/EasyLinkLabs/EasyLink-Docs) 的实际状态。

导航栏和浏览器标签页共用 `mark.svg`。更新图标时，用 Inkscape 导出 iOS 主屏幕图标，并将 `index.html` 中三处图标的 `?v=` 参数改为新 SVG 的 SHA-256 前八位，避免命中旧缓存。

```sh
inkscape mark.svg -w 180 -b '#086557' -y 1 --export-png-color-mode=RGB_8 -o apple-touch-icon.png
```

## GitHub Pages

[官网](https://easylinklabs.github.io/EasyLink-Web/) 使用 [Pages 工作流](https://github.com/EasyLinkLabs/EasyLink-Web/actions/workflows/pages.yml) 部署。在 main 更新首页、样式、SVG 或主屏幕图标会自动发布，也可以在 Actions 手动运行。新增资源时请同步更新工作流的发布文件清单与触发路径。站内资源保持相对路径，以兼容项目子目录。

苹果开发包使用独立的预发布标签，避免改变安卓与 Windows 的 latest 下载。发布时在对应 Apple build checks 的成功提交上创建空的预发布草稿，标签格式为 `apple-v0.6.0-dev.1`。在主仓库运行 [Publish Apple developer preview](https://github.com/EasyLinkLabs/EasyLink/actions/workflows/apple-preview.yml)，输入构建运行 ID 和草稿标签。通过后再同步更新官网两条直链和校验清单。Mac 仅临时签名，iOS IPA 需要开发者签名。
