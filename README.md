# EasyLink-Web

English · [简体中文](README.zh-CN.md)

The [English website](https://easylinklabs.github.io/EasyLink-Web/?lang=en) and [Chinese website](https://easylinklabs.github.io/EasyLink-Web/) provide direct downloads for [EasyLink](https://github.com/EasyLinkLabs/EasyLink).

[Try the Chinese UI prototype](https://easylinklabs.github.io/EasyLink-Web/demo/v2/) · [V1](https://easylinklabs.github.io/EasyLink-Web/demo/). All transfers and media are simulated. Run `python3 tests/check_demo.py` with Playwright and Chromium for the walkthrough tests. Icons are from [Lucide](demo/lucide-license.txt).

## Preview locally

Run `python3 -m http.server 8080 --bind 127.0.0.1` in this directory. Open [English](http://127.0.0.1:8080/?lang=en) or [Simplified Chinese](http://127.0.0.1:8080/). The language switch updates the page in place. All downloads work without JavaScript.

## Downloads and deployment

Android and Windows use GitHub’s latest release links. Update the pinned Apple developer links and tests when promoting a new Apple build. The legacy English URL redirects to the same homepage.

Install Python Playwright and Chromium, then run `python3 tests/check_site.py` to check local layouts, language switching and download links. The [Pages workflow](.github/workflows/pages.yml) stages public files and verifies the checksums of the standalone Windows test pages before deployment.
