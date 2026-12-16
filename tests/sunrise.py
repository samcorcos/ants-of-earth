"""After npm run build. Reuse the saves made by node tests/sunrise-run.js DIR."""
import argparse
from pathlib import Path
from subprocess import run
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=root/'dist')
parser.add_argument('--screenshots',type=Path)
parser.add_argument('--saves',type=Path)
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(parents=True,exist_ok=True)
origin='http://localhost'
with TemporaryDirectory() as work,sync_playwright() as pw:
    folder=args.saves or Path(work)
    if not args.saves:run(['node','tests/sunrise-run.js',folder],cwd=root,check=True)
    b=pw.chromium.launch(executable_path=which('chromium'))
    for width,age,plan in [(1280,68,'direct'),(1536,68,'ledge'),(1280,2,'direct')]:
        name=f'{width}-{age}'
        save=(folder/f'pick-{age}.json').read_text()
        state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
        p=b.new_page(viewport={'width':width,'height':864 if width==1536 else 720},
                     storage_state=state,reduced_motion='reduce' if age==2 else 'no-preference')
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(origin+'/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
        p.set_default_timeout(120000)
        p.goto(origin+'/')
        p.locator('#territory').click()
        atlas=p.locator('#earth')
        def hit(x,y):
            size=atlas.bounding_box()
            atlas.click(position={'x':x*size['width']/650,'y':y*size['height']/460})
        def shot(label):
            if not args.screenshots:return
            p.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")
            p.screenshot(path=args.screenshots/(name+'-'+label+'.jpg'))
        p.evaluate('()=>{window.before=JSON.stringify(debugWorld())}')
        hit(210,425)
        shot('local')
        hit(526,367)
        shot('park')
        hit(526,417)
        p.wait_for_function("document.querySelector('#earth').getAttribute('aria-label').includes('See trail')")
        shot('sun')
        hit(526,417)
        shot('route')
        desc=atlas.get_attribute('aria-label')
        print(name,desc,flush=True)
        assert not errors,errors
        assert p.evaluate('JSON.stringify(debugWorld())===window.before')
        assert 'Willow · Worker 1' in desc and ('Rising' if age==68 else 'Low water') in desc
        hit(283 if plan=='direct' else 528,420)
        shot('fly')
        assert p.evaluate('debugWorld().active')=='creek'
        assert p.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).number')==1
        assert p.evaluate('debugGame().foods[12].planned.points.length')==(0 if plan=='direct' else 2)
        for _ in range(3):p.keyboard.press('x')
        p.keyboard.press('Space')
        p.wait_for_function('debugWorld().nodes.find(n=>n.id==="creek").memories?.length')
        result=p.evaluate('debugWorld().nodes.find(n=>n.id==="creek").memories[0]')
        shot('haul')
        print(name,plan,result['fate'],flush=True)
        assert result['worker']==1 and 'rise' in result
        assert result['fate']==('Sunrise flood · load lost' if age==68 and plan=='direct' else 'Delivered')
        assert not errors,errors
        p.close()
    b.close()
