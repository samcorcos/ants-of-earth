"""Exercise kin, a blocked handover, two actual stewardship changes, and reunion.
Use a daughter earned from mature.js, then only browser inputs.
"""
from pathlib import Path
from shutil import which
from subprocess import check_output
import argparse
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='http://localhost'
FIXTURE="""
import {mature} from './src/mature.js'
import {campaign,launch,advance,site} from './src/campaign.js'
import {step} from './src/sim.js'
import {recordHistory} from './src/history.js'
const s=mature(42).s,w=campaign(s)
launch(w,'house',1)
for(let i=0;i<36*30;i++){step(s);recordHistory(s);advance(w,1/30)}
delete site(w).sim
console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""

def play(browser,folder):
    build=(ROOT/'dist'/'Ants-of-Earth.html').read_bytes()
    save=check_output(['node','--input-type=module','-e',FIXTURE],cwd=ROOT,text=True)
    storage={'cookies':[],'origins':[{'origin':ORIGIN,'localStorage':[
        {'name':'ants-of-earth.1','value':save}]}]}
    p=browser.new_page(viewport={'width':1280,'height':720},storage_state=storage)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(ORIGIN+'/',lambda r:r.fulfill(body=build,content_type='text/html'))
    p.goto(ORIGIN+'/',timeout=90000)
    press=p.keyboard.press
    p.set_default_timeout(16000)

    def snap(name):
        if folder:
            p.screenshot(path=folder/(name+'.png'))

    def click(key):
        area='.places ' if key.startswith('site:') else '#panel '
        p.locator(f'{area}[data-act="{key}"]:visible').click()

    def state():
        return p.evaluate("""()=>{
          const w=debugWorld(),out={active:w.active,tick:w.tick}
          for(const id of ['home','house']){
            const n=w.nodes.find(n=>n.id===id),s=n.sim
            out[id]={owner:n.owner,care:s.care,aid:n.aid,reserve:s.reserve,
              identity:{seed:s.seed,ground:s.groundSeed,genes:s.lineage.genes,
                player:s.player,sugar:s.sugar,protein:s.protein,rooms:s.rooms,
                ants:s.ants.filter(a=>!a.rival).map(a=>[a.id,a.number,a.role,a.x,a.y,a.load,a.career])}}
          }
          return out
        }""")

    def fast():
        expect(p.locator('#pauseLabel')).to_be_visible()
        if p.locator('#speed').inner_text()=='1×':
            for _ in range(3):
                press('x')
        expect(p.locator('#speed')).to_have_text('8×')

    def until(condition):
        fast()
        press('Space')
        p.wait_for_function('()=>{const w=debugWorld(),s=w.nodes.find(n=>n.id==="house").sim;return '+condition+'}',timeout=120000)
        press('Space')
        expect(p.locator('#pauseLabel')).to_be_visible()

    def change(target):
        old=state()
        other=old['active']
        click('backBranch:'+target)
        snap('back-'+target)
        click('steward:'+target)
        new=state()
        assert new['active']==target and new[target]['owner']=='us'
        assert new[other]['owner']=='kin'
        assert new['tick']==old['tick']
        assert new[target]['care']['active']==False
        for key in ('home','house'):
            assert old[key]['identity']==new[key]['identity']
        print('Stewardship',other,'→',target,'identity, stores, cargo and careers intact.',flush=True)

    def reload():
        old=state()
        press('Escape')
        click('save')
        p.reload(timeout=90000)
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert state()==old

    fast()
    press('b')
    click('reserve:home')
    click('site:house')
    click('branch:house')
    click('split:house')
    press('Escape')
    orig=state()
    until('w.trips.some(t=>t.from==="home")')
    press('b')
    click('site:house')
    click('backBranch:house')
    click('steward:house')
    expect(p.locator('.dispatch .notice')).to_contain_text('Wait for')
    assert state()['active']=='home'
    snap('blocked')
    press('Escape')
    until('s.rooms>0 && !w.trips.some(t=>t.from==="home"||t.to==="home")')
    reload()
    grown=state()
    kin=grown['house']
    assert kin['owner']=='kin' and kin['care']['active']
    assert any('chamber' in e['text'] for e in kin['care']['history'])
    assert kin['identity']['ants'][0][-1]['delivered']>orig['house']['identity']['ants'][0][-1]['delivered']
    print('Earned at',round((grown['tick']-orig['tick'])/30),'seconds:',kin['identity'],flush=True)
    press('b')
    click('site:house')
    p.locator('.dispatch .habitat summary').first.click()
    expect(p.locator('.dispatch')).to_contain_text('started a chamber')
    snap('record')
    change('house')
    reload()
    until("w.tick>"+str(grown['tick']+30*30))
    press('b')
    click('site:home')
    assert state()['home']['care']['active']
    assert state()['home']['reserve']==32
    change('home')
    assert state()['home']['reserve']==32
    reload()
    if state()['home']['identity']['sugar']<12:
        until("w.nodes.find(n=>n.id==='home').sim.sugar>=12")
    press('b')
    click('site:house')
    before=state()
    assert before['home']['identity']['sugar']>=12
    click('reunite:house')
    after=state()
    assert after['house']['owner']=='kin'
    assert before['home']['identity']['sugar']-after['home']['identity']['sugar']==12
    assert after['house']['identity']['sugar']==before['house']['identity']['sugar']
    expect(p.locator('.dispatch')).to_contain_text('Reunion party')
    press("Escape")
    reload()
    until("w.nodes.find(n=>n.id==='house').owner==='us'")
    assert state()['tick']>=before['tick']+750
    assert state()['house']['identity']['seed']==before['house']['identity']['seed']
    press('b')
    click('site:house')
    snap('reunion')
    assert not errors,errors
    print('Reunion spent 12 sugar and arrived after reload. Reload and standing reserve passed.')
    p.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        play(browser,args.screenshots)
        browser.close()
