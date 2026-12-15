"""Prepare a host and observe workers leave. Use the 4499s seed-73 pledge from research/empire.md."""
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
    def visit(site):
        p.keyboard.press('b')
        click('site:'+site)
        click('visit:'+site)
    visit('creek')
    p.keyboard.press('b')
    click('planwork:creek')
    p.keyboard.press('Escape')
    visit('house')
    p.keyboard.press('b')
    click('respond:house')
    p.keyboard.press('Escape')
    visit('desert')
    p.keyboard.press('b')
    click('site:creek')
    p.locator('#panel summary',has_text='Emergency migration').click()
    click('refuge:creek')
    expect(p.locator('#panel [data-act="refuge:creek"]')).to_have_text('Release reserved spaces')
    p.locator('#panel [data-act="refuge:creek"]').scroll_into_view_if_needed()
    snap(p,'hold')
    p.keyboard.press('Escape')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugWorld().nodes.find(n=>n.id==="creek").sim.refuge.places')==3
    for _ in range(args.speed.bit_length()-1):p.keyboard.press('x')
    start=monotonic()
    p.keyboard.press('Space')
    p.wait_for_function('()=>debugWorld().trips.some(t=>t.kind==="move"&&t.from==="desert")||debugWorld().time>5500',timeout=1600000)
    p.keyboard.press('Space')
    trip=p.evaluate('debugWorld().trips.find(t=>t.kind==="move"&&t.from==="desert")')
    assert trip and trip['to']=='creek',p.evaluate('debugWorld().nodes.find(n=>n.id==="creek").sim.refuge')
    print('Away',len(trip['party']),trip['start'],round(monotonic()-start,1),flush=True)
    p.keyboard.press('b')
    click('site:creek')
    summary=p.locator('#panel summary',has_text='Emergency migration')
    if not summary.evaluate('e=>e.parentElement.open'):summary.click()
    expect(p.locator('#panel')).to_contain_text('called for help')
    p.locator('#panel p',has_text='called for help').scroll_into_view_if_needed()
    snap(p,'migrating')
    p.keyboard.press('Escape')
    p.keyboard.press('Space')
    p.wait_for_function('()=>!debugWorld().trips.some(t=>t.kind==="move")',timeout=100000)
    p.wait_for_function('()=>debugWorld().time>=5540',timeout=480000)
    p.keyboard.press('b')
    click('site:creek')
    crew=p.evaluate('debugWorld().nodes.find(n=>n.id==="creek").sim.ants.filter(b=>b.origin==="Mojave Wash")')
    assert len(crew)==3,crew
    p.locator('#panel summary',has_text='Emergency migration').click()
    link=p.locator('#panel button',has_text='now Worker').first
    link.scroll_into_view_if_needed()
    snap(p,'arrival')
    dest=int(link.get_attribute('data-act').split(':')[-1])
    link.click()
    assert p.evaluate('debugWorld().active')=='creek'
    assert p.evaluate('debugGame().player')==dest
    assert not errors,errors
    print('PASS permanent migration and following a worker at the new home, crew',len(crew))
    b.close()
