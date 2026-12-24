"""Run against a temporary GitHub Pages subdirectory, with no external requests."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
RELEASES = "https://github.com/EasyLinkLabs/EasyLink/releases"
MAIN = ["EasyLink-Android.apk", "EasyLink-Setup-x64.exe", "SHA256SUMS.txt"]
WIN_TAG = "windows-v0.8.1-preview.1"
APPLE = ["EasyLink-macOS.dmg", "EasyLink-macOS.zip", "EasyLink-iOS-unsigned.ipa", "SHA256SUMS.txt"]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def stage(site):
    site.mkdir()
    workflow = (ROOT / ".github/workflows/pages.yml").read_text()
    for name in re.search(r"cp (.+) _site/", workflow)[1].split():
        shutil.copyfile(ROOT / name, site / name)
    shutil.copytree(ROOT / "demo", site / "demo")
    for tool in ["Camera", "Microphone"]:
        source = ROOT.parent / "EasyLink-Docs/tools/windows" / f"{tool.lower()}-check.html"
        name = f"EasyLink-{tool}-Check.html"
        # A standalone clone can test the download behavior with a local fixture.
        data = source.read_bytes() if source.exists() else name.encode()
        if source.exists():
            assert f"{sha256(data).hexdigest()}  _site/{name}" in workflow
        (site / name).write_bytes(data)


def check_browser(browser, url, site):
    page = browser.new_page(locale="zh-CN", reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    assert page.locator("nav > *").count() == 4
    assert page.locator("nav a").evaluate_all("a=>a.map(x=>x.getAttribute('href'))") == [
        "demo/sky/", "https://github.com/EasyLinkLabs/EasyLink"]
    assert page.locator(".features section").count() == 3
    assert not page.locator("footer,details,.system,#device-hint").count()
    assert page.locator(".chain").evaluate("e=>getComputedStyle(e).animationName") == "none"
    assert page.locator(".brand .chain path").count() == 3
    assert page.locator(".features .art").count() == 3
    assert (site / "features.webp").is_file()
    direct = [f"{RELEASES}/latest/download/{name}" for name in reversed(MAIN[:2])]
    page.evaluate("window.samePage=true")
    for lang in ("zh-CN", "en"):
        assert page.locator("html").get_attribute("lang") == lang
        assert page.evaluate("window.samePage")
        assert page.locator(".downloads a").evaluate_all("a=>a.map(x=>x.href)") == direct
        for scheme in ("light", "dark"):
            page.emulate_media(color_scheme=scheme)
            for width in (320, 360, 390, 430, 480, 560, 561, 640, 641, 768, 920, 1024, 1280, 1440):
                page.set_viewport_size({"width": width, "height": 860})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
                assert page.locator(".button").evaluate_all("""a=>a.every(x=>
                  x.getBoundingClientRect().height>=44 && x.scrollWidth<=x.clientWidth)"""), width
        page.locator("#language").click()
    page.goto(url + "en.html")
    page.wait_for_selector("html[lang=en] .features")
    assert "?lang=en" in page.url
    page.goto(url)
    assert page.locator("html").get_attribute("lang") == "zh-CN"
    page.emulate_media(color_scheme="light")
    page.locator("#theme").click()
    page.locator("nav a").first.click()
    assert page.locator("html.dark nav .github").count()
    assert page.locator("#grid button").count() == 214
    for width in (320, 390, 768, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("input").fill("地球")
    page.locator("#language").click()
    page.locator("#random").click()
    assert page.locator("#title").inner_text() == "Earth"
    assert page.locator("#save").get_attribute("download") == "Earth.svg"
    page.keyboard.press("Escape")
    page.locator("#theme").click()
    page.locator(".brand").click()
    assert page.locator("html.dark").count() == 0
    assert not errors, errors
    page.close()
    page = browser.new_page(java_script_enabled=False)
    page.goto(url)
    assert page.locator(".downloads a").evaluate_all("a=>a.map(x=>x.href)") == direct
    page.close()


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        staged = Path(tmp) / "EasyLink-Web"
        stage(staged)
        handler = partial(Handler, directory=tmp)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
            Thread(target=server.serve_forever, daemon=True).start()
            chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
            check_browser(chromium, f"http://127.0.0.1:{server.server_port}/EasyLink-Web/", staged)
            chromium.close()
            server.shutdown()
    print("Passed 14 widths, two themes, in-page language switching, legacy redirect and direct downloads.")
