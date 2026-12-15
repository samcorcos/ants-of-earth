"""Observe a first scent refusal from tests/estrangement.js seed 73, then reunite the route."""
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
    for _ in range(args.speed.bit_length()-1):p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('()=>debugWorld().encounters?.length',timeout=90000)
    p.locator('#distress [data-act="encounter:0"]').click()
    expect(p.locator('#panel')).to_contain_text('83 and 58')
    p.locator('#panel summary',has_text='Compare families').click()
    snap(p,'tension')
    print(p.locator('#panel').inner_text()[:650])
    click('welcomeWorker:0')
    expect(p.locator('#panel')).to_contain_text('A place is reserved')
    p.keyboard.press('Escape')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugWorld().nodes.find(n=>n.id==="desert").sim.welcome.from')=='creek'
    p.keyboard.press('b')
    click('site:desert')
    click('visit:desert')
    p.keyboard.press('b')
    click('planwork:desert')
    p.keyboard.press('Escape')
    for _ in range(args.speed.bit_length()-1):p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('()=>debugGame().familiar?.creek||debugWorld().time>14700',timeout=1400000)
    assert p.evaluate('debugGame().familiar?.creek')
    p.keyboard.press('Escape')
    click('lineages')
    click('encounter:0')
    expect(p.locator('#panel')).to_contain_text('Future carriers can pass')
    snap(p,'introduction')
    assert not errors,errors
    print('PASS after introduction',p.evaluate('debugWorld().time'))
    b.close()
