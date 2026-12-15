"""Run npm run build, then python tests/played-founding.py [--screenshots /tmp/expansion].

Launch in fresh browser storage with a seed-42 colony grown by mature.js.
All subsequent changes go through real game controls.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
import subprocess
from threading import Thread

from playwright.sync_api import expect, sync_playwright


HERE = Path(__file__).resolve().parent
BUILD = HERE.parent / 'dist' / 'Ants-of-Earth.html'


def play(page, url, screenshots):
    def click(action):
        area = ".places " if action.startswith("site:") else ""
        page.locator(f'{area}[data-act="{action}"]:visible').click(timeout=20000)

    def wait(condition):
        page.wait_for_function(f"""() => {{
            const w = window.debugWorld?.()
            if (!w) return false
            const home = w.nodes.find(n => n.id === 'home')
            const garden = w.nodes.find(n => n.id === 'garden')
            const house = w.nodes.find(n => n.id === 'house')
            const s = debugGame(), a = s.ants.find(b => b.id === s.player)
            return {condition}
        }}""", timeout=90000)

    def capture(name):
        stats = page.evaluate('''() => {
            const w = debugWorld(), s = debugGame()
            return [w.active, Math.round(w.time), s.sugar, s.stats.delivered]
        }''')
        print(name, *stats, flush=True)
        if screenshots:
            page.screenshot(path=screenshots / f'{name}.png')

    page.goto(url)
    wait("s.history.won && w.active === 'home' && s.sugar >= 15")
    page.keyboard.press('b')
    click('site:garden')
    page.locator('[data-act="guideFound:0"]').scroll_into_view_if_needed()
    capture('choice')
    click('guideFound:0')
    wait('w.journey && w.time>w.journey.start+1')
    capture('departure')
    click('flyOver:3')
    wait('w.journey.scout===3')
    page.keyboard.press('x')
    page.keyboard.press('x')
    wait('garden.sim?.incubation && !garden.sim.ants.some(a=>!a.rival)')
    page.keyboard.press('x')
    capture('arrival')
    wait('garden.sim?.incubation && w.tick-garden.sim.incubation.at>255')
    capture('nursery')
    wait("w.active==='garden' && !a.auto && s.foods[3].seen")
    page.keyboard.press('Space')
    capture('first')
    # Open the automatic emergence save in a second tab, to try the other
    # first trip without inventing a worker or editing her stores.
    emergence = page.context.storage_state()
    click('go:3')
    page.keyboard.press('x')
    page.keyboard.press('x')
    page.keyboard.press('Space')
    wait("s.firstClutch.sugar && s.foods[3].taught")
    page.keyboard.press('Space')
    capture('honeydew')
    page = page.context.browser.new_page(viewport=page.viewport_size, storage_state=emergence)
    page.goto(url)
    wait("w.active==='garden' && s.firstClutch")
    expect(page.locator('#pauseLabel')).to_be_visible()
    pos = page.evaluate('worldToScreen(debugGame().foods[0])')
    page.mouse.click(pos['x'], pos['y'])
    page.keyboard.press('x')
    page.keyboard.press('x')
    page.keyboard.press('Space')
    wait("s.firstClutch.sugar && s.foods[0].taught && !s.foods[3].taught")
    capture('peach')
    click('go:1')
    wait('s.firstClutch.protein')
    page.locator('#birth [data-act=feed]').click(timeout=10000)
    wait('s.stats.fed===1')
    page.locator('#birth [data-act=dig]').click(timeout=10000)
    wait('s.rooms===1')
    wait('s.firstClutch.batch===3')
    capture('second-batch')
    print('PASS guided flight, brood-only chamber, control and delivery')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    fixture = subprocess.check_output(['node', HERE / 'mature.js'], text=True)
    assert json.loads(fixture)['s']['history']['won']
    handler = partial(SimpleHTTPRequestHandler, directory=BUILD.parent)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
        state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
            {'name': 'ants-of-earth.1', 'value': fixture}]}]}
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, storage_state=state)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            play(page, f'{origin}/{BUILD.name}', args.screenshots)
            assert not errors, errors
        except Exception:
            if args.screenshots:
                page.screenshot(path=args.screenshots / 'failure.png')
            print('Browser errors', errors)
            print(page.locator('body').inner_text()[:1500])
            raise
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
