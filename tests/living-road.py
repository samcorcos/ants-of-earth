"""Desktop controls test for the Living Road finale from an earned campaign."""
from argparse import ArgumentParser
from subprocess import run
from tempfile import TemporaryDirectory
from pathlib import Path
import json
from shutil import which
from browser_server import serve_fixture, fixture_origin as origin
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser()
parser.add_argument('--build',type=Path,default=root/'dist/Ants-of-Earth.html')
parser.add_argument('--snapshot',type=Path)
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory() as tmp:
    src=args.snapshot or Path(tmp)/'mesh.json'
    if not args.snapshot:
        run(['node','tests/trail-mastery.js','mesh','--snapshot',src],cwd=root,check=True)
    w=json.loads(src.read_text())

s=next(n for n in w['nodes'] if n['id']==w['active']).pop('sim')
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name':'ants-of-earth.1','value':json.dumps(dict(s=s,realm=w,scents=True,muted=True))}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1280,'height':720},storage_state=state)
    serve_fixture(page, args.build)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin)
    page.set_default_timeout(90000)
    press=page.keyboard.press
    panel=page.locator('#panel')
    def click(key):
        panel.locator(f'[data-act="{key}"]').first.click()
    def missions():
        press('Escape')
        click('missions')
    missions()
    click('ending:roads')
    if args.screenshots:
        page.screenshot(path=args.screenshots/'before.jpg')
    for id in ['garden','house']:
        click('visit:'+id)
        # Play the two richest safe sources still available. A hard-coded
        # patch can already be empty by the time the seventh nest opens.
        food=page.evaluate("""() => {
            const s=debugGame()
            return s.foods.filter(f=>f.seen&&f.amount>=3&&!f.heavy&&!(f.alarm>s.time))
              .sort((a,b)=>b.amount-a.amount).slice(0,2).map(f=>f.id)
        }""")
        assert len(food)==2,(id,food)
        food.append(food[0])
        # Use the same eligibility as trail-mastery.js teach. A sister in
        # the original crew can already be carrying a load in this earned save.
        crew=page.evaluate('''() => debugGame().ants.filter(
            a=>!a.rival&&!a.haul&&!a.load&&!a.visiting&&!a.errand&&
            a.health>=.8&&['idle','move','scout','forage'].includes(a.task)
        ).slice(0,3).map(a=>a.id)''')
        assert len(crew)==3,(id,crew)
        if id=='house':
            # Contest the northeast cricket with two sisters instead of
            # exposing both to Red on the way to the plum. Lead with the
            # closest available sister. The first pickup alone earns nothing.
            food=[4,3,4]
            crew=page.evaluate("""ids=>{
                const s=debugGame(),f=s.foods[4]
                const d=id=>{
                    const a=s.ants.find(a=>a.id===id)
                    return Math.hypot(a.x-f.x,a.y-f.y)
                }
                return ids.sort((a,b)=>d(a)-d(b))
            }""",crew)
        print(id,crew,food,flush=True)
        for i,worker in enumerate(crew):
            page.locator('#stores [data-act="workers"]').click()
            click('inspect:'+str(worker))
            click('take:'+str(worker))
            if i<2 and not page.evaluate('id=>!!debugGame().foods[id].planned',food[i]):
                press('o')
                click('plan:'+str(food[i]))
                page.locator('#routeTools [data-act="apply"]').click()
            press('o')
            panel.locator(f'[data-act="repeat:{food[i]}"]').click()
            route=page.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).haul')
            assert route and route['source']==food[i],(id,worker,food[i],route)
        missions()
    press('Escape')
    for _ in range(3):press('x')
    press('Space')
    page.wait_for_function('debugWorld().finale.elapsed>=58',timeout=130000)
    missions()
    if args.screenshots:
        page.screenshot(path=args.screenshots/'during.jpg')
    assert '/2 nests ready' in panel.inner_text()
    press('Escape')
    page.wait_for_function("debugWorld().finale.status!=='running'",timeout=130000)
    print(page.evaluate('debugWorld().finale.record||debugWorld().finale.reason'))
    assert page.evaluate("debugWorld().won")
    record=page.evaluate('debugWorld().finale.record')
    assert 'Rose Garden' in record and 'Pantry Lane' in record and 'Cricket #5' in record,record
    assert not errors,errors
    browser.close()
