"""Exercise both hunting orders at two widths using an earned remembered trip.

node tests/empire-replay.js /tmp/73-pledge.json 18000 /tmp/check.json --until-revisit
npm run build
python3 tests/hunt.py /tmp/check.json
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from hashlib import sha256
from playwright.sync_api import sync_playwright,expect
parser=ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--evidence',type=Path)
args=parser.parse_args()
if args.evidence:args.evidence.mkdir(exist_ok=True,parents=True)
build=(Path(__file__).resolve().parents[1]/'dist/Ants-of-Earth.html').read_bytes()
print('Build',sha256(build).hexdigest(),flush=True)
from browser_server import fixture_origin as origin
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':args.save.read_text()}]}]}
errors=[]
def snap(page,key):
    if args.evidence:page.screenshot(path=args.evidence/(key+'.png'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
    for width,height in [(1366,768),(1536,864)]:
        p=b.new_page(storage_state=storage,viewport={'width':width,'height':height})
        p.route(origin+'/',lambda route:route.fulfill(body=build,content_type='text/html'))
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(origin)
        p.set_default_timeout(25000)
        expect(p.locator('#pauseLabel')).to_be_visible()
        p.keyboard.press('o')
        p.locator('#standing>summary').click()
        control=p.locator('[data-act="hunt:harvest"]')
        control.scroll_into_view_if_needed()
        expect(p.locator('#panel')).to_contain_text('set out to check')
        assert p.evaluate("document.getElementById('panel').scrollWidth<=document.getElementById('panel').clientWidth+1")
        print(p.evaluate("debugGame().hunt.last"))
        snap(p,str(width))
        control.click()
        expect(p.locator('[data-act="hunt:circuit"]')).to_be_visible()
        p.keyboard.press('Escape')
        p.reload()
        expect(p.locator('#pauseLabel')).to_be_visible()
        assert p.evaluate('debugGame().hunt.strategy')=='harvest'
        p.keyboard.press('o')
        p.locator('#standing>summary').click()
        p.locator('[data-act="hunt:circuit"]').click()
        assert p.evaluate('debugGame().hunt.strategy')=='circuit'
        p.close()
    b.close()
assert not errors,errors
