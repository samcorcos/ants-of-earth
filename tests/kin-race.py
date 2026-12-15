"""Use the -before save from tests/kin-flight.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

parser=ArgumentParser()
parser.add_argument('save',type=Path)
parser.add_argument('--folder',type=Path)
args=parser.parse_args()
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
if args.folder:args.folder.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    for name in ('race','let-go'):
        p=b.new_page(storage_state=storage,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(origin+'/',lambda r:r.fulfill(path=Path('dist/Ants-of-Earth.html').resolve()))
        p.goto(origin)
        p.set_default_timeout(30000)
        def act(key):
            p.locator(f'[data-act="{key}"]:visible').first.tap()
        def snap(label):
            if args.folder:p.screenshot(path=args.folder/(label+'.png'))
        expect(p.locator('#pauseLabel')).to_be_visible()
        act('distress')
        expect(p.locator('.d-kin')).to_contain_text('Rose Garden')
        snap('decision')
        act('inspectSite:creek')
        choice=p.locator('[data-act="found:1"]')
        choice.scroll_into_view_if_needed()
        snap('launch')
        if name=='race':act('found:1')
        p.keyboard.press('Escape')
        act('menu')
        act('save')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        for _ in range(3):p.keyboard.press('x')
        p.keyboard.press('Space')
        node="debugWorld().nodes.find(n=>n.id==='creek')"
        p.wait_for_function(node+".owner!=='wild'",timeout=120000)
        p.keyboard.press('Space')
        owner=p.evaluate(node+'.owner')
        assert owner==('us' if name=='race' else 'kin'),owner
        act('campaign')
        p.locator('.places [data-act="site:creek"]').tap()
        snap(name)
        if name=='let-go':
            expect(p.locator('[data-act="backBranch:creek"]')).to_be_visible()
        print('PASS',name,owner,p.evaluate(node+'.parent'),flush=True)
        assert not errors,errors
        p.close()
    b.close()
