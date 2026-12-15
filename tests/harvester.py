"""Check paced departures and release from the saved warm seed 73 in tests/harvester-run.js."""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic
from shutil import which
from hashlib import sha256
from playwright.sync_api import sync_playwright,expect
parser=ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--speed',choices=(1,2,4,8),type=int,default=8)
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
    p=b.new_page(storage_state=storage,viewport={'width':1280,'height':800})
    p.route(origin+'/',lambda route:route.fulfill(body=build,content_type='text/html'))
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(origin)
    p.set_default_timeout(20000)
    expect(p.locator('#pauseLabel')).to_be_visible()
    def click(key):
        p.locator(f'#panel [data-act="{key}"]').first.click()
    p.keyboard.press('Escape')
    click('lineages')
    click('lineage:grain-pace')
    expect(p.locator('#panel')).to_contain_text('Release waiting workers')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().pulse.enabled')
    for _ in range(args.speed.bit_length()-1):p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('()=>debugGame().pulse.saved>75||debugGame().time>2550',timeout=580000)
    p.keyboard.press('Escape')
    click('lineages')
    control=p.locator('[data-act="lineage:grain-pace"]')
    control.scroll_into_view_if_needed()
    snap(p,'pulse')
    assert p.evaluate('debugGame().pulse.saved>75')
    print('PASS paced departures',p.evaluate('debugGame().pulse'))
    click('lineage:grain-pace')
    assert not p.evaluate('debugGame().pulse.enabled')
    assert not errors,errors
    b.close()
