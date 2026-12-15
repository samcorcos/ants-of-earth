"""Delegate urgent relief from a real pantry. Use a saved 5011s seed-73 shortage from research/empire.md."""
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
    p.keyboard.press('b')
    click('site:house')
    click('visit:house')
    p.keyboard.press('b')
    click('respond:house')
    expect(p.locator('#panel [data-act="respond:house"]')).to_have_text('Stop emergency sharing')
    p.keyboard.press('Escape')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugWorld().nodes.find(n=>n.id==="house").respond')
    for _ in range(args.speed.bit_length()-1):p.keyboard.press('x')
    start=monotonic()
    p.keyboard.press('Space')
    for t in [5060,5160,5260,5360,5460,5560]:
        p.wait_for_function('t=>debugWorld().time>=t',arg=t,timeout=180000)
        result=p.evaluate("""()=>Object.fromEntries(debugWorld().nodes
            .filter(n=>['house','creek','desert'].includes(n.id))
            .map(({id,sim:s})=>[id,[s.sugar,s.ants.filter(a=>!a.rival).length,s.stats.lost,s.relief]]))""")
        print(round(monotonic()-start,1),t,result,flush=True)
    p.keyboard.press('b')
    ledger=p.locator('#panel p',has_text='Last dispatch to').first
    ledger.scroll_into_view_if_needed()
    snap(p,'delegated')
    assert result['desert'][1]==7
    assert result['house'][3]['sent']>=6
    assert not errors,errors
    print('PASS real departures and survivor count after reload',ledger.inner_text())
    b.close()
