# EasyLink-Web

[English](README.md) · 简体中文

[EasyLink 官网](https://easylinklabs.github.io/EasyLink-Web/) 提供同页中英文切换、三项功能介绍和四个平台的下载入口。

[体验易连交互原型](https://easylinklabs.github.io/EasyLink-Web/demo/v2/) · [V1](https://easylinklabs.github.io/EasyLink-Web/demo/)。文件传输和音视频均为模拟。安装 Playwright 与 Chromium 后运行 `python3 tests/check_demo.py` 验证手机和电脑操作流程。图标来自 [Lucide](demo/lucide-license.txt)。

## 离线自检

部署时从固定提交下载[摄像头自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/dd790a5d68efd773917a5f82a6e89cb198f3efc1/tools/windows/camera-check.html)，核对 SHA-256 后以 `EasyLink-Camera-Check.html` 提供下载。该页仅在本机文件或本机回环地址启用设备查找，官网不会调用摄像头。更新时同步核对工作流的提交和摘要。本地测试下载入口时，先按工作流把该文件放到与 `index.html` 相同的目录。

[麦克风自检页](https://github.com/EasyLinkLabs/EasyLink-Docs/blob/190d96a0851503cb5080d7bac541d53183276497/tools/windows/microphone-check.html)以相同方式固定版本，提供 `EasyLink-Microphone-Check.html` 下载。用户从本地文件启动后单独授权，只读取用户明确选中的虚拟麦克风。自检使用浏览器内的 Opus 解码和电平检测，不录音或外放。官网不会调用麦克风。

## 版本与下载

Android 和 Windows 下载链接指向 GitHub 最新正式版。Mac 和 iPhone 指向指定的开发预览版，更新时同步修改首页和测试。旧版英文地址跳转至同一首页的英文状态。

安装 Playwright 和 Chromium 后运行 `python3 tests/check_site.py`，验证布局、主题、语言切换和下载链接。
