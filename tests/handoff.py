"""Run after npm run build. Play through the first emergence and follow a delivery."""
import argparse
from pathlib import Path
from shutil import which
import subprocess
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
from browser_server import fixture_origin as ORIGIN
FIXTURE = """
import {createGame,step} from './src/sim.js'
import {initHistory,recordHistory} from './src/history.js'
const s=createGame(42)
initHistory(s)
while(s.time<179){step(s);recordHistory(s)}
console.log(JSON.stringify({s, muted:true, scents:true}))
"""


def play(browser, screenshots):
    fixture = subprocess.check_output(['node','--input-type=module','-e',FIXTURE],cwd=ROOT,text=True)
    storage = {'cookies': [], 'origins': [{'origin':ORIGIN,'localStorage':[
        {'name':'ants-of-earth.1', 'value':fixture}]}]}

    def fresh():
        page = browser.new_page(storage_state=storage,viewport={'width':1280,'height':720})
        page.route(ORIGIN+'/',lambda r:r.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(ORIGIN)
        expect(page.locator('#pauseLabel')).to_be_visible()
        page.keyboard.press('Space')
        expect(page.locator('#handoff canvas')).to_be_visible(timeout=10000)
        return page

    def capture(name):
        if screenshots:
            p.screenshot(path=screenshots/f'{name}.png')

    errors=[]
    p=fresh()
    card=p.locator('#handoff')
    p.keyboard.press('Space')
    capture('sister')
    first=card.locator('canvas').screenshot()
    card.locator('[data-act=dig]').click()
    # Start both workers from the paused emergence. The first chamber
    # now finishes before Worker 02 reaches the pantry.
    p.keyboard.press('Space')
    p.wait_for_function("""() => {
        const s=debugGame(), first=s.ants.find(a=>a.id===s.player)
        return first.task==='dig' && s.ants.some(a=>a.number===2&&!a.rival&&a.load==='protein')
    }""", timeout=60000)
    capture('hauling')
    assert first!=card.locator('canvas').screenshot()
    p.wait_for_function("debugGame().ants.some(a=>a.number===2&&!a.rival&&a.inside&&a.load)")
    capture('pantry')
    expect(card).to_contain_text('1 protein from the moth',timeout=16000)
    assert p.evaluate('debugGame().rooms===1 && debugGame().ants.find(a=>a.id===debugGame().player).career.dug===1')
    capture('handoff')
    card.get_by_role('button',name='Follow her').click()
    assert p.evaluate('debugGame().ants.some(a=>a.id===debugGame().player&&a.auto&&a.number===2)')
    p.close()

    p=fresh()
    p.get_by_role('button',name='Dismiss worker view').click()
    expect(p.locator('#handoff')).to_be_hidden()
    p.keyboard.press('Escape')
    p.locator('[data-act=save]').click()
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    expect(p.locator('#handoff')).to_be_hidden()
    assert p.evaluate('debugGame().history.handoff.dismissed')
    worker_id=p.evaluate('debugGame().history.handoff.id')
    p.locator('[data-act="workers"]').click()
    follow=p.locator(f'[data-act="watch:{worker_id}"]')
    expect(follow).to_have_count(1)
    follow.click()
    assert p.evaluate('debugGame().player')==worker_id
    assert not errors,errors
    print('Verified Worker 02 hauling during excavation, first delivery, follow, dismiss and reload.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser,args.screenshots)
        finally:
            browser.close()
