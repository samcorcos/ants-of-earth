"""Local desktop acceptance for Living Road. Input folder from tests/road-return.js."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from hashlib import sha256
import sys,json
root=Path(__file__).resolve().parents[1]
from browser_server import static_server

def exercise(p,arm):
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(90000)
    panel=p.locator('#panel')
    press=p.keyboard.press
    def hit(action):
        panel.locator('[data-act="'+action+'"]').first.click()
    def picture(label):
        p.screenshot(path=output/(arm+'-'+label+'.png'))
    def board():
        press('Escape')
        hit('missions')
    try:
        p.goto(origin+'/',wait_until='domcontentloaded')
        if arm=='extinct':panel.locator('.road-route').wait_for(state='visible')
        else:p.locator('#pauseLabel').wait_for(state='visible')
        begin=p.evaluate('()=>debugWorld().tick')
        if arm!='extinct':board()
        section=panel.locator('.road-route')
        expected={'early':4,'follow':1,'home':2,'default':0,'legacy':0,'after':4,'extinct':4}[arm]
        assert panel.locator('[data-act^="roadReplay:"]').count()==expected
        info={'index':index,'browser':browser.version,'errors':errors,'tick':begin}
        if expected:
            section.scroll_into_view_if_needed()
            info['messages']=section.inner_text()
            print(arm,info['messages'].replace('\n',' | '),flush=True)
            picture('missions')
            buttons=section.locator('button')
            info['labels']=buttons.evaluate_all('els=>els.map(e=>e.getAttribute("aria-label"))')
            action='roadReplay:garden:'+('next' if arm in ['early','after','extinct'] else 'diverted' if arm=='home' else 'first')
            link=section.locator('[data-act="'+action+'"]')
            link.focus()
            press('Enter')
            select=p.get_by_label('Saved journey',exact=True)
            select.wait_for(state='visible')
            assert select.evaluate('e=>e===document.activeElement')
            info['selected']=select.locator('option:checked').inner_text()
            info['fate']=panel.locator('.trace-fate').inner_text()
            assert 'Living road' in info['selected']
            assert 'picked up at' in info['fate']
            info['motion']=panel.locator('[data-trace="play"]').inner_text()
            if arm=='follow':assert info['motion']=='Play'
            panel.locator('.trace-book input[type="range"]').press('End')
            picture('memory')
            if arm=='extinct':
                assert panel.locator('.trace-draft').is_hidden()
                assert panel.locator('.trace-book [data-act^="site:"]').count()==0
                press('Escape')
                assert panel.locator('.road-route').is_visible()
                assert p.evaluate('()=>debugWorld().tick')==begin
                assert not errors,errors
                (output/(arm+'.json')).write_text(json.dumps(info,indent=2))
                return
            hit('missions')
            assert panel.locator('[data-act^="roadReplay:"]').count()==expected
            press('Escape')
            press('b')
            locate=p.get_by_label('Locate a saved journey')
            locate.wait_for(state='visible')
            entries=locate.locator('option').all_text_contents()
            info['globe']=[s for s in entries if 'Living road' in s]
            print(arm,'Atlas',info['globe'],flush=True)
            assert len(info['globe'])==expected
            ix=next(i for i,row in enumerate(entries) if 'Living road' in row and 'Rose Garden' in row)
            locate.select_option(index=ix)
            earth=p.locator('#earth')
            for i in range(4):
                if 'Saved route' in earth.get_attribute('aria-label'):break
                earth.press('Enter')
            assert 'Saved route' in earth.get_attribute('aria-label')
            picture('atlas')
            earth.press('Enter')
            assert 'Living road' in p.get_by_label('Saved journey',exact=True).locator('option:checked').inner_text()
            assert begin==p.evaluate('()=>debugWorld().tick')
        assert not errors,errors
        (output/(arm+'.json')).write_text(json.dumps(info,indent=2))
    except Exception:
        picture('failed')
        print(p.locator('body').inner_text()[:1400],errors,flush=True)
        raise

src,output=map(Path,sys.argv[1:3])
output.mkdir(parents=True,exist_ok=True)
index=sha256((root/'dist/web/index.html').read_bytes()).hexdigest()
print(index,flush=True)
with static_server(root/'dist/web') as origin,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for arm in sys.argv[3:] or ['early','follow','home','default']:
        data=(src/(arm+'-120.json')).read_text()
        storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':data}]}]}
        p=browser.new_page(viewport={'width':1366,'height':768},storage_state=storage,reduced_motion='reduce' if arm=='follow' else 'no-preference')
        try:
            exercise(p,arm)
        finally:
            p.close()
    browser.close()
