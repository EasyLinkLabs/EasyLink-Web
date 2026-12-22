"""Exercise the prototype against a local copy without any live devices."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import shutil
from threading import Thread
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, url, width):
    page.set_viewport_size(dict(width=width, height=812))
    page.goto(url)
    page.set_default_timeout(3500)

    def click(key):
        page.locator(f'[data-a="{key}"]:visible').first.click()
        assert page.evaluate('document.body.scrollWidth <= innerWidth'), (width, key)

    if width > 760:
        click('resize')
        assert page.locator('aside').bounding_box()['width'] <= 425
        click('resize')
    click('theme')
    click('pick')
    click('sample0')
    click('dest0')
    click('start')
    click('pause-0')
    assert '暂停中' in page.locator('#list').inner_text()
    click('pause-0')
    click('cancel-0')
    click('tab-failed')
    click('retry-0')
    click('inbox')
    click('start')
    click('video')
    click('setup')
    click('install')
    click('pair')
    click('share')
    for key in ['zoom1.5','focus','switch','flip','light','quality','stop','mic','pair','share','mute']:
        click(key)
    assert '已静音' in page.locator('#content').inner_text()
    for key in ['noise','echo','stop','settings','receive','home','peer2','sample3','start']:
        click(key)
    page.locator('[data-a="detail-0"]').wait_for(timeout=15000)
    click('detail-0')
    assert 'iPad mini' in page.locator('dialog').inner_text()
    click('close')
    click('pick')
    page.locator('#files').set_input_files(dict(name='<b>test.txt',mimeType='text/plain',buffer=b'hello'))
    click('dest1')
    assert '<b>test.txt' in page.locator('dialog').inner_text()
    print(width,'OK')


def check_v2(page, url, width):
    page.goto(url)
    def click(*keys):
        for key in keys:
            page.locator(f'[data-a="{key}"]:visible').last.click()
            assert page.evaluate('document.body.scrollWidth <= innerWidth'), (width, key)
    click('pick', 'sample:1', 'peer:0', 'send', 'pause:0', 'pause:0')
    page.get_by_text('传输完成', exact=True).wait_for(timeout=6500)
    click('close', 'tab:1', 'offer', 'accept', 'close', 'tab:2', 'connect',
          'pair', 'flip', 'flash', 'audio', 'allow', 'stop', 'tab:3',
          'connect', 'pair', 'mute', 'stop', 'tab:4', 'theme', 'appearance:2')
    assert page.locator('body.dark').count()
    click('mode:1', 'mode:2', 'mode:0', 'tab:1', 'received')
    page.get_by_text('旅行照片.zip', exact=True).wait_for(timeout=5000)
    click('close', 'listen', 'tab:0', 'pick')
    page.locator('#files').set_input_files(dict(name='<b>test.txt',mimeType='text/plain',buffer=b'hello'))
    click('scan', 'peer:1')
    assert '<b>test.txt' in page.locator('dialog').inner_text()
    print(width, 'V2 OK')


root = Path(__file__).resolve().parents[1]
with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(root))) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    errors = []
    for width in [1360,390,320,768]:
        page = browser.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        check(page, f'http://127.0.0.1:{server.server_port}/demo/', width)
        check_v2(page, f'http://127.0.0.1:{server.server_port}/demo/v2/', width)
        page.close()
    browser.close()
    server.shutdown()
    assert not errors, errors
