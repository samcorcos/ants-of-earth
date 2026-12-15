"""Run npm run build, then python tests/encounter.py [--screenshots /tmp/ants].

Exercise a voluntary retreat and a forced one on two attempts at the same
crossing. Only pointer input affects the game. Read state for assertions and
to locate world-space targets on the canvas.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


BUILD = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'


def play(page, url, screenshots):
    page.goto(url)
    page.wait_for_function("window.debugGame?.()?.time>0")

    def click(action):
        page.locator(f'[data-act="{action}"]').first.click(timeout=30000)

    def target(point):
        pos = page.evaluate("p=>worldToScreen(p)", point)
        x, y = pos['x'], pos['y']
        assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.id", [x, y]) == 'game'
        page.mouse.click(x, y)

    def wait(condition):
        page.wait_for_function(f"""()=>{{
            const s=debugGame(), a=s.ants.find(b=>b.id===s.player)
            return {condition}
        }}""", timeout=45000)

    def snap(name):
        state = page.evaluate('debugGame()')
        worker = next(a for a in state['ants'] if a['id'] == state['player'])
        print(f"{state['time']:.2f}s · {name} · {worker['task']} · "
              f"health {worker['health']:.2f}", flush=True)
        if screenshots:
            page.screenshot(path=screenshots / f'{name}.png')

    def restart(action):
        click('menu')
        if action!='retry':click('showAll')
        click('restart')
        click(action)
        wait("s.mode==='crossing' && s.time>0")
        click('pause')
        expect(page.locator('#pauseLabel')).to_be_visible()
        for _ in range(4 if action=='retry' else 2):
            click('minus')
        # Allow the camera to finish the zoom while the game clock is stopped.
        x = 2200 if action=='retry' else 1740
        page.wait_for_function(f'worldToScreen({{x:{x},y:1000}}).x < 1400')

    def speed_up():
        click('speed')
        click('speed')
        expect(page.locator('#speed')).to_have_text('4×')

    # Stop short of the contested fruit. Let a loaded carrier lead us home.
    restart('season:crossing')
    seed = page.evaluate('debugGame().seed')
    target({'x': 1740, 'y': 1000})
    wait("a.task==='move'")
    click('pause')
    wait("s.contact && s.time>=8.4 && s.ants.some(b=>b.rival&&b.visible&&b.load)")
    click('pause')
    expect(page.locator('#birth')).to_contain_text('FIRST CONTACT')
    click('locate')
    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))')
    rival = page.evaluate('debugGame().ants.find(b=>b.rival&&b.visible&&b.load)')
    assert not page.evaluate('debugGame().rival.seen')
    snap('01-first-contact')
    target(rival)
    wait(f"a.task==='shadow' && a.shadowId==={rival['id']}")
    snap('02-shadow')
    click('pause')
    wait("s.rival.seen && a.task==='shadow'")
    click('orders')
    snap('03-retreat-order')
    click('retreat')
    wait("a.task==='flee' && !a.load")
    snap('04-withdraw')
    speed_up()
    wait("a.task==='idle' && Math.hypot(a.x-s.home.x,a.y-s.home.y)<5")
    assert page.evaluate('debugGame().ants[0].health===1')
    snap('05-home')

    # Replay the opening, this time crossing the exposed return trail.
    restart('retry')
    assert page.evaluate('debugGame().seed') == seed
    target({'x': 2200, 'y': 946})
    wait("a.task==='move'")
    speed_up()
    click('pause')
    wait("s.contact && a.health<1 && a.task==='flee'")
    snap('06-repelled')
    wait("a.task==='idle' && Math.hypot(a.x-s.home.x,a.y-s.home.y)<5 && a.health===1")
    assert page.evaluate('debugGame().stats.lost===0')
    snap('07-recovered')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    if not BUILD.exists():
        parser.error('Build missing. Run npm run build first.')
    handler = partial(SimpleHTTPRequestHandler, directory=BUILD.parent)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'), headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            play(page, f'http://127.0.0.1:{server.server_port}/{BUILD.name}', args.screenshots)
            assert not errors, errors
        except Exception:
            if args.screenshots:
                page.screenshot(path=args.screenshots / 'failure.png')
            print(page.evaluate('debugGame().ants[0]'))
            raise
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
