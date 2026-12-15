"""Run with the -before save produced by tests/migrant-choice.js."""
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
    p.locator('summary',has_text='Choose which sister').tap()
    candidate=p.locator('[data-act^="chooseMigrant:creek:"]',has_text='Send #10 ')
    expect(candidate).to_be_visible()
    candidate.scroll_into_view_if_needed()
    snap('options')
    candidate.tap()
    expect(p.locator('#panel')).to_contain_text('Worker 10 leaves')
    p.keyboard.press('Escape')
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function("debugWorld().trips.some(t=>t.named&&t.start+40-debugWorld().time<28)")
    p.keyboard.press('Space')
    p.keyboard.press('Escape')
    act('save')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    p.keyboard.press('Space')
    p.wait_for_function("!debugWorld().trips.some(t=>t.named)",timeout=60000)
    p.keyboard.press('Space')
    act('campaign')
    act('site:creek')
    act('visit:creek')
    moved=next(a for a in p.evaluate('debugGame().ants') if a.get('career',{}).get('originNumber')==10)
    act('workers')
    act('inspect:'+str(moved['id']))
    expect(p.locator('#panel')).to_contain_text('Arrived from Sierra Grove · originally Worker 10')
    expect(p.locator('#panel')).to_contain_text('Raised in generation 4')
    snap('arrival')
    print('PASS chosen worker 10, saved in transit, arrived as',moved['number'],flush=True)
    assert not errors,errors
    b.close()
