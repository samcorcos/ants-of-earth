"""Compare successors, install one and verify worker continuity on an earned mature branch."""
from argparse import ArgumentParser
import json
from pathlib import Path
from shutil import which
from playwright.sync_api import expect,sync_playwright

parser=ArgumentParser()
parser.add_argument('checkpoint',type=Path,help='An endurance.js .endurance.json with a mature desert branch')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
if args.screenshots:args.screenshots.mkdir(exist_ok=True,parents=True)
from browser_server import fixture_origin as origin
w=json.loads(args.checkpoint.read_text())['w']
active=next(n for n in w['nodes'] if n['id']==w['active'])
fixture=json.dumps({'realm':w,'s':active.pop('sim'),'muted':True,'scents':True},separators=(',',':'))
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':fixture}]}]}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    p=b.new_page(storage_state=storage,viewport={'width':1280,'height':800})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/Ants-of-Earth.html'))
    p.goto(origin)
    expect(p.locator('#pauseLabel')).to_be_visible(timeout=15000)
    def snap(key):
        if args.screenshots:p.screenshot(path=args.screenshots/(key+'.png'))
    def click(key):
        p.locator(f'#panel [data-act="{key}"]').first.click()
    p.keyboard.press('b')
    click('site:desert')
    click('visit:desert')
    p.keyboard.press('Escape')
    click('lineages')
    before=p.evaluate('debugGame()')
    choice=p.locator('#panel [data-act="queen:0"]')
    expect(choice).to_be_enabled()
    choice.scroll_into_view_if_needed()
    snap('choices')
    print(p.locator('#panel [data-act^="queen:"]').all_inner_texts(),flush=True)
    click('queen:0')
    after=p.evaluate('debugGame()')
    for old, new in zip(before['ants'],after['ants'],strict=True):
        if not new['rival'] and not new.get('visiting'):
            inherited=new['career'].pop('inherited')
            assert inherited==old['career'].pop('inherited',dict(
                generation=before['lineage']['generation'],
                climate=before['lineage']['genes']['climate'],
                search=before['lineage'].get('search','classic')))
        assert old==new
    expect(p.locator('#panel')).to_contain_text('workers still follow an earlier family')
    assert before['sugar']==after['sugar']+4 and before['protein']==after['protein']+2
    assert after['lineage']['generation']==before['lineage']['generation']+1
    assert p.locator('#panel [data-act="queen:0"]').count()==0
    click('queen:local')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().queenPlan')=='local'
    assert p.evaluate('debugGame().lineage')==after['lineage']
    p.keyboard.press('Escape')
    click('lineages')
    p.locator('#panel summary',has_text='replacements here').first.click()
    snap('replaced')
    assert not errors,errors
    print('PASS successor, costs, same workers, ongoing delegation and family record after reload')
    b.close()
