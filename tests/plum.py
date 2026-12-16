"""After a build, compare Go and Focus + Auto from the same fresh desktop start."""
from earned_tools import show_all, single_trip
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = root / 'dist' / 'Ants-of-Earth.html'
url = 'http://localhost/'

def trial(browser, plan):
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    page.route(url, lambda r: r.fulfill(path=html))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(90000)
    page.goto(url)
    show_all(page)
    page.wait_for_function('debugGame().tick>0')
    def snap(name):
        if len(argv)>1:
            page.screenshot(path=Path(argv[1])/f'plum-{plan}-{name}.jpg')
    press = page.keyboard.press
    press('o')
    assert 'Border plum' not in page.locator('#panel').inner_text()
    press('Escape')
    single_trip(page, 1206,229)
    press('x')
    press('x')
    for count in ([1,2] if plan=='go' else [1]):
        notice=page.locator('#opening [data-act="orders"]')
        notice.wait_for()
        assert f'{count}/3' in page.locator('#opening').inner_text()
        snap(str(count))
        if count==1:
            notice.click()
        else:
            press('o')
        row=page.locator('[data-site="17"]')
        assert 'Border plum' in row.inner_text()
        assert f'Last seen {count}/3' in page.locator('.ordersGrid').inner_text()
        snap(f'orders-{count}')
        row.locator(f'[data-act="{plan}:17"]').click()
        if plan=='focus':
            assert page.evaluate('debugGame().focus===17 && !debugGame().ants[0].auto')
            press('t')
        else:
            page.wait_for_function('debugGame().ants[0].task!=="idle"')
            notice.wait_for(state='hidden')
    page.wait_for_function('debugGame().border.ours?.strength===3')
    before=page.evaluate('()=>[debugGame().sugar,debugGame().protein]')
    if plan=='go':
        page.locator('#opening [data-act="site:house"]').click()
    else:
        press('o')
        page.locator('.ordersGrid [data-act="site:house"]').click()
    assert '3/3' in page.locator('#panel').inner_text()
    snap('review')
    assert page.evaluate('debugWorld().trips.length')==0
    assert page.evaluate('()=>[debugGame().sugar,debugGame().protein]')==before
    print(plan, page.evaluate('debugGame().time'), before, flush=True)
    assert not errors,errors
    page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for plan in ['go','focus']:
        trial(browser,plan)
    browser.close()
