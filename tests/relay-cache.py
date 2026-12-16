"""Use the visible Rose web, mark a detour and put the cache on its real turn.
Earn the initial save with node tests/rose-spillover.js --save /tmp/garden.json
"""
from pathlib import Path
from shutil import which
from sys import argv
from browser_server import game_origin
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
shots=Path(argv[2]) if len(argv)>2 else None
if shots:shots.mkdir(exist_ok=True,parents=True)
with game_origin(root/'dist') as origin,sync_playwright() as pw:
    state={'cookies':[],'origins':[{'origin':origin,'localStorage':[
        {'name':'ants-of-earth.1','value':Path(argv[1]).read_text()}]}]}
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport={'width':1024,'height':768},storage_state=state)
    p.set_default_timeout(120000)
    expect.set_options(timeout=90000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    panel=p.locator('#panel')
    def capture(which):
        if shots:p.screenshot(path=shots/(which+'.jpg'),quality=91)
    def action(name):
        return p.locator(f'[data-act="{name}"]:visible').first
    def orders():
        if not panel.is_visible():p.keyboard.press('o')
        expect(panel).to_be_visible()
        standing=p.locator('#standing')
        if not standing.evaluate('e=>e.open'):standing.locator(':scope>summary').click()
        relay=standing.locator('details').filter(has_text='Fruit relay').first
        if not relay.evaluate('e=>e.open'):relay.locator('summary').first.click()
        card=relay.locator('.relayPlan').filter(has_text='Plum 18')
        card.scroll_into_view_if_needed()
        assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        print('plan',card.inner_text().replace('\n',' | '),flush=True)
        return card
    p.goto(origin+'/Ants-of-Earth.html')
    expect(p.locator('#pauseLabel')).to_be_visible()
    tick=p.evaluate('debugGame().tick')
    card=orders()
    expect(card).to_contain_text('Web at cache')
    expect(card).to_contain_text('#02 picks')
    expect(card).to_contain_text('#06 hauls')
    lead,lost,paid=p.evaluate('''()=>{
        const s=debugGame(),porter=s.ants.find(a=>!a.rival&&a.number===6)
        return [s.web.ready-s.time,s.spider.lost,porter.career.delivered]
    }''')
    assert abs(lead-15.8)<0.01
    capture('risk')
    action('plan:17').click()
    expect(action('apply')).to_be_visible()
    point=p.evaluate('worldToScreen({x:1240,y:1020})')
    p.mouse.click(point['x'],point['y'])
    capture('turn')
    action('apply').click()
    p.wait_for_function('debugGame().foods[17].planned?.points.length===1')
    card=orders()
    expect(card).to_contain_text('Turn 1')
    expect(card).not_to_contain_text('web',ignore_case=True)
    capture('offer')
    action('satellite:17-at-1').click()
    expect(panel).to_contain_text('The cache stays put')
    capture('paid')
    assert p.evaluate('debugGame().tick')==tick
    assert p.evaluate('''()=>{
        const s=debugGame(),m=s.foods[17].planned.points[0],r=s.satellite
        return Math.hypot(r.cache.x-m.x,r.cache.y-m.y)<1&&r.innerPath.at(-1).x===r.outerPath[0].x
    }''')
    chosen=p.evaluate('debugGame().satellite')
    p.reload()
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().satellite')==chosen
    assert p.evaluate('debugGame().tick')==tick
    for _ in range(2):p.keyboard.press('x')
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().satellite?.passed>=2',timeout=150000)
    p.keyboard.press('Space')
    capture('walking')
    assert p.evaluate('debugGame().spider.lost')==lost
    assert p.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===6).career.delivered')>paid
    print('seconds before web armed',round(lead,2))
    print('relayed',p.evaluate('[debugGame().time,debugGame().satellite.passed,debugGame().satellite.stolen]'),flush=True)
    assert not errors,errors
    browser.close()
