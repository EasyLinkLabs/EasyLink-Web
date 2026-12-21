# EasyLink-Web

EasyLink 易连的简体中文项目介绍页。首页提供安卓和 Windows 测试版下载、文件互传和收件指引、音视频预览与 Windows 11 x64 虚拟摄像头安装说明。

部署时从固定提交下载[离线自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/dd790a5d68efd773917a5f82a6e89cb198f3efc1/tools/windows/camera-check.html)，核对 SHA-256 后以 `EasyLink-Camera-Check.html` 提供下载。该页仅在本机文件或本机回环地址启用设备查找，官网不会调用摄像头。更新时同步核对工作流的提交和摘要。本地测试下载入口时，先按工作流把该文件放到与 `index.html` 相同的目录。

下载按钮直接指向 [主应用的最新公开发布](https://github.com/EasyLinkLabs/EasyLink/releases/latest) 中的 `EasyLink-Android.apk` 和 `EasyLink-Setup-x64.exe`。更新版本时请保持这两个附件名不变，并确认下载入口无需登录即可访问。

直接打开 `index.html` 即可本地浏览，也可以在当前目录运行 `python3 -m http.server 8080 --bind 127.0.0.1` 后访问 http://127.0.0.1:8080/ 。

页面只使用 HTML、CSS 和本地图片，无需安装前端依赖或联网加载外部资源。发布前请同步核对 [主应用](https://github.com/EasyLinkLabs/EasyLink) 和 [开发计划](https://github.com/EasyLinkLabs/EasyLink-Docs) 的实际状态。

导航栏和浏览器标签页共用 `mark.svg`。更新图标时，用 Inkscape 导出 iOS 主屏幕图标，并将 `index.html` 中三处图标的 `?v=` 参数改为新 SVG 的 SHA-256 前八位，避免命中旧缓存。

```sh
inkscape mark.svg -w 180 -b '#086557' -y 1 --export-png-color-mode=RGB_8 -o apple-touch-icon.png
```

## GitHub Pages

[官网](https://easylinklabs.github.io/EasyLink-Web/) 使用 [Pages 工作流](https://github.com/EasyLinkLabs/EasyLink-Web/actions/workflows/pages.yml) 部署。在 main 更新首页、样式、SVG 或主屏幕图标会自动发布，也可以在 Actions 手动运行。新增资源时请同步更新工作流的发布文件清单与触发路径。站内资源保持相对路径，以兼容项目子目录。
