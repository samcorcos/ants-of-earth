"""Replay four built-in stories without moving the original worker or touching archives."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect

args=ArgumentParser()
args.add_argument('save',type=Path)
args.add_argument('--phone',action='store_true')
args.add_argument('--folder',type=Path)
config=args.parse_args()
url='http://localhost'
initial={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':config.save.read_text()},{'name':'ants-of-earth.archive.1','value':'[]'}]}]}
if config.folder:config.folder.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    mobile=config.phone
    p=browser.new_page(storage_state=initial,viewport=({'width':390,'height':844} if mobile else {'width':1366,'height':768}),is_mobile=mobile,has_touch=mobile)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    p.set_default_timeout(30000)
    p.goto(url)
    def snap(name):
        if config.folder:p.screenshot(path=config.folder/(name+'.png'))
    def press(btn):
        btn.tap() if mobile else btn.click()
    def act(key):
        press(p.locator(f'[data-act="{key}"]:visible').first)
    def esc():
        p.keyboard.press('Escape')
    def state():return p.evaluate("JSON.stringify(debugWorld())")
    def saves():return p.evaluate("JSON.stringify(localStorage)")
    def speed():
        for _ in range(3):p.locator('#speed').click()
        p.locator('#pause').click()
    expect(p.locator('#pauseLabel')).to_be_visible()
    act('menu')
    if not p.locator('#panel [data-act=turns]').is_visible():act('showAll')
    esc()
    before=state()
    act('menu')
    act('turns')
    snap('stories')
    act('tryTurn:queen')
    intercept=p.get_by_role('button',name='Intercept queen escort')
    expect(intercept).to_be_visible()
    original=saves()
    opening=state()
    snap('intercept')
    press(intercept)
    assert p.evaluate("debugGame().group.mode==='intercept'")
    speed()
    p.wait_for_function("!debugGame().rival.exodus",timeout=90000)
    assert p.evaluate("!!debugGame().rival.deferred")
    act('menu')
    expect(p.locator('#panel')).to_contain_text('turned back')
    snap('result')
    act('tryTurn:queen')
    expect(intercept).to_be_visible()
    assert state()==opening
    esc()
    act('menu')
    act('turns')
    act('tryTurn:creek')
    expect(p.locator('.d-kin')).to_contain_text('Willow Creek')
    snap('crossing')
    act('inspectSite:creek')
    expect(p.locator('[data-act="sharedFlight"]')).to_have_count(0)
    act('found:1')
    assert p.evaluate("debugWorld().trips.some(t=>t.kind==='found'&&t.to==='creek')")
    esc()
    act('menu')
    act('turns')
    act('tryTurn:nursery')
    act('nutrition:large')
    expect(p.locator('#panel')).to_contain_text('2 meals')
    snap('nursery')
    esc()
    act('menu')
    act('turns')
    act('tryTurn:rose')
    expect(p.locator('.d-brood')).to_contain_text('Rose Garden')
    act('sweepBrood:garden')
    snap('search')
    assert saves()==original
    esc()
    act('menu')
    act('returnHome')
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert state()==before
    assert saves()==original
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert state()==before
    assert not errors,errors
    print('PASS',p.viewport_size,'intercept, result, rewind, flight, remote care, intact campaign and archive')
    browser.close()
