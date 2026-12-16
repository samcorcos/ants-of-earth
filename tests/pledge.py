"""After npm run build, run python3 tests/pledge.py [--speed 1 --minutes 15].
Loads an earned victory and plays forward to the drought, then uses only UI.
"""
import argparse
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from subprocess import run
from time import monotonic
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
args=argparse.ArgumentParser()
args.add_argument('--speed',type=int,choices=(1,2,4,8),default=4)
args.add_argument('--minutes',type=int,default=2)
args.add_argument('--fixture',type=Path)
args.add_argument('--screenshots',type=Path)
opt=args.parse_args()
if opt.screenshots: opt.screenshots.mkdir(exist_ok=True,parents=True)
from browser_server import fixture_origin as origin
with TemporaryDirectory() as d, sync_playwright() as pw:
    save=opt.fixture or Path(d)/'save.json'
    if not opt.fixture:
        run(['node','tests/campaign-run.js','trail','--save',save],check=True,cwd=root)
        run(['node','--input-type=module','-e',"""
        import {readFileSync,writeFileSync} from 'node:fs'
        import {step} from './src/sim.js'
        import {advance,site} from './src/campaign.js'
        import {recordHistory} from './src/history.js'
        const save=JSON.parse(readFileSync(process.argv[1])),w=save.realm
        site(w).sim=save.s
        while(w.tick<4700*30){
          step(site(w).sim,1/30)
          advance(w,1/30)
          recordHistory(site(w).sim)
        }
        save.s=site(w).sim
        delete site(w).sim
        writeFileSync(process.argv[1],JSON.stringify(save))
        """,save],check=True,cwd=root)
    storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save.read_text()}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1280,'height':800},storage_state=storage)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(body=(root/'dist/Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    # A saved seven-nest campaign can spend several seconds painting the
    # atlas on a busy runner. The in-game deadlines below are unchanged.
    p.set_default_timeout(30000)
    p.set_default_navigation_timeout(60000)
    p.goto(origin)
    def snap(name):
        if opt.screenshots:p.screenshot(path=opt.screenshots/(name+'.png'))
    def click(k):p.locator(f'#panel [data-act="{k}"]').first.click()
    def start():
        for i in range(opt.speed.bit_length()-1):p.keyboard.press('x')
        p.keyboard.press('Space')
    def wait(t):
        p.wait_for_function('t=>debugWorld().time>=t',arg=t,timeout=150000)
    expect(p.locator('#pauseLabel')).to_be_visible()
    p.keyboard.press('b')
    click('site:house')
    click('visit:house')
    p.keyboard.press('b')
    click('site:desert')
    p.locator('summary',has_text='Teach a supply line').click()
    p.locator('[data-act="pledge:desert:0"]').scroll_into_view_if_needed()
    snap('01-jam')
    click('pledge:desert:0')
    assert p.evaluate('debugGame().pledge.kind')=='sugar'
    click('close')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().pledge.to')=='desert'
    begin=monotonic()
    start()
    p.wait_for_function('debugGame().pledge.sent>=6',timeout=110000)
    p.keyboard.press('b')
    snap('02-transit')
    click('site:desert')
    click('visit:desert')
    p.keyboard.press('b')
    follow=p.locator('#panel [data-act^="packer:house:"]').first
    follow.scroll_into_view_if_needed()
    snap('03-credit')
    worker=int(follow.get_attribute('data-act').split(':')[-1])
    follow.click()
    assert p.evaluate('debugGame().player')==worker
    assert p.evaluate('debugWorld().active')=='house'
    snap('04-worker')
    for minute in range(1,opt.minutes+1):
        wait(4700+minute*60)
        data=p.evaluate("""()=>{let w=debugWorld(),a=w.nodes.find(n=>n.id==='desert'),b=debugGame();
        return [w.time,a.owner,a.sim.sugar,a.sim.ants.filter(v=>!v.rival).length,b.sugar,b.pledge?.sent,b.pledge?.state]}""")
        print('elapsed',round(monotonic()-begin,1),'world/owner/sugar/workers/donor/sent/state',data,flush=True)
        if minute in (1,3,7,12,15):snap('minute-'+str(minute))
        assert data[1]=='us' and data[5]>=6
    assert not errors,errors
    browser.close()
