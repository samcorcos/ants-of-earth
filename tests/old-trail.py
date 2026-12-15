"""Use TRAIL_SAVE=/tmp/park-memory.json node --test tests/old-trail.test.js first."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import expect,sync_playwright

url='http://localhost'
initial={'cookies':[],'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':Path(argv[1]).read_text()}]}]}
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(storage_state=initial,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    p.goto(url)
    def act(key):
        p.locator(f'[data-act="{key}"]:visible').first.tap()
    def review():
        p.locator('#territory').tap()
        act('memory')
        expect(p.locator('.trace-draft')).to_contain_text('round trip')
        p.locator('.trace-draft button').scroll_into_view_if_needed()
        if len(argv)>2:p.screenshot(path=argv[2])
        act('oldTrail:0')
        expect(p.locator('#routeTitle')).to_be_visible()
    expect(p.locator('#pauseLabel')).to_be_visible()
    act('menu')
    if p.locator('#panel [data-act=showAll]').inner_text()=='Show everything':act('showAll')
    act('close')
    tick=p.evaluate('debugWorld().tick')
    review()
    act('discard')
    assert not p.evaluate('debugGame().foods[0].planned')
    review()
    act('apply')
    assert p.evaluate('debugGame().foods[0].planned.points.length')==2
    assert p.evaluate('debugWorld().tick')==tick
    act('menu')
    act('save')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().foods[0].planned.points.length')==2
    assert not errors,errors
    print('PASS historic path draft, cancel, adoption and restart at original tick')
    b.close()
