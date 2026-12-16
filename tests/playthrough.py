"""Play 30 colony minutes through the bundled client using keyboard and mouse.

npm run build
python tests/playthrough.py --speed 4 --screenshots /tmp/season
python tests/playthrough.py --after-summer /tmp/season --speed 4
python tests/playthrough.py --after-summer /tmp/late --resume /tmp/season/1440.json --branches auto house
Use --speed 1 for a real-time run. The heat challenge outcome depends on timing.
"""
from earned_tools import show_all, single_trip
import argparse
import hashlib
import json
import time
from browser_server import game_origin
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

BUILD = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'


def play(page, url, speed, screenshots, saves):
    started = time.monotonic()
    page.goto(url)
    page.wait_for_function("window.debugGame?.()?.tick > 0")
    press = page.keyboard.press

    def state():
        return page.evaluate('debugGame()')

    def wait(condition, seconds=90):
        page.wait_for_function(
            f"""() => {{
                const s = debugGame()
                const a = s.ants.find(b=>b.id===s.player)
                return s.over || ({condition})
            }}""", timeout=1000*(60+5*seconds/speed))
        assert not page.evaluate('debugGame().over'), 'Colony lost during '+condition

    def at(t):
        wait(f's.time >= {t}', max(0, t-page.evaluate('debugGame().time')))

    def snap(name):
        s = state()
        n = sum(not b['rival'] for b in s['ants'])
        print(f"{time.monotonic()-started:.1f}s | {s['time']:.1f} game seconds | {name} | "
              f"{n} workers, {s['sugar']} sugar, {s['rooms']} chambers, {s['stats']}", flush=True)
        if screenshots:
            page.screenshot(path=screenshots / f"{int(s['time']):04}-{name}.png")

    def click(action):
        page.locator(f'[data-act="{action}"]').first.click(timeout=60000)

    def role(worker, job):
        click('workers')
        click(f'inspect:{worker}')
        snap(job+'-assignment')
        click(f'role:{worker}:{job}')
        assert any(b['id'] == worker and b['role'] == job for b in state()['ants'])

    def focus(source):
        press('o')
        # A worker can empty the patch between reading the HUD and opening
        # Orders. The game releases that focus and hides the action.
        current = state()
        if current['focus']==source or source>=0 and not current['foods'][source]['amount']:
            press('Escape')
            return
        click(f'focus:{source}')
        current = state()
        assert current['focus']==source or source>=0 and not current['foods'][source]['amount']

    for _ in range({1:0, 2:1, 4:2}[speed]):
        press('x')
    expect(page.locator('#speed')).to_have_text(f'{speed}×')
    snap('start')
    show_all(page)

    for i, kind in enumerate(('sugar','protein')):
        if i:
            press('e')
            wait('!a.inside')
            click('minus')
            click('minus')
        food = state()['foods'][i]
        target = page.evaluate('f=>worldToScreen(f)',food)
        single_trip(page, target['x'],target['y'])
        wait(f'a.load === "{kind}"', 35)
        snap('carrying-'+kind)
        wait(f'a.inside && s.stats.delivered >= {i+1}', 40)
    snap('pantry')
    click('dig')
    wait('s.rooms===1')
    press('t')
    wait('a.auto')
    at(185)
    wait('s.history.firsts.sister && s.stats.fed > 0',120)
    snap('delegation')
    press('j')
    expect(page.locator('#panel')).to_contain_text('Colony memories')
    click('notes')
    snap('field-notes')
    press('Escape')

    at(285)
    # Let any in-progress delivery complete before returning to the nest.
    press('h')
    wait('a.inside && !a.load')
    click('dig')
    wait('s.rooms===2')
    if not next(b for b in state()['ants'] if b['id']==state()['player'])['auto']:
        click('auto')
    snap('second-chamber')
    at(540)
    s = state()
    scout = next(b['id'] for b in s['ants'] if not b['rival'] and b['id'] != s['player'])
    role(scout,'scout')
    click('workers')
    click(f'watch:{scout}')
    wait('!a.inside && a.auto')
    snap('scouting')
    # Sweep the yard with the minimap, then restore the following camera.
    box = page.locator('#map').bounding_box()
    for x,y in ((.25,.7),(.65,.45),(.83,.25)):
        if not page.locator('#map').is_visible():
            break
        page.mouse.click(box['x']+box['width']*x,box['y']+box['height']*y)
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")
        snap('survey-'+str(int(x*100)))
    press('f')
    at(740)
    snap('cooldown')
    at(940)
    if any(b['id']==scout for b in state()['ants']):
        role(scout,'general')

    # Stockpile from known fruit only. Change priorities as nearby food runs dry.
    for t in range(960,1800,30):
        at(t)
        if saves and t%60==0:
            checkpoint(page,saves/f'{t}.json')
        s = state()
        if s['sugar']>=45:
            if s['focus']!=-1:
                focus(-1)
        elif s['focus']==-1:
            fruit = [f for f in s['foods'] if f['seen'] and f['kind']=='sugar' and f['amount']]
            if fruit:
                focus(max(fruit,key=lambda f:f['amount'])['id'])
        if t%120==0:
            snap('reserve')
    at(1800)
    if saves:
        checkpoint(page,saves/'1800.json')
    press('j')
    s = state()
    snap('journal')
    print('Firsts:',s['history']['firsts'], flush=True)
    assert s['history']['peak'] >= 2 and s['stats']['fed'] > 0
    assert s['stats']['delivered'] > 2 and s['rooms'] >= 2
    if s['history']['won']:
        expect(page.locator('#panel')).to_contain_text('Summer survivors')
    print('PASS: 30 colony minutes. Heat challenge won:',s['history']['won'])


def checkpoint(page, path):
    """Use Save here, preserving the exact browser save, including campaign time."""
    page.keyboard.press('Escape')
    paused_at = page.evaluate('debugGame().time')
    page.locator('#panel [data-act=save]').click()
    raw = page.evaluate("localStorage.getItem('ants-of-earth.1')")
    second = json.loads(raw)['s']['time']
    assert second == paused_at, 'Save did not update'
    path.write_text(raw)
    print(f'Checkpoint {second:.1f}s in {path}',flush=True)


def continuation(page, branch, args):
    """The colony clock and camera are live. Read the HUD and sample its underlying state."""
    press = page.keyboard.press
    panel = page.locator('#panel')
    def click(action):
        panel.locator(f'[data-act="{action}"]').first.click()
    def capture(label):
        if args.screenshots:
            page.screenshot(path=args.screenshots/f'{branch}-{label}.jpg',quality=88)

    expect(page.locator('#pauseLabel')).to_be_visible()
    if branch=='fan':
        press('o')
        controls = page.locator('#standing')
        if controls.get_attribute('open') is None:
            controls.locator(':scope > summary').click()
        search = controls.locator('details:not([open]) > summary',has_text='Search ·')
        if search.count():
            search.click()
        click('search:fan')
        assert page.evaluate("debugGame().searchPolicy==='fan'")
        capture('standing')
        press('Escape')
    elif branch in ('garden','house'):
        press('b')
        site = panel.locator(f'.places [data-act="site:{branch}"]')
        expect(site).to_be_visible()
        site.click()
        capture('launch')
        action = panel.locator('[data-act="found:0"]')
        if not action.count() or not action.is_enabled():
            raise AssertionError(f'No delegated founding available for {site.inner_text()} at this checkpoint. '
                                 +panel.locator('.dispatch').inner_text()[:400])
        action.click()
        assert page.evaluate("id=>debugWorld().trips.some(t=>t.kind==='found'&&t.to===id)",branch)
        press('Escape')
    for _ in range({1:0, 2:1, 4:2}[args.speed]):
        press('x')
    expect(page.locator('#speed')).to_have_text(f'{args.speed}×')
    # Do not use unseen source positions or automatic game commands to guide play.
    def sample():
        return page.evaluate("""()=>{
          const s=debugGame(), w=debugWorld()
          const nest=s=>({sugar:s.sugar,protein:s.protein,workers:s.ants.filter(a=>!a.rival).length,
            ...s.stats, hungry:Math.round(s.hungry),over:s.over})
          return {at:s.time,...nest(s), summer:s.history.won,focus:s.focus,
            known:s.foods.filter(f=>f.kind==='sugar'&&f.seen&&f.amount).map(f=>[f.name,f.amount]),
            goal:document.querySelector('#goal').innerText,
            events:s.events.slice(-6).map(e=>[Math.round(e.time),e.text]),
            atlas:w.log.slice(-4).map(e=>[Math.round(e.time),e.text]),
            nearby:w.nodes.filter(n=>['garden','house'].includes(n.id)).map(n=>[n.id,n.owner]),
            daughters:w.nodes.filter(n=>n.owner==='us'&&n.id!=='home'&&n.sim).map(n=>[n.id,nest(n.sim)])}
        }""")
    start = sample()
    rows = [start]
    capture('restored')
    press('Space')
    limit = args.until * 60
    assert start['at']<limit, 'Checkpoint already past the requested end'
    # Sample events frequently enough to catch a disappearing source at 4×.
    log = args.after_summer/f'{branch}.jsonl'
    with log.open('w') as output:
        print(json.dumps(start),file=output,flush=True)
        for second in range(15*(int(start['at'])//15+1),limit+1,15):
            page.wait_for_function('t=>debugGame().time>=t || debugGame().over',arg=second,
                                   timeout=120000)
            row = sample()
            print(json.dumps(row),file=output,flush=True)
            rows.append(row)
            if second%60==0 or row['over']:
                print(branch,round(row['at'],1),row['workers'],'workers',row['sugar'],'sugar',
                      row['delivered'],'delivered',row['goal'].replace('\n',' '),flush=True)
            if second in (1815,1920,limit) or row['over']:
                capture(str(second))
            if row['over']:
                break
    if not row['over']:
        press('Space')
        checkpoint(page,args.after_summer/f'{branch}-end.json')
    return {'branch':branch,'at':row['at'],'deliveries':row['delivered']-start['delivered'],
            'minSugar':min(r['sugar'] for r in rows),'sugar':row['sugar'],'workers':row['workers'],
            'lost':row['lost']-start['lost'],'summer':row['summer'],'daughters':row['daughters'],
            'over':row['over']}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--speed',type=int,choices=(1,2,4),default=4)
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--after-summer',type=Path,help='Save minute checkpoints and compare late strategies')
    parser.add_argument('--resume',type=Path,help='Start comparison at a previous browser checkpoint')
    parser.add_argument('--branches',choices=['auto','fan','garden','house'],nargs='+',default=['auto','fan'])
    parser.add_argument('--until',type=int,default=36,help='End the comparison at this colony minute')
    parser.add_argument('--build',type=Path,default=BUILD)
    args = parser.parse_args()
    if args.resume and not args.after_summer:
        parser.error('--resume requires --after-summer')
    if args.after_summer:
        args.after_summer.mkdir(parents=True,exist_ok=True)
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    print('SHA256',hashlib.sha256(args.build.read_bytes()).hexdigest(),flush=True)
    with game_origin(args.build.resolve().parent) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'),headless=True)
        errors = []
        url = f'{origin}/{args.build.name}'
        def fresh(raw=None):
            state = {'cookies':[],'origins':[{'origin':origin,'localStorage':[
                {'name':'ants-of-earth.1','value':raw}]}]} if raw else None
            current = browser.new_page(viewport={'width':1440,'height':900},storage_state=state)
            current.set_default_timeout(90000)
            current.on('pageerror',lambda error: errors.append(str(error)))
            return current
        page = None
        try:
            if not args.resume:
                page = fresh()
                play(page,url,args.speed,args.screenshots,args.after_summer)
                page.close()
            if args.after_summer:
                raw = (args.resume or args.after_summer/'1800.json').read_text()
                results = []
                for branch in args.branches:
                    page = fresh(raw)
                    page.goto(url)
                    assert page.evaluate('debugGame().time') == json.loads(raw)['s']['time']
                    results.append(continuation(page,branch,args))
                    page.close()
                print('Comparison',json.dumps(results,indent=2))
            assert not errors, errors[:3]
        except Exception:
            if args.screenshots and page and not page.is_closed():
                page.screenshot(path=args.screenshots/'failure.png')
            print('Browser errors:',errors[:3])
            raise
        finally:
            browser.close()


if __name__ == '__main__':
    main()
