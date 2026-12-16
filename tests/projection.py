"""Desktop check of the model projection using an earned mixed save.
After npm run build, run python3 tests/projection.py. This creates a small mixed family fixture.
An optional save can supply a living mixed family with six residents, four sugar and one protein.
"""
from argparse import ArgumentParser
from pathlib import Path
from earned_tools import show_all
from subprocess import check_output
from shutil import which
from playwright.sync_api import sync_playwright

parser=ArgumentParser()
parser.add_argument('checkpoint',type=Path,nargs='?')
parser.add_argument('--screens',type=Path)
args=parser.parse_args()
if args.screens:args.screens.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
checkpoint=args.checkpoint.read_text() if args.checkpoint else check_output(['node','--input-type=module','-e',"""
import {campaign,site} from './src/campaign.js'
import {createGame,worker} from './src/sim.js'
import {lineageOrder} from './src/lineage.js'
import {queenOrder} from './src/queens.js'
const s=createGame(28),realm=campaign(s)
for(let i=0;i<5;i++)worker(s)
Object.assign(s,{rooms:2,capacity:10,sugar:30,protein:10})
s.stats.fed=10
lineageOrder(s,'era')
queenOrder(realm,'0')
worker(s)
realm.unlocked=true
delete site(realm).sim
console.log(JSON.stringify({realm,s,muted:true}))
"""],cwd=root,text=True)
from browser_server import fixture_origin as origin, serve_fixture
state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':checkpoint}]}]}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])
    errors=[]
    p=b.new_page(viewport={'width':1024,'height':720},storage_state=state)
    p.on('pageerror',lambda e:errors.append(str(e)))
    serve_fixture(p,root/'dist/index.html')
    p.goto(origin+'/')
    p.set_default_timeout(45000)
    show_all(p)
    def act(key):
        p.locator(f'#panel [data-act="{key}"]:visible').first.click()
    def shot(label):
        if args.screens:p.screenshot(path=args.screens/(label+'.jpg'))
    p.keyboard.press('b')
    act('lineages')
    panel=p.locator('#panel')
    before=p.evaluate('debugGame()')
    assert 'No time passes here' in panel.inner_text()
    button=p.locator('[data-act="lineage:era"]')
    button.scroll_into_view_if_needed()
    shot('before')
    assert button.is_enabled()
    act('lineage:era')
    after=p.evaluate('debugGame()')
    # Snapshot the previous inheritance without changing bodies or brood.
    for a,old in zip(after['ants'],before['ants'],strict=True):
        if not a['rival'] and not a.get('visiting') and not old['career'].get('inherited'):
            frozen=a['career'].pop('inherited')
            assert frozen['generation']==before['lineage']['generation']
            assert frozen['climate']==before['lineage']['genes']['climate']
        assert a==old
    for egg,old in zip(after['brood'],before['brood'],strict=True):
        if not old.get('natal'):
            assert egg.pop('natal')['traits']['generation']==before['lineage']['generation']
        assert egg==old
    assert '0 of ' in panel.inner_text()
    assert after['lineage']['generation']==before['lineage']['generation']+250
    assert after['lineage'].get('replacements')==before['lineage'].get('replacements')
    assert not panel.evaluate('s=>s.scrollWidth>s.clientWidth+1')
    shot('applied')
    p.reload()
    p.keyboard.press('b')
    act('lineages')
    data=p.evaluate('debugGame()')
    assert data['lineage']['generation']==after['lineage']['generation']
    pair=p.locator('.living-family button')
    assert pair.count()>=1 if args.checkpoint else pair.count()==2
    def find(element):
        aid=int(element.get_attribute('data-act').split(':')[-1])
        return next(a for a in data['ants'] if a['id']==aid)
    for i in range(pair.count()):
        a=find(pair.nth(i))
        name='veteran'+str(i+1)
        g=a['career']['inherited']['generation']
        act('inspect:'+str(a['id']))
        note=p.locator('#panel .worker-history',has_text='generation '+str(g)).first
        note.wait_for()
        if g>=250:assert 'Climate model' in note.inner_text()
        note.scroll_into_view_if_needed()
        shot(name)
        print('PASS',name,note.inner_text(),flush=True)
        p.keyboard.press('Escape')
        p.keyboard.press('b')
        act('lineages')
    if args.checkpoint and data['habitat']=='house' and data['capacity']==7:
        plan=p.locator('[data-act="planwork:house"]')
        if plan.count():
            plan.scroll_into_view_if_needed()
            shot('plan')
            plan.click()
            assert p.evaluate('debugGame().buildTo')==data['rooms']+1
            print('PASS room planned from Lineage',flush=True)
    assert not errors,errors
    b.close()
