# EasyLink-Web

EasyLink 易连的简体中文项目介绍页。内容介绍计划中的使用方式和当前进展，APK 和 Windows 测试包由主应用仓库的 GitHub Actions 构建。

直接打开 `index.html` 即可本地浏览，也可以在当前目录运行 `python3 -m http.server 8080 --bind 127.0.0.1` 后访问 http://127.0.0.1:8080/ 。

页面只使用 HTML、CSS 和两份本地 SVG，无需安装前端依赖或联网加载外部资源。发布前请同步核对 [主应用](https://github.com/EasyLinkLabs/EasyLink) 和 [开发计划](https://github.com/EasyLinkLabs/EasyLink-Docs) 的实际状态。

## GitHub Pages

[官网](https://easylinklabs.github.io/EasyLink-Web/) 使用 [Pages 工作流](https://github.com/EasyLinkLabs/EasyLink-Web/actions/workflows/pages.yml) 部署。在 main 更新首页、样式或 SVG 会自动发布，也可以在 Actions 手动运行。新增资源时请同步更新工作流的发布文件清单与触发路径。站内资源保持相对路径，以兼容项目子目录。
