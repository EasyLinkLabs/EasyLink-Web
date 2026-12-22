# EasyLink-Web

English · [简体中文](README.zh-CN.md)

The [English website](https://easylinklabs.github.io/EasyLink-Web/en.html) and [Chinese website](https://easylinklabs.github.io/EasyLink-Web/) provide direct downloads and setup instructions for [EasyLink](https://github.com/EasyLinkLabs/EasyLink).

[Try the Chinese UI prototype](https://easylinklabs.github.io/EasyLink-Web/demo/v2/) · [V1](https://easylinklabs.github.io/EasyLink-Web/demo/). All transfers and media are simulated. Run `python3 tests/check_demo.py` with Playwright and Chromium for the walkthrough tests. Icons are from [Lucide](demo/lucide-license.txt).

## Preview locally

Run `python3 -m http.server 8080 --bind 127.0.0.1` in this directory. Open [English](http://127.0.0.1:8080/en.html) or [Simplified Chinese](http://127.0.0.1:8080/). Both pages work without JavaScript.

## Downloads and deployment

The English page links to the latest paired Android and Windows release. The Chinese page also uses [downloads.js](downloads.js) to show version history and check for newer previews. Apple builds have separate developer release tags. Update the English links and warnings when promoting a new Apple preview.

Install Python Playwright and Chromium, then run `python3 tests/check_site.py` to check local layouts, release selection and download links. The [Pages workflow](.github/workflows/pages.yml) stages public files and verifies the checksums of the standalone Windows test pages before deployment.
