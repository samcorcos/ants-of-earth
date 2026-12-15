"""Real desktop map selection, travel, trail and save/reopen."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect
from argparse import ArgumentParser
parser=ArgumentParser()
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(viewport={'width':1280,'height':800})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('http://localhost/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    p.set_default_timeout(40000)
    p.goto('http://localhost/')
    def act(key):p.locator(f'[data-act="{key}"]:visible').first.click()
    def snap(n):
        if args.screenshots:p.screenshot(path=args.screenshots/(n+'.png'))
    for key in ('menu','showAll','restart','place','chooseLand'):act(key)
    land=p.locator('#land')
    box=land.bounding_box()
    def choose(x,y):
        land.click(position={'x':x*box['width']/650,'y':y*box['height']/460})
    choose(253,219)
    info=p.locator('#patch')
    expect(info).to_contain_text('Direct · 19s')
    land.press('ArrowDown')
    expect(info).not_to_contain_text('Fair Oaks · 1480')
    choose(457,195)
    expect(info).to_contain_text('North rim · 27s')
    snap('choose')
    p.locator('#settleLand').click()
    p.wait_for_function('debugGame().seed===1800001334')
    expect(p.locator('#settleLand')).to_be_hidden()
    p.mouse.click(1184,400)
    expect(p.locator('#routeTitle')).to_contain_text('56s')
    act('parkWay')
    expect(p.locator('#routeTitle')).to_contain_text('27s')
    snap('compare')
    act('apply')
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.wait_for_function('debugGame().stats.delivered>0')
    p.keyboard.press('b')
    expect(p.locator('#earth')).to_be_visible()
    expect(p.locator('#earth[aria-label*="Fair Oaks"]')).to_be_visible()
    snap('atlas')
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    act('save')
    p.reload()
    assert p.evaluate('debugGame().seed')==1800001334
    assert p.evaluate('debugGame().foods[0].planned.points[0].y')==1120
    assert not errors,errors
    print('PASS desktop satellite, arrows, two route comparisons, delivery and restored trail')
    b.close()
