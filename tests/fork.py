"""First meal via real scent labels. Run after npm run build."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / 'dist' / 'Ants-of-Earth.html'
URL = 'http://localhost/'


def play(browser, width, height, x, y, source):
    mobile = width < 900
    page = browser.new_page(viewport={'width': width, 'height': height},
                            has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.route(URL, lambda route: route.fulfill(path=HTML))
    page.goto(URL)
    page.set_default_timeout(90000)
    page.wait_for_function('debugGame().tick > 0')
    assert not page.evaluate('debugGame().foods[17].seen || debugGame().rival.seen')
    assert 'shortcut' in page.locator('#goal').inner_text()
    (page.touchscreen.tap if mobile else page.mouse.click)(x, y)
    page.locator('#speed').click()
    page.locator('#speed').click()
    page.wait_for_function('debugGame().ants[0].load === "sugar"')
    assert page.evaluate('debugGame().ants[0].source') == source
    page.wait_for_function('debugGame().stats.delivered === 1')
    assert page.evaluate('i => debugGame().foods[i].taught', source)
    assert page.evaluate('debugGame().border.ours?.strength || 0') == int(source == 17)
    assert not errors, errors
    print(width, height, 'first delivery from', source + 1, flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        play(browser, 390, 844, 315, 413, 17)
        play(browser, 844, 390, 625, 103, 0)
        play(browser, 1280, 720, 1206, 229, 17)
        browser.close()
