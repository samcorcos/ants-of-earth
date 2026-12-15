"""Exercise the offline game with Chromium's touch input, including a pinch.
Run after npm run build. No keyboard, real account, or live server is used.
"""
import argparse
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost'
SIZES = [(390,844),(844,390),(1024,768),(1280,720),(1366,768)]


def exercise(browser, build, width, height, folder):
    page=browser.new_page(viewport={'width':width,'height':height}, has_touch=True,
                          is_mobile=width<1025, device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.route(ORIGIN+'/',lambda r:r.fulfill(body=build,content_type='text/html'))
    page.goto(ORIGIN+'/')
    page.set_default_timeout(12000)
    cdp=page.context.new_cdp_session(page)
    def snap(label):
        if folder:
            page.screenshot(path=folder/f'{width}-{label}.png')
    def tap(selector):
        page.locator(selector).tap()
    def gesture(kind,*points):
        cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[
            {'x':int(x),'y':int(y),'id':i} for i,(x,y) in enumerate(points)]})
    def panel(label):
        element=page.locator('#panel')
        expect(element).to_be_visible()
        snap(label)
        assert element.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(width,label)
        tap('#panel .close')
    tap('#pause')
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.locator('header').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),width
    assert page.locator('#dock').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),width
    tap('#clock [data-act="menu"]')
    tap('#panel [data-act="showAll"]')
    panel('menu')
    tap('#stores [data-act="workers"]')
    panel('workers')
    tap('#territory')
    panel('atlas')
    tap('#scene')
    expect(page.locator('#dock [data-act="exit"]')).to_be_visible()
    snap('nest')
    tap('#mapTools [data-act="follow"]')
    tap('#pause')
    expect(page.locator('#goal')).to_be_visible()
    snap('start')
    # The portrait camera pulls the offscreen peach scent along its bearing.
    if width==390:
        page.touchscreen.tap(328,360)
    else:
        q=page.evaluate('worldToScreen(debugGame().foods[0])')
        page.touchscreen.tap(q['x'],q['y'])
    tap('#speed')
    tap('#speed')
    page.wait_for_function('debugGame().stats.delivered===1',timeout=30000)
    tap('#pause')
    tap('#dock [data-act="orders"]')
    panel('orders')
    tap('#dock [data-act="exit"]')
    tap('#pause')
    page.wait_for_function('!debugGame().ants[0].inside',timeout=15000)
    tap('#pause')
    x,y=width//2,height//2
    def point():
        return page.evaluate('worldToScreen(debugGame().home)')
    old=point()
    task=page.evaluate('debugGame().ants[0].task')
    gesture('Start',(x,y))
    gesture('Move',(x+80,y))
    gesture('End')
    page.wait_for_function('x=>worldToScreen(debugGame().home).x>x+30',arg=old['x'])
    baseline=page.evaluate('worldToScreen(debugGame().foods[0]).x-worldToScreen(debugGame().home).x')
    gesture('Start',(x-40,y),(x+40,y))
    gesture('Move',(x-80,y),(x+80,y))
    gesture('End')
    page.wait_for_function('x=>worldToScreen(debugGame().foods[0]).x-worldToScreen(debugGame().home).x>x*1.4',arg=baseline)
    assert page.evaluate('debugGame().ants[0].task')==task
    tap('#mapTools [data-act="follow"]')
    expect(page.locator('#dock [data-act="survey"]')).to_contain_text('Survey')
    assert not errors,errors
    print(width,height,'delivery, controls, pan and pinch passed',flush=True)
    page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--width',type=int,choices=[w for w,h in SIZES])
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(exist_ok=True,parents=True)
    build=(ROOT/'dist'/'Ants-of-Earth.html').read_bytes()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for w,h in SIZES:
            if not args.width or args.width==w:
                exercise(browser,build,w,h,args.screenshots)
        browser.close()
