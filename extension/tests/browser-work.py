"""Exercise the registered command with real tabs and a playing media element."""
import os
from pathlib import Path
import shutil
import tempfile
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    ext = Path(tmp) / 'extension'
    shutil.copytree(root, ext, ignore=shutil.ignore_patterns('tests'))
    # Headless keyboard events target the renderer. Capture the worker's browser command listener.
    worker = ext / 'src/service-worker.js'
    worker.write_text("""const event = chrome.commands.onCommand;
const register = event.addListener.bind(event);
event.addListener = fn => { self.runCommand = fn; register(fn); };
""" + worker.read_text())
    ctx = p.chromium.launch_persistent_context(
        Path(tmp) / 'profile', executable_path=os.getenv('CHROMIUM_PATH') or p.chromium.executable_path,
        headless=False, args=['--headless=new', '--no-sandbox', '--mute-audio',
                              f'--disable-extensions-except={ext}', f'--load-extension={ext}'])
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker')
    base = sw.url.split('/src/')[0]
    def toggle():
        sw.evaluate("""async () => {
          const [tab] = await chrome.tabs.query({active:true,lastFocusedWindow:true});
          await self.runCommand('toggle-boss-mode',tab);
        }""")
    page = ctx.new_page()
    page.goto(base + '/ui/options.html#quick')
    expect(page.locator('#bossHotkey kbd')).to_have_count(2)
    expect(page.locator('#hotkey kbd')).to_have_count(2)
    shots = os.getenv('WORK_SHOTS')
    if shots:
        page.locator('[data-group="quick.keys"]').screenshot(path=shots+'/keys.png')
    ctx.route('https://**/*', lambda route: route.fulfill(content_type='text/html',body='<video muted></video>'))
    page.goto('https://example.org/')
    page.bring_to_front()
    before = len(ctx.pages)
    toggle()
    assert len(ctx.pages) == before
    page.goto('https://www.bilibili.com/video/BV1xx411c7mD')
    def play():
        page.evaluate("""async () => {
          const video = document.querySelector('video');
          const canvas = document.createElement('canvas');
          video.srcObject = canvas.captureStream();
          canvas.getContext('2d').fillRect(0,0,10,10);
          await video.play();
        }""")
        assert not page.locator('video').evaluate('v=>v.paused')
    play()
    with ctx.expect_page(timeout=5000) as opened:
        toggle()
    work = opened.value
    expect(work).to_have_title('项目进度表')
    assert page.locator('video').evaluate('v=>v.paused')
    expect(work.locator('#count')).to_have_text('12 项任务')
    if shots:
        work.screenshot(path=shots+'/work.png')
    work.locator('select').select_option(label='进行中')
    expect(work.locator('#count')).to_have_text('4 项任务')
    work.locator('tbody tr:visible td').first.fill('联调')
    with work.expect_event('close',timeout=5000):
        toggle()
    assert page.evaluate('document.visibilityState === "visible" && document.querySelector("video").paused')
    page.reload()
    play()
    page.keyboard.press('Alt+b')
    toggle()
    sheet = page.frame_locator('dialog iframe')
    expect(sheet.locator('#count')).to_have_text('12 项任务', timeout=3000)
    assert page.locator('video').evaluate('v=>v.paused')
    assert len(ctx.pages) == before
    if shots:
        page.screenshot(path=shots+'/standalone.png')
    sheet.locator('tbody td').first.click()
    page.keyboard.press('Alt+b')
    expect(page.locator('dialog iframe')).to_have_count(0)
    print('PASS boss command: bindings, site scope, pause, sheet, filter, edit, return, keyboard overlay')
    ctx.close()
