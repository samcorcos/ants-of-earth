"""Inspect both living shores without changing the active worker or mainland trail.

node tests/campaign-run.js guard --save /tmp/winner.json
python tests/pacific-atlas.py /tmp/winner.json --screenshots /tmp/pacific-atlas
"""
import argparse
import base64
import re
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('save',type=Path)
parser.add_argument('--place',choices=['hilo','honolulu','preview'],default='hilo')
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--dist',type=Path,default=root/'dist')
args=parser.parse_args()
folder=args.screenshots
if folder:folder.mkdir(exist_ok=True,parents=True)
origin='http://localhost'
fixture="""
import {readFileSync} from 'node:fs'
import {site,advance} from './src/campaign.js'
import {step} from './src/sim.js'
import {launchPacific} from './src/pacific.js'
const id=process.argv[2],save=JSON.parse(readFileSync(process.argv[1],'utf8')),w=save.realm
site(w).sim=save.s
const reason=launchPacific(w,id,10,id==='hilo'?'road':'beach')
if(reason)throw Error(reason)
for(let i=0;i<66*30;i++){
  step(save.s)
  advance(w,1/30)
}
delete site(w).sim
console.log(JSON.stringify(save))
"""
save=args.save.read_text() if args.place=='preview' else check_output([
    'node','--input-type=module','-e',fixture,str(args.save.resolve()),args.place],cwd=root,text=True)
state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
expect.set_options(timeout=35000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1280,'height':800},storage_state=state)
    page.set_default_timeout(65000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(origin+'/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    page.goto(origin+'/')
    page.keyboard.press('b')
    atlas=page.locator('#earth')
    expect(atlas).to_be_visible()
    before=page.evaluate('JSON.stringify(debugWorld())')
    def capture(name):
        page.wait_for_timeout(750)
        desc=atlas.get_attribute('aria-label')
        print(name,desc[:105],flush=True)
        if folder:
            (folder/(name+'.jpg')).write_bytes(base64.b64decode(atlas.evaluate("el=>el.toDataURL('image/jpeg',.89).split(',')[1]")))
        assert not errors,errors
        return desc
    def hit(x,y):
        size=atlas.bounding_box()
        atlas.click(position={'x':x*size['width']/650,'y':y*size['height']/460})
    if args.place=='preview':
        page.emulate_media(reduced_motion='reduce')
        hit(440,427)
        expect(atlas).to_have_attribute('aria-label',re.compile('.*P shows.*'))
        atlas.press('p')
        assert 'Hawaiian Islands' in capture('01-group')
        hit(298,180)
        assert 'Honolulu' in capture('02-island')
        atlas.press('+')
        assert 'Honolulu' in capture('03-ground')
        atlas.press('+')
        assert before==page.evaluate('JSON.stringify(debugWorld())')
        atlas.press('Enter')
        expect(page.locator('#pacific h2')).to_have_text('Honolulu')
        assert before==page.evaluate('JSON.stringify(debugWorld())')
        page.keyboard.press('Escape')
    else:
        atlas.press('g')
        atlas.press('ArrowRight')
        atlas.press('ArrowLeft')
        desc=capture('00-source')
        scout=re.search(r'Worker [0-9]+',desc).group()
        worker=page.evaluate('number=>debugGame().ants.find(a=>!a.rival&&(a.number??a.id+1)===number).id',int(scout.split()[1]))
        hit(440,427)
        expect(atlas).to_have_attribute('aria-label',re.compile('.*P shows.*'))
        assert scout in capture('01-Earth')
        hit(95,230)
        for i,name in enumerate(['islands','coast','trail','worker']):
            if i:atlas.press('+')
            desc=capture('0'+str(i+2)+'-'+name)
            assert scout in desc and 'Pacific atlas' in desc
            if name=='trail':
                assert ('Inland' if args.place=='hilo' else 'Strand') in desc
            if name=='worker':
                assert 'Carrying sugar' in desc
        for i,name in enumerate(['trail','coast','islands','earth']):
            atlas.press('-')
            desc=capture('0'+str(i+6)+'-'+name)
            assert scout in desc
        page.emulate_media(reduced_motion='reduce')
        atlas.press('p')
        for _ in range(3):atlas.press('+')
        hit(327,29)
        assert scout in capture('10-return')
        assert before==page.evaluate('JSON.stringify(debugWorld())')
        atlas.press('Enter')
        expect(atlas).not_to_be_visible()
        assert page.evaluate('debugGame().player')==worker
    assert not errors,errors
    browser.close()
