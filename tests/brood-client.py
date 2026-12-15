"""Play a shortage from the -before save produced by tests/brood-clock.js."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

parser=ArgumentParser()
parser.add_argument('save',type=Path)
parser.add_argument('target',default='garden',nargs='?')
parser.add_argument('--folder',type=Path)
parser.add_argument('--build',type=Path,default=Path('dist/Ants-of-Earth.html'))
args=parser.parse_args()
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
if args.folder:args.folder.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=30000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for mode in ('inspect','sweep','send'):
        p=browser.new_page(storage_state=storage,viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(origin+'/',lambda r:r.fulfill(path=args.build.resolve()))
        p.goto(origin)
        p.set_default_timeout(20000)
        def act(key):
            p.locator(f'[data-act="{key}"]:visible').first.tap()
        def snap(label):
            if args.folder:p.screenshot(path=args.folder/(label+'.png'))
        def stores(key):
            return p.evaluate('id=>debugWorld().nodes.find(n=>n.id===id).sim.protein',key)
        expect(p.locator('#pauseLabel')).to_be_visible()
        act('distress')
        send=p.locator(f'[data-act^="feedBrood:{args.target}:"]')
        expect(send).to_be_visible()
        donor=send.get_attribute('data-act').split(':')[-1]
        send.scroll_into_view_if_needed()
        snap('shortage')
        before_sweep=stores(donor)
        if mode=='sweep':
            act('sweepBrood:'+args.target)
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible()
            assert p.evaluate('id=>debugWorld().nodes.find(n=>n.id===id).sim.searchPolicy',args.target)=='fan'
            assert stores(donor)==before_sweep and stores(args.target)==0
            act('distress')
            expect(p.locator('#panel')).to_contain_text('Scouts already fan out')
            snap('sweep')
        elif mode=='inspect':
            act('visit:'+args.target)
            assert p.evaluate('debugWorld().active')==args.target
            snap('inspection')
        else:
            before=stores(donor)
            assert stores(args.target)==0
            send.tap()
            expect(send).to_have_count(0)
            assert stores(donor)==before-3
            snap('dispatch')
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible()
            assert stores(donor)==before-3
            trip="debugWorld().trips.some(t=>t.kind==='supply'&&t.to==="+repr(args.target)+"&&t.cargo==='protein')"
            assert p.evaluate(trip)
            baseline=p.evaluate('debugWorld().deliveries')
            for _ in range(3):p.keyboard.press('x')
            p.keyboard.press('Space')
            p.wait_for_function('!'+trip,timeout=90000)
            p.keyboard.press('Space')
            assert p.evaluate('debugWorld().deliveries')>baseline
            assert stores(args.target)>0
            print('PASS',donor,'sent 3,',args.target,'has',stores(args.target),'protein after reload and arrival')
            snap('arrival')
        assert not errors,errors
        p.close()
    browser.close()
