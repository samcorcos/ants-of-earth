"""Open the real park, compare both paths, gather, inspect the atlas and resume."""
import argparse
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=root/'dist')
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--phone',action='store_true')
parser.add_argument('--sun',action='store_true',help='Walk the shortcut with a 3D lens check')
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'] if args.sun else [])
    shape={'width':390,'height':844} if args.phone else {'width':1280,'height':800}
    p=b.new_page(viewport=shape,is_mobile=args.phone,has_touch=args.phone)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(90000)
    expect.set_options(timeout=15000)
    p.route('http://localhost/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    p.goto('http://localhost/')
    def hit(act):
        button=p.locator(f'[data-act="{act}"]:visible').first
        if args.phone:button.tap()
        else:button.click()
    def snap(n):
        if args.screenshots:p.screenshot(path=args.screenshots/(n+'.jpg'))
    hit('menu')
    hit('showAll')
    hit('restart')
    hit('place')
    p.locator('label[for=place-park]').click()
    snap('00-place')
    hit('settleHere:selected')
    p.wait_for_timeout(1100)
    snap('01-start')
    assert p.evaluate('debugGame().mode')=='park'
    if args.phone:p.touchscreen.tap(332,397)
    else:p.mouse.click(1184,400)
    p.wait_for_timeout(600)
    snap('02-plan')
    expect(p.locator('#routeTitle')).to_contain_text('49s')
    hit('parkWay')
    expect(p.locator('#routeTitle')).to_contain_text('27s')
    snap('03-rim')
    if args.sun:hit('resetpath')
    hit('apply')
    snap('04-first')
    expected=[] if args.sun else [{'x':1195,'y':1355},{'x':1480,'y':1355}]
    assert p.evaluate('debugGame().foods[0].planned.points')==expected
    if args.sun:
        p.wait_for_function('debugGame().ants[0].x>=1305')
        p.keyboard.press('Space')
        p.keyboard.press('m')
        bar=p.locator('#documentary')
        expect(bar).to_contain_text('26% speed')
        if not p.locator('#field3d').is_visible():
            bar.locator('[data-film=mode]').click()
        expect(p.locator('#field3d')).to_be_visible(timeout=65000)
        bar.locator('[data-film=trail]').click()
        expect(bar).to_contain_text('Lock north')
        snap('04-sun')
        p.keyboard.press('m')
        p.keyboard.press('Space')
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.wait_for_function('debugGame().stats.delivered>0')
    assert p.evaluate('debugGame().foods[0].taught')
    p.keyboard.press('b')
    atlas=p.locator('#earth')
    expect(atlas).to_be_visible()
    snap('05-park')
    atlas.press('g')
    p.wait_for_timeout(950)
    snap('06-ground')
    p.keyboard.press('Escape')
    hit('menu')
    hit('save')
    p.reload()
    assert p.evaluate('debugGame().mode==="park"&&debugGame().foods[0].taught')
    assert not errors,errors
    b.close()
