"""Run with the -9-settled save from tests/kin-relay.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

parser=ArgumentParser()
parser.add_argument('checkpoint',type=Path)
parser.add_argument('--folder',type=Path)
parser.add_argument('--build',type=Path,default=Path('dist/Ants-of-Earth.html'))
args=parser.parse_args()
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.checkpoint.read_text()}]}]}
if args.folder:args.folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(storage_state=storage,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(origin+'/',lambda r:r.fulfill(path=args.build.resolve()))
    p.goto(origin)
    p.set_default_timeout(20000)
    expect(p.locator('#pauseLabel')).to_be_visible()
    def act(key):
        p.locator(f'[data-act="{key}"]:visible').first.tap()
    def snap(label):
        if args.folder:p.screenshot(path=args.folder/(label+'.png'))
    act('campaign')
    act('site:creek')
    act('branch:creek')
    expect(p.locator('#panel')).to_contain_text('Worker 16 from Sierra Grove')
    snap('guide')
    act('split:creek')
    act('site:desert')
    expect(p.locator('[data-act="supply:desert"]')).to_contain_text('50s')
    act('supply:desert')
    expected=p.evaluate('debugWorld().deliveries')+1
    p.keyboard.press('Escape')
    act('menu')
    act('save')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate("debugWorld().trips.some(t=>t.to==='desert' && t.route?.join(',')==='forest,creek,desert')")
    for _ in range(3):p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function("!debugWorld().trips.some(t=>t.to==='desert')",timeout=90000)
    p.keyboard.press('Space')
    assert p.evaluate('debugWorld().deliveries')>=expected
    assert p.evaluate("debugWorld().nodes.find(n=>n.id==='creek').owner")== 'kin'
    print('PASS #16 guides freight through independent Willow Creek after a restart')
    assert not errors,errors
    b.close()
