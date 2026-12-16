"""Paired UI trial. Use a saved 5011s seed-73 shortage from research/empire.md."""
from argparse import ArgumentParser
from pathlib import Path
from time import monotonic
from shutil import which
from hashlib import sha256
from playwright.sync_api import sync_playwright,expect
parser=ArgumentParser(description=__doc__)
parser.add_argument('save',type=Path)
parser.add_argument('--speed',choices=(1,2,4,8),type=int,default=1)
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
    pages=[]
    for strategy in ['idle','relief']:
        p=b.new_page(storage_state=storage,viewport={'width':1280,'height':800})
        p.route(origin+'/',lambda route:route.fulfill(body=build,content_type='text/html'))
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(origin)
        p.set_default_timeout(15000)
        expect(p.locator('#pauseLabel')).to_be_visible()
        if strategy=='relief':
            snap(p,'01-warning')
            p.locator('#distress [data-act=distress]').click()
            share=p.locator('[data-act="relief:creek:house:desert"]')
            share.scroll_into_view_if_needed()
            snap(p,'02-share')
            share.click()
            expect(p.locator('#panel')).to_contain_text('Pantry Lane now shares')
            p.keyboard.press('Escape')
            p.reload()
            expect(p.locator('#pauseLabel')).to_be_visible()
            assert p.evaluate('debugWorld().nodes.find(n=>n.id==="house").aid')=='desert'
        pages.append(p)
    start=monotonic()
    for p in pages:
        for _ in range(args.speed.bit_length()-1):p.keyboard.press('x')
        p.keyboard.press('Space')
    result={}
    for t in list(range(5040,5540,60))+[5560]:
        for p,strategy in zip(pages,['idle','relief']):
            p.wait_for_function('t=>debugWorld().time>=t',arg=t,timeout=200000)
            result[strategy]=p.evaluate("""()=>Object.fromEntries(debugWorld().nodes
              .filter(n=>['house','creek','desert'].includes(n.id))
              .map(({id,sim:s})=>[id,[s.sugar,s.ants.filter(a=>!a.rival).length,s.stats.lost,s.pledge?.sent]]))""")
            if t in (5220,5400):snap(p,strategy+str(t))
        print(round(monotonic()-start,1),t,result,flush=True)
    idle=pages[0]
    idle.keyboard.press('b')
    idle.locator('#panel [data-act="site:creek"]').first.click()
    idle.locator('#panel [data-act="visit:creek"]').first.click()
    idle.keyboard.press('b')
    issue=idle.locator('#panel summary',has_text='Last interruption').first
    issue.click()
    replay=idle.locator('[data-act="replayBreak:creek"]')
    replay.scroll_into_view_if_needed()
    snap(idle,'03-ledger')
    replay.click()
    expect(idle.locator('.trace-fate')).to_contain_text('Packed for Mojave Wash')
    snap(idle,'04-replay')
    assert result['idle']['desert'][2]>result['relief']['desert'][2]
    assert not errors,errors
    b.close()
    print('PASS both paths and last export replay')
