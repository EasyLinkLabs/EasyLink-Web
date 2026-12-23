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
API = "https://api.github.com/repos/EasyLinkLabs/EasyLink/releases"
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
    for tool in ["Camera", "Microphone"]:
        source = ROOT.parent / "EasyLink-Docs/tools/windows" / f"{tool.lower()}-check.html"
        name = f"EasyLink-{tool}-Check.html"
        # A standalone clone can test the download behavior with a local fixture.
        data = source.read_bytes() if source.exists() else name.encode()
        if source.exists():
            assert f"{sha256(data).hexdigest()}  _site/{name}" in workflow
        (site / name).write_bytes(data)


def release(tag, version, build, day):
    apple = tag.startswith("apple-")
    windows = tag.startswith("windows-")
    return dict(draft=False, prerelease=apple or windows, tag_name=tag,
                name=f"EasyLink {version} 测试版 · build-{build}",
                html_url=f"{RELEASES}/tag/{tag}", published_at=f"2026-12-{day:02}T01:00:00Z",
                body="功能说明\n\n**本轮更新**　更新摘要 <img src=x>\n下一段",
                assets=[dict(name=name, state="uploaded", size=42,
                             browser_download_url=f"{RELEASES}/download/{tag}/{name}")
                        for name in (APPLE if apple else MAIN[1:] if windows else MAIN)])


def check_links(page, apple_tag, paired=False):
    assert page.locator(".downloads .button").count() == 4
    for name in (MAIN if paired else [MAIN[0], MAIN[2]]):
        assert page.locator(f'a[href="{RELEASES}/latest/download/{name}"]').count() == 1
    assert page.locator("#windows-release").is_visible() != paired
    assert (page.locator("#windows-sums:not([hidden])").count() == 0) == paired
    assert ("Windows" in page.locator("#main-sums").text_content()) == paired
    assert "签名" in page.locator("#android-warning").text_content()
    if not paired:
        for name in MAIN[1:]:
            assert page.locator(f'a[href="{RELEASES}/download/{WIN_TAG}/{name}"]').count() == 1
        assert page.locator("#windows-link").get_attribute("href") == f"{RELEASES}/tag/{WIN_TAG}"
        assert "v0.8.1 预览" in page.locator("#windows .system").text_content()
    for name in APPLE:
        links = page.locator(f'[data-apple-file="{name}"]').all()
        assert links and all(link.get_attribute("href") ==
                             f"{RELEASES}/download/{apple_tag}/{name}" for link in links)
    assert page.evaluate("""() => [...document.querySelectorAll('a[href^="#"]')].every(
        a => document.getElementById(a.hash.slice(1)))""")
    assert page.evaluate("""() => [...document.querySelectorAll('[id]')].every(
        el => document.querySelectorAll('#'+el.id).length===1)""")


def check_browser(browser, url, site):
    current = release("v0.8.1", "v0.8.1", 17, 23)
    preview = release("apple-v0.8.1-dev.2", "v0.8.1", 2, 22)
    wrong = release("apple-v9.0.0-dev.3", "v9.0.0", 3, 24)
    wrong["assets"][0]["browser_download_url"] = "https://example.org/fake"
    incomplete = release("apple-v9.0.1-dev.4", "v9.0.1", 4, 25)
    incomplete["assets"].pop()
    windows = release(WIN_TAG, "v0.8.1", 17, 22)
    windows["name"] = "EasyLink Windows v0.8.1 测试版 1 · build-17"
    old = release("v0.8.0", "v0.8.0", 16, 21)
    rows = [release("build-9", "v0.3.0", 9, 10), current,
            release("build-15", "v0.7.0", 15, 15), preview,
            old, windows, wrong, incomplete,
            dict(current, draft=True), dict(preview, prerelease=False), None]
    responses = {API: rows, API + "/latest": current}
    errors, external, requests = [], [], []

    def intercept(route):
        req = route.request
        if req.url.startswith(url):
            route.continue_()
        elif req.url in responses:
            requests.append((req.url, req.method, req.headers.get("referer")))
            result = responses[req.url]
            route.fulfill(status=200 if result else 403, json=result or {"message": "rate limited"})
        else:
            external.append(req.url)
            route.abort()

    context = browser.new_context(accept_downloads=True, reduced_motion="reduce")
    context.route("**/*", intercept)
    page = context.new_page()
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(8000)
    page.goto(url)
    page.wait_for_function("document.querySelector('[data-version]').textContent==='v0.8.1'")
    check_links(page, "apple-v0.8.1-dev.2", paired=True)
    assert page.locator(".chain").evaluate("e=>getComputedStyle(e).animationName") == "none"
    for scheme, background in [('dark','rgb(16, 32, 33)'),('light','rgb(255, 255, 255)')]:
        page.emulate_media(color_scheme=scheme, reduced_motion="reduce")
        assert page.evaluate("getComputedStyle(document.documentElement).backgroundColor") == background
        assert page.locator(".chain path").evaluate_all("paths=>new Set(paths.map(p=>getComputedStyle(p).stroke)).size") == 2
    page.locator('a[href="#camera"]').first.click()
    assert page.locator('#camera').is_visible()
    page.evaluate("location.hash='';scrollTo(0,0)")
    assert "build-17" in page.locator("#release-link").text_content()
    assert page.locator("#release-note").text_content() == "更新摘要 <img src=x>"
    assert page.locator("#release-note img").count() == 0
    assert page.locator("#history a").all_text_contents() == [
        "v0.8.1 预览版 1 · Windows ↗", "v0.8.0 · build-16 ↗", "v0.7.0 · build-15 ↗", "v0.3.0 · build-9 ↗"]
    assert sorted(requests) == [(API, "GET", None), (API + "/latest", "GET", None)]
    assert not external

    # Pairing no longer depends on the list endpoint or a single-digit version.
    responses[API] = None
    responses[API + "/latest"] = release("v0.10.0", "v0.10.0", 25, 29)
    page.goto(url + "?newer")
    page.wait_for_function("document.querySelector('[data-version]').textContent==='v0.10.0'")
    check_links(page, "apple-v0.8.4-dev.1", paired=True)
    assert page.locator("#windows .system").text_content() == "x64 · v0.10.0"

    # The site-approved preview overrides the older pair only on Windows.
    responses[API + "/latest"] = old
    responses[API] = [old, preview, windows, rows[0]]
    page.goto(url)
    page.wait_for_function("document.querySelector('#release-status').textContent.includes('来自 GitHub')")
    check_links(page, "apple-v0.8.1-dev.2")
    assert page.locator("#windows-note-release").text_content() == "更新摘要 <img src=x>"
    assert page.locator("#windows-note-release img").count() == 0
    assert page.locator("#history a").all_text_contents() == ["v0.3.0 · build-9 ↗"]
    assert "EasyLink Meeting Setup" in page.locator("#install-windows").text_content()
    assert page.locator('a[href="https://vb-audio.com/Services/licensing.htm"]').count() == 1

    page.locator("details").evaluate_all("items=>items.forEach(item=>item.open=true)")
    for width in (320, 360, 390, 430, 480, 560, 561, 760, 761, 768, 920, 1024, 1280, 1440):
        page.set_viewport_size({"width": width, "height": 860})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert page.evaluate("""() => [...document.querySelectorAll('.downloads .button')].every(a=>{
            const r = a.getBoundingClientRect();
            return r.height>=44 && r.bottom<=860 && r.left>0 && r.right<innerWidth;
        })"""), width
    for tool in ["Camera", "Microphone"]:
        name = f"EasyLink-{tool}-Check.html"
        with page.expect_download() as result:
            page.locator(f'a[download="{name}"]').click()
        assert result.value.suggested_filename == name
        assert result.value.path().read_bytes() == (site / name).read_bytes()
    for anchor in ["download", "apple", "camera", "microphone", "status", "how", "media", "releases"]:
        page.locator(f'a[href="#{anchor}"]').first.click()
        assert page.url == url + "#" + anchor

    # Incomplete or mismatched metadata cannot replace the static download links.
    responses[API] = [wrong, incomplete, dict(windows, assets=windows["assets"][:1]),
                      dict(windows, assets=windows["assets"] * 2), dict(windows, draft=True),
                      dict(windows, prerelease=False),
                      dict(windows, assets=[dict(windows["assets"][0], browser_download_url="https://evil.example/"),
                                            windows["assets"][1]])]
    responses[API + "/latest"] = dict(current, name="EasyLink v0.8.2 测试版 · build-17")
    page.goto(url + "?invalid")
    page.wait_for_function("document.querySelector('#release-status').textContent.includes('未能同步')")
    assert page.locator("[data-version]").first.inner_text() == "v0.11.9"
    check_links(page, "apple-v0.8.4-dev.1", paired=True)
    assert "更新摘要" not in page.locator("#windows-note-release").text_content()
    assert "v0.8.1 预览版 1" in page.locator("#windows-release").text_content()

    responses[API] = responses[API + "/latest"] = None
    for ua, touch, expected in [
        ("Android", 1, "android"), ("Windows NT 10.0; Win64; x64", 0, "windows"),
        ("Macintosh; Intel Mac OS X", 0, "mac"), ("iPhone", 5, "ios"),
        ("Macintosh; Intel Mac OS X", 5, "ios"), ("Linux", 0, None), ("Windows NT; ARM", 0, None)
    ]:
        page.add_init_script(f"""Object.defineProperties(navigator, {{
            userAgent: {{value: '{ua}', configurable: true}},
            maxTouchPoints: {{value: {touch}, configurable: true}}
        }});""")
        page.goto(url + "?fallback")
        page.wait_for_function("document.querySelector('#release-status').textContent.includes('未能同步')")
        ids = page.locator(".option.current").evaluate_all("items=>items.map(item=>item.id)")
        assert ids == ([expected] if expected else []), ua
        check_links(page, "apple-v0.8.4-dev.1", paired=True)
    assert not errors and not external, (errors, external)
    context.close()

    page = browser.new_page(java_script_enabled=False)
    page.goto(url)
    check_links(page, "apple-v0.8.4-dev.1", paired=True)
    page.goto(url + "en.html")
    assert page.locator("html").get_attribute("lang") == "en"
    links = page.locator("a").evaluate_all("nodes => nodes.map(n => n.href)")
    assert all(f"{RELEASES}/latest/download/{name}" in links for name in MAIN)
    assert all(f"{RELEASES}/download/apple-v0.8.4-dev.1/{name}" in links for name in APPLE)
    for width in [320, 375, 560, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 820})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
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
    print("Passed 14 widths, 7 device profiles, direct and offline links, Windows preview and pair handover, release sorting and fallbacks.")
