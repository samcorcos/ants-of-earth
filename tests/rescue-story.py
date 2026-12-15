"""Rescue the last two sisters using the real trial menu and real travel times."""
from pathlib import Path
from shutil import which
from argparse import ArgumentParser
from playwright.sync_api import expect,sync_playwright

args=ArgumentParser()
args.add_argument('--screens',type=Path)
args.add_argument('--only-food',action='store_true')
args.add_argument('--phone',action='store_true')
config=args.parse_args()
if config.screens:config.screens.mkdir(parents=True,exist_ok=True)
url='http://localhost'
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(viewport={'width':390,'height':844} if config.phone else {'width':1280,'height':720},is_mobile=config.phone,has_touch=config.phone)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(url+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
    p.goto(url)
    def press(el):
        el.tap() if config.phone else el.click()
    def act(key):
        press(p.locator(f'[data-act="{key}"]:visible').first)
    def snap(label):
        if config.screens:p.screenshot(path=config.screens/(label+'.png'))
    def faster():
        for _ in range(3):press(p.locator('#speed'))
        press(p.locator('#pause'))
    act('menu')
    act('showAll')
    act('turns')
    act('tryTurn:rose')
    expect(p.locator('.d-age')).to_contain_text('No room')
    snap('crisis')
    assert p.evaluate("debugWorld().active==='garden'")
    before=p.evaluate('debugWorld().time')
    act('feedBrood:garden:home')
    if config.only_food:
        act('close')
        faster()
        p.wait_for_function("debugWorld().nodes[1].owner==='wild'",timeout=200000)
        act('menu')
        expect(p.locator('#panel')).to_contain_text('Rose Garden fell')
        snap('loss')
    else:
        act('digRoom:garden')
        faster()
        p.wait_for_function('debugGame().rooms===2',timeout=90000)
        act('distress')
        btn=p.locator('button[data-act^="lastShift:garden:"]')
        expect(btn).to_be_visible()
        snap('choice')
        print('Sending',btn.inner_text(),flush=True)
        press(btn)
        assert p.evaluate("debugWorld().trips.some(t=>t.kind==='move'&&t.to==='garden')")
        act('close')
        p.wait_for_function('t=>debugWorld().time>t+361',arg=before,timeout=240000)
        act('menu')
        expect(p.locator('#panel')).to_contain_text('alive at six minutes')
        assert p.evaluate("debugWorld().nodes[1].owner==='us'&&debugGame().ants.filter(a=>!a.rival).length>=3")
        snap('survivors')
    print('PASS','food only' if config.only_food else 'dig and relief',p.locator('#panel').inner_text(),flush=True)
    act('returnHome')
    assert p.evaluate("debugWorld().active==='home'&&debugWorld().time<90")
    assert not errors,errors
    b.close()
