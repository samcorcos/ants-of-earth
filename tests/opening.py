"""Play both short shifts from the same earned worker handoff at 4×."""
from earned_tools import show_all
import argparse
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost'
FIXTURE = """
import {createGame,command,step} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {recordHistory} from './src/history.js'
const s=createGame(42), w=campaign(s)
command(s,{type:'move',...s.foods[0]})
while(s.tick<179*30){
  if(s.tick===150)command(s,{type:'food',id:0})
  step(s)
  advance(w,1/30)
  recordHistory(s)
}
delete w.nodes[0].sim
console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""

def play(browser, role, folder):
    storage={'cookies':[],'origins':[{'origin':ORIGIN,'localStorage':[
        {'name':'ants-of-earth.1','value':save}]}]}
    page=browser.new_page(viewport={'width':1280,'height':720},storage_state=storage)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(ORIGIN+'/',lambda r:r.fulfill(body=build,content_type='text/html'))
    page.goto(ORIGIN+'/')
    show_all(page)
    def snap(label):
        if folder:
            page.screenshot(path=folder/(role+'-'+label+'.png'))
    def fast():
        for key in ['x','x','Space']:
            page.keyboard.press(key)
        expect(page.locator('#speed')).to_have_text('4×')
    fast()
    handoff=page.locator('#handoff')
    expect(handoff).to_contain_text('FIRST DELIVERY',timeout=30000)
    page.keyboard.press('Space')
    handoff.locator('[aria-label="Dismiss worker view"]').click()
    card=page.locator('#opening')
    expect(card).to_contain_text('Scout for a backup')
    snap('choice')
    if role=='scout':
        card.locator('[data-act="opening:hide"]').click()
        page.reload()
        expect(card).to_be_hidden()
        page.keyboard.press('o')
        page.locator('#standing>summary').click()
        snap('orders')
        page.locator('#panel [data-act^="opening:scout-"]').click()
    else:
        card.locator('[data-act^="opening:carrier-"]').click()
    expect(card).to_contain_text('2:00')
    page.reload()
    expect(card).to_contain_text('2:00')
    snap('underway')
    assert page.evaluate('debugGame().player')==0
    fast()
    page.wait_for_function('!debugGame().opening.active',timeout=110000)
    page.keyboard.press('Space')
    expect(card).to_contain_text('Field report',timeout=5000)
    # A fresh rival sighting can outlast the shift. Keep its choice
    # available, and require the result both before and after Pass.
    dismiss=card.locator('[data-act="opening:track-dismiss"]')
    if dismiss.count():
        expect(card.locator('.shift-result')).to_contain_text('Worker 02')
        snap('contact-and-report')
        dismiss.click()
    expect(card).to_contain_text('Shift complete')
    expect(card).to_contain_text('Sugar')
    snap('report')
    result=page.evaluate('debugGame().opening')
    assert page.evaluate('debugGame().ants.find(a=>a.id===debugGame().opening.id).role')=='general'
    card.locator('[data-act="opening:hide"]').click()
    page.reload()
    expect(card).to_be_hidden()
    page.keyboard.press('o')
    page.locator('#standing>summary').click()
    expect(page.locator('#panel .short-shift')).to_contain_text('Field report')
    print(role, result, flush=True)
    assert not errors, errors
    page.close()
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(exist_ok=True,parents=True)
    build=(ROOT/'dist'/'Ants-of-Earth.html').read_bytes()
    save=check_output(['node','--input-type=module','-e',FIXTURE],cwd=ROOT,text=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        scout=play(browser,'scout',args.screenshots)
        haul=play(browser,'carrier',args.screenshots)
        assert scout['finds']>haul['finds']
        assert haul['sugarAfter']>scout['sugarAfter']
        browser.close()
