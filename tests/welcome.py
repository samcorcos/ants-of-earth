"""Use a gameplay-earned expansion fixture, then ordinary game controls."""
import argparse
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
from browser_server import fixture_origin as ORIGIN


def play(browser, screenshots, race):
    fixture=subprocess.check_output(['node','tests/welcome.js'],cwd=ROOT,text=True)
    storage={'cookies':[], 'origins':[{'origin':ORIGIN,'localStorage':[
        {'name':'ants-of-earth.1','value':fixture}]}]}
    p=browser.new_page(storage_state=storage,viewport={'width':1280,'height':720})
    p.route(ORIGIN+'/',lambda r:r.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))

    def capture(name):
        if screenshots:
            p.screenshot(path=screenshots/f'{name}.png')

    def panel(action):
        p.locator(f'#panel [data-act="{action}"]').first.click()

    def go():
        p.keyboard.press('x')
        p.keyboard.press('x')
        p.keyboard.press('Space')

    def wait(condition):
        p.wait_for_function(f"""() => {{
          const s=debugGame(), w=debugWorld(), base=w.nodes.find(n=>n.id==='home')
          return {condition}
        }}""",timeout=45000)

    p.goto(ORIGIN)
    expect(p.locator('#pauseLabel')).to_be_visible()
    def invite():
        p.locator('#stores [data-act=workers]').click()
        panel('welcome')
    capture('arrival')
    invite()
    expect(p.locator('[data-act="invite:3:home"]')).to_be_disabled()
    capture('choose')
    panel('dig')
    go()
    wait("s.ants.find(a=>a.id===s.player).task==='dig'")
    capture('excavate')
    wait('s.rooms===1')
    invite()
    capture('ready')
    before=p.evaluate('debugGame()')
    panel('invite:3:home')
    wait('s.incoming===3 && w.active==="house"')
    after=p.evaluate('debugGame()')
    assert before['ants']==after['ants']
    capture('departed')
    panel('close')
    if race:
        p.keyboard.press('t')
        wait("s.ants.find(a=>a.id===s.player).auto")
    wait('w.trips.some(t=>t.kind==="move"&&t.progress>.15)')
    p.keyboard.press('Space')
    expect(p.locator('#pauseLabel')).to_be_visible()
    capture('journey')
    p.keyboard.press('Escape')
    panel('save')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    invite()
    expect(p.locator('.welcome-party')).to_contain_text('From Oak Hollow')
    panel('close')
    go()
    wait('s.incoming===0 && s.ants.filter(a=>a.origin==="Oak Hollow").length===3')
    p.locator('#stores [data-act=workers]').click()
    panel('welcome')
    expect(p.locator('.welcome')).to_contain_text('Settled here')
    capture('settled')
    if race:
        panel('invite:1:home')
        wait('s.incoming===1')
        capture('last-space')
        panel('close')
        wait('s.ants.filter(a=>!a.rival).length>=6 && s.sugar>=10 && s.protein>=2 && w.time>=w.nodes.find(n=>n.id==="house").ready')
        p.keyboard.press('b')
        p.locator('.places [data-act="site:creek"]').click()
        panel('found:0')
        capture('flight')
        p.keyboard.press('Escape')
        wait('w.nodes.find(n=>n.id==="creek").owner!=="wild"')
        assert p.evaluate('debugWorld().nodes.find(n=>n.id==="creek").owner==="us"')
        p.keyboard.press('b')
        capture('creek')
        p.keyboard.press('Escape')
        p.locator('#stores [data-act=workers]').click()
        panel('welcome')
        print('Reserved the last opening before brood filled it and reached Willow Creek before Red.')
    p.locator('.welcome .list [data-act^="inspect:"]').first.click()
    expect(p.locator('#panel')).to_contain_text('Assign a job')
    capture('inspect')
    assert not errors,errors
    print('Invited three sisters, preserved selected worker and reloaded their journey. Arrival and inspection verified.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--race',action='store_true',help='Commit one more worker and race Red to Willow Creek')
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser,args.screenshots,args.race)
        finally:
            browser.close()
