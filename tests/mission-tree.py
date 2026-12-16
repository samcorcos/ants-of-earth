"""Desktop campaign tree smoke test. Python Playwright and built single-file client.
Optional --mixed accepts a live save with adapted wet and dry branches awaiting a new worker.
"""
import argparse,json
from pathlib import Path
from earned_tools import show_all
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
args=argparse.ArgumentParser()
args.add_argument('--mixed',type=Path)
args.add_argument('--screens',type=Path)
opts=args.parse_args()
if opts.screens:opts.screens.mkdir(exist_ok=True,parents=True)
states=json.loads(check_output(['node','--input-type=module','-e',"""
import {campaign,advance,site} from './src/campaign.js'
import {createGame,command,step} from './src/sim.js'
import {mature} from './src/mature.js'
const out={grown:mature()}
for(const species of ['trail','guard','seed','fungus']){
  const s=createGame(),realm=campaign(s,species)
  command(s,{type:'auto'})
  for(let i=0;i<181*30;i++){step(s,1/30);advance(realm,1/30)}
  delete site(realm).sim
  out[species]={s,realm}
}
console.log(JSON.stringify(out))
"""],cwd=root))
from browser_server import fixture_origin as origin, serve_fixture
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])
    errors=[]
    def start(data,w=1024,h=720):
        state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':json.dumps(data)}]}]}
        page=b.new_page(viewport={'width':w,'height':h},storage_state=state)
        page.on('pageerror',lambda error:errors.append(str(error)))
        serve_fixture(page,root/'dist/index.html')
        page.goto(origin+'/')
        page.set_default_timeout(45000)
        show_all(page)
        page.keyboard.press('Escape')
        page.locator('#panel [data-act="missions"]').first.click()
        page.locator('.m-flow').wait_for()
        assert page.locator('.milestone').count()==9
        assert page.locator('#panel').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        return page
    def shot(label):
        if opts.screens:p.screenshot(path=opts.screens/(label+'.jpg'),quality=92)
    def click(name):
        p.locator('#panel [data-act="'+name+'"]').first.click()
    for key,first,second in [('trail','trunk','mesh'),('guard','stem','traveling'),('seed','keepers','runners'),('fungus','terrace','cuttings')]:
        p=start(states[key])
        shot(key)
        for id in (first,second):
            opt=p.locator('[data-act="path:'+id+'"]')
            assert opt.evaluate('e=>e.getBoundingClientRect().bottom<innerHeight'),key
            opt.click()
            assert p.evaluate('debugWorld().path.id')==id
        assert p.locator('.training .primary').count()==1
        click('path:leave')
        assert not p.evaluate('!!debugWorld().path')
        print('PASS',key,flush=True)
        p.close()
    p=start(states['grown'],1440,900)
    shot('grown')
    p.locator('.m-next button').click()
    assert p.locator('[data-act="found:0"]').count()==1
    p.close()
    if opts.mixed:
        p=start(json.loads(opts.mixed.read_text()))
        shot('wet-dry')
        visit=p.locator('.m-select button')
        dest=visit.get_attribute('data-act').split(':')[1]
        visit.click()
        assert p.evaluate('debugWorld().active')==dest
        assert p.locator('[data-act="lineage:era"]').is_visible()
        shot('daughter')
        print('PASS daughter Lineage',dest,flush=True)
        p.close()
    assert not errors,errors
    b.close()
