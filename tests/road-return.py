"""Local Chromium, desktop controls only. Input is a pickup save from road-return.js.
From repo root, npm run build, then python3 tests/road-return.py /tmp/road-return /tmp/road-shots
"""
import json
import sys
from hashlib import sha256
from pathlib import Path
from shutil import which
from time import monotonic
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
from browser_server import static_server

def trial(browser,origin,src,captures,arm):
    started=monotonic()
    active={'early':'early-pickup-4','both':'long-pickup-2','long':'long-pickup-2'}.get(arm,'follow-pickup-4')
    data=(src/(active+'.json')).read_text()
    saved=json.loads(data)
    print(arm,'pickup',sha256(data.encode()).hexdigest(),flush=True)
    p=browser.new_page(viewport={'width':1366,'height':768})
    # A new page can reach the menu with no storage under concurrent load.
    # Seed once before startup and let Save own the subsequent reload.
    p.add_init_script(f"""if(location.origin==='{origin}'&&!localStorage.getItem('ants-of-earth.1'))
        localStorage.setItem('ants-of-earth.1',{json.dumps(data)})""")
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    press=p.keyboard.press
    panel=p.locator('#panel')
    def wait(cond):
        p.wait_for_function('() => window.debugGame && ('+cond+')')
    def click(key):
        panel.locator('[data-act="'+key+'"]:visible').first.click(timeout=30000)
    def shot(name):
        p.screenshot(path=captures/(arm+'-'+name+'.png'))
    out={'arm':arm,'source':sha256(data.encode()).hexdigest(),'events':[]}
    def observe(name):
        row=p.evaluate("""()=>{const w=debugWorld(), s=debugGame(),a=s.ants.find(a=>a.id===s.player)
        return {tick:w.tick,t:(w.tick-w.finale.start)/30,at:w.active,worker:a.number,n:a.career.delivered,
        load:a.load,path:a.path,reason:a.reason,road:s.road,record:a.tripRecord,
        extras:s.lineage.economy.bonus,runs:s.lineage.economy.runs,stores:[s.sugar,s.protein],won:w.won,
        outcome:w.finale.record||w.finale.reason,outstanding:w.finale.status}}""")
        out['events'].append({'label':name,**row})
        print(arm,name,round(row['t'],2),row['worker'],row.get('reason'),row.get('outcome'),flush=True)
        return row
    def board(name):
        press('Escape')
        click('missions')
        section=panel.locator('.ending')
        section.scroll_into_view_if_needed()
        body=section.inner_text()
        out[name]=body
        print(arm,name,body[:600].replace('\n',' | '),flush=True)
        shot(name)
        press('Escape')
    def reload():
        press('Escape')
        click('save')
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function('() => window.debugWorld && debugWorld()?.finale',timeout=12000)
        p.locator('#pauseLabel').wait_for(state='visible',timeout=12000)
    try:
        p.goto(origin+'/',wait_until='domcontentloaded')
        p.wait_for_function('() => window.debugWorld && debugWorld()?.finale',timeout=12000)
        p.locator('#pauseLabel').wait_for(state='visible',timeout=12000)
        row=observe('loaded')
        assert row['tick']==saved['realm']['tick'] and row['load']=='sugar'
        if arm=='home':
            board('brief')
        if arm in ['home','both']:
            press('h')
            after=observe('direct')
            assert after['path']!=row['path'] and not after['record']['marked']
            assert 'Off the marked trail' in p.locator('#goal').inner_text()
            shot('direct')
        if arm=='both':
            number=4
            target=next(a['id'] for a in saved['s']['ants'] if not a['rival'] and a['number']==number)
            p.locator('#stores [data-act="workers"]').click()
            click('inspect:'+str(target))
            click('watch:'+str(target))
            assert observe('watch')['worker']==4
        for _ in range(3): press('x')
        press('Space')
        if arm=='both':
            wait('debugGame().ants.find(a=>a.id===debugGame().player).load==="sugar"')
            press('Space')
            prior=observe('next-pickup')
            press('h')
            after=observe('direct-follower')
            assert after['path']!=prior['path']
            press('Space')
        if arm in ('home','both'):
            wait('debugWorld().finale.elapsed>='+('78' if arm=='both' else '110'))
            press('Space')
            observe('deposited')
            board('credited')
            press('Space')
        wait("debugWorld().finale.status!=='running'")
        press('Space')
        terminal=observe('result')
        assert bool(terminal['won'])==(arm=='early'),terminal
        board('outcome')
        if arm in ('home','both'):
            reload()
            restored=observe('restored')
            assert terminal['outcome']==restored['outcome'] and terminal['won']==restored['won']
        assert not errors,errors
        out['seconds']=round(monotonic()-started,2)
        print(arm,'elapsed',out['seconds'],flush=True)
    except Exception:
        shot('failed')
        print(p.locator('body').inner_text()[:850],flush=True)
        raise
    finally:
        out['errors']=errors
        (captures/(arm+'.json')).write_text(json.dumps(out,indent=2))
        p.close()

src,captures=map(Path,sys.argv[1:3])
captures.mkdir(exist_ok=True,parents=True)
print('index',sha256((root/'dist/web/index.html').read_bytes()).hexdigest(),flush=True)
with static_server(root/'dist/web') as origin,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    print('Chromium',browser.version,flush=True)
    try:
        for arm in sys.argv[3:] or ['home','follow','early','both']:
            trial(browser,origin,src,captures,arm)
    finally:
        browser.close()
