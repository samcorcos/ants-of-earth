"""Normal speed operations test over four seasons, using a real private save.

python3 -u tests/seasons-client.py /tmp/empire/results/73-pledge.json /tmp/four-seasons
The browser reads its world for measurements only. Every order uses the UI.
"""
import argparse
import json
from hashlib import sha256
from pathlib import Path
from shutil import which
from time import monotonic
from playwright.sync_api import expect,sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('folder',type=Path)
parser.add_argument('--seconds',type=int,default=7500)
parser.add_argument('--build',type=Path,default=Path(__file__).resolve().parents[1]/'dist/Ants-of-Earth.html')
args=parser.parse_args()
args.folder.mkdir(exist_ok=True,parents=True)
build=args.build.read_bytes()
from browser_server import fixture_origin as origin
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
def log(event,**data):
    row={'wall':round(monotonic()-started,2),'event':event,**data}
    print(json.dumps(row),flush=True)
started=monotonic()
log('build',sha=sha256(build).hexdigest(),seconds=args.seconds)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
    p=browser.new_page(storage_state=storage,viewport={'width':1080,'height':720})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(body=build,content_type='text/html'))
    p.goto(origin)
    p.set_default_timeout(60000)
    expect(p.locator('#pauseLabel')).to_be_visible(timeout=60000)
    def click(key):
        p.locator('#panel [data-act="'+key+'"]').first.click()
    def snap(name):
        p.screenshot(path=args.folder/(name+'.png'))
    def snapshot():
        return p.evaluate("""()=>{
          const w=debugWorld()
          return {tick:w.tick,time:w.time,active:w.active,alerts:document.querySelector('#distress')?.innerText,
          total:w.deliveries,bytes:localStorage.getItem('ants-of-earth.1').length,
          nests:w.nodes.map(n=>{const s=n.sim;return [n.id,n.owner,s?.sugar,s?.protein,
          s?.ants.filter(a=>!a.rival).length,s?.stats.lost,s?.lineage.replacements||0,s?.lineage.recognition,s?.climate?.closed]})}
        }""")
    original=snapshot()
    log('opening',**original)
    def visit(site):
        p.keyboard.press('b')
        click('site:'+site)
        click('visit:'+site)
    # Use the normal standing orders to protect different parts of the network.
    for n in original['nests']:
        if n[1]!='us':continue
        if n[0]!=p.evaluate('debugWorld().active'):visit(n[0])
        if n[0]=='house':
            p.keyboard.press('b')
            click('respond:house')
            p.keyboard.press('Escape')
        p.keyboard.press('Escape')
        click('lineages')
        choice=p.locator('#panel [data-act="queen:local"]')
        if choice.count() and choice.first.is_visible():
            choice.first.click()
            log('delegate',site=n[0])
        p.keyboard.press('Escape')
    if p.evaluate('debugWorld().active')!='home':visit('home')
    snap('prepared')
    p.keyboard.press('Space')
    base=original['tick']
    start=monotonic()
    record=0
    seen=set()
    for t in range(5,args.seconds+5,5):
        p.wait_for_function('tick=>debugWorld().tick>=tick||debugGame().over',arg=base+t*30,timeout=90000,polling=500)
        if errors:raise AssertionError(errors)
        if p.evaluate('debugGame().over'):
            log('ended',**snapshot())
            break
        actions=p.locator('#distress button:enabled[data-act^="post:"],#distress button:enabled[data-act^="dam:"]')
        if actions.count():
            token=actions.first.get_attribute('data-act')
            if token and (token,int(t/50)) not in seen:
                seen.add((token,int(t/50)))
                try:
                    actions.first.click(timeout=2000)
                    log('response',action=token,at=t)
                except Exception as e:
                    log('missed',action=token,at=t,error=str(e)[:120])
        if t%60==0:
            data=snapshot()
            log('minute',**data)
            if t%600==0:snap('at-'+str(t))
        if t%1800==0 or t==args.seconds:
            # Save and reopen the actual tab, checking worker and store continuity.
            p.keyboard.press('Space')
            p.keyboard.press('Escape')
            click('save')
            prior=snapshot()
            saved=p.evaluate("localStorage.getItem('ants-of-earth.1')")
            (args.folder/('save-'+str(t)+'.json')).write_text(saved)
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible(timeout=60000)
            current=snapshot()
            for k in ['tick','active','nests','total']:assert prior[k]==current[k],(k,prior,current)
            record+=1
            log('reopen',seconds=t,bytes=len(saved))
            if t<args.seconds:p.keyboard.press('Space')
    log('end',reopens=record,client_seconds=round(monotonic()-start,1),errors=errors,**snapshot())
    browser.close()
