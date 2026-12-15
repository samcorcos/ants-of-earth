"""Play 30 colony minutes through the bundled client using keyboard and mouse.

npm run build
python tests/playthrough.py --speed 4 --screenshots /tmp/season
Use --speed 1 for a real-time run. The heat challenge outcome depends on timing.
"""
from earned_tools import show_all
import argparse
import hashlib
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

BUILD = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'


def play(page, url, speed, screenshots):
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
            }}""", timeout=1000*(15+2*seconds/speed))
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
        page.locator(f'[data-act="{action}"]').first.click(timeout=5000)

    def role(worker, job):
        click('workers')
        click(f'inspect:{worker}')
        snap(job+'-assignment')
        click(f'role:{worker}:{job}')
        assert any(b['id'] == worker and b['role'] == job for b in state()['ants'])

    def focus(source):
        press('o')
        click(f'focus:{source}')
        assert state()['focus'] == source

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
        page.mouse.click(target['x'],target['y'])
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
        page.wait_for_timeout(250)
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
    press('j')
    s = state()
    snap('journal')
    print('Firsts:',s['history']['firsts'], flush=True)
    assert s['history']['peak'] >= 2 and s['stats']['fed'] > 0
    assert s['stats']['delivered'] > 2 and s['rooms'] >= 2
    if s['history']['won']:
        expect(page.locator('#panel')).to_contain_text('Summer survivors')
    print('PASS: 30 colony minutes. Heat challenge won:',s['history']['won'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--speed',type=int,choices=(1,2,4),default=4)
    parser.add_argument('--screenshots',type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    print('SHA256',hashlib.sha256(BUILD.read_bytes()).hexdigest(),flush=True)
    handler = partial(SimpleHTTPRequestHandler,directory=BUILD.parent)
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'),headless=True)
        page = browser.new_page(viewport={'width':1440,'height':900})
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        try:
            play(page,f'http://127.0.0.1:{server.server_port}/{BUILD.name}',args.speed,args.screenshots)
            assert not errors, errors[:3]
        except Exception:
            if args.screenshots:
                page.screenshot(path=args.screenshots/'failure.png')
            print('Browser errors:',errors[:3])
            raise
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
