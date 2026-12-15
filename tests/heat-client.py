"""Compare sending one carrier and focusing the colony on the same rich fruit."""
from pathlib import Path
from shutil import which
from playwright.sync_api import expect,sync_playwright

url='http://localhost'
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    p.goto(url)
    def act(key):
        p.locator(f'[data-act="{key}"]:visible').first.tap()
    act('menu')
    act('showAll')
    act('turns')
    for choice,outcome in [('focus','Red took 6 sugar'),('go','The slab cooled')]:
        act('tryTurn:heat')
        act(choice+':12')
        if p.locator('#panel:visible').count():act('close')
        for _ in range(3):p.locator('#speed').tap()
        p.locator('#pause').tap()
        p.wait_for_function('debugGame().history.won||debugGame().history.firsts.setback',timeout=150000)
        act('menu')
        expect(p.locator('#panel')).to_contain_text(outcome)
        print('PASS',choice,outcome,flush=True)
    act('returnHome')
    assert p.evaluate('debugWorld().time<90')
    assert not errors,errors
    b.close()
