"""Run npm run build, then python tests/campaign.py [--screenshots /tmp/expansion].

Launch in fresh browser storage with a seed-42 colony grown by mature.js.
All subsequent changes go through real game controls.
"""
import argparse
from browser_server import game_origin
import json
from pathlib import Path
from shutil import which
from frontier import summer_save

from playwright.sync_api import expect, sync_playwright


HERE = Path(__file__).resolve().parent
BUILD = HERE.parent / 'dist' / 'Ants-of-Earth.html'


def play(page, url, screenshots):
    def click(action):
        area = ".places " if action.startswith("site:") else ""
        page.locator(f'{area}[data-act="{action}"]:visible').click()

    def wait(condition, timeout=60_000, *, by=None):
        page.wait_for_function(f"""() => {{
            const w = window.debugWorld?.()
            if (!w) return false
            const home = w.nodes.find(n => n.id === 'home')
            const garden = w.nodes.find(n => n.id === 'garden')
            const house = w.nodes.find(n => n.id === 'house')
            const s = debugGame(), a = s.ants.find(b => b.id === s.player)
            if (w.time > {by if by is not None else 'Infinity'}) {{
                throw new Error('Missed campaign window ' + JSON.stringify(
                    [w.time, w.deliveries, house.owner, garden.sim?.ecology.phase]))
            }}
            return {condition}
        }}""", timeout=timeout)

    def capture(name):
        stats = page.evaluate('''() => {
            const w = debugWorld(), s = debugGame()
            return [w.active, Math.round(w.time), s.sugar, s.stats.delivered]
        }''')
        print(name, *stats, flush=True)
        if screenshots:
            page.screenshot(path=screenshots / f'{name}.png')

    def pause():
        page.keyboard.press('Space')
        expect(page.locator('#pauseLabel')).to_be_visible()

    def run():
        page.keyboard.press('Space')
        expect(page.locator('#pauseLabel')).to_be_hidden()

    def persist():
        # Pause first. Reload must preserve clocks and positions as well as ownership.
        expect(page.locator('#pauseLabel')).to_be_visible()
        world_json = 'JSON.stringify(debugWorld())'
        saved = json.loads(page.evaluate(world_json))
        page.keyboard.press('Escape')
        click('save')
        page.reload()
        expect(page.locator('#pauseLabel')).to_be_visible()
        assert json.loads(page.evaluate(world_json)) == saved, 'World changed on reload'

    page.set_default_timeout(90_000)
    page.goto(url)
    expect(page.locator('#pauseLabel')).to_be_visible()
    wait("s.history.won && w.active === 'home' && s.sugar >= 15")
    start = page.evaluate('debugGame()')
    page.keyboard.press('x')
    page.keyboard.press('x')
    expect(page.locator('#speed')).to_have_text('4×')
    page.keyboard.press('b')
    click('site:garden')
    capture('01-choice')
    click('found:0')
    wait("w.trips.some(t => t.from === 'home' && t.to === 'garden')")
    assert page.evaluate('debugGame().sugar') == start['sugar'] - 10
    assert page.evaluate('debugGame().protein') == start['protein'] - 2
    capture('02-departure')
    page.keyboard.press('Escape')
    run()
    wait("w.trips.some(t => t.to === 'garden' && t.progress > 0)")
    wait("garden.owner === 'us' && garden.sim")
    pause()
    page.keyboard.press('b')
    click('site:garden')
    capture('03-foothold')
    click('visit:garden')
    wait("w.active === 'garden'")
    capture('04-garden')
    home_tick = page.evaluate("debugWorld().nodes.find(n=>n.id==='home').sim.tick")
    garden_tick = page.evaluate("debugGame().tick")
    # Let the new worker choose her first trip. The home clock must advance too.
    run()
    # The first receipt can follow a prospecting trip (52.8 game seconds
    # in the seed-42 summer). A missed delivery fails in game time even
    # when the host renders fewer than five frames per second.
    deadline = page.evaluate('debugWorld().time') + 80
    wait(f"s.tick > {garden_tick + 90} && home.sim.tick > {home_tick} && s.sugar >= 7",
         timeout=240_000, by=deadline)
    pause()
    garden_sugar = page.evaluate("debugGame().sugar")
    page.keyboard.press('b')
    click('site:home')
    click('supply:home')
    wait("w.trips.some(t => t.from === 'garden' && t.kind === 'supply' && t.to === 'home')")
    convoy = page.evaluate("debugWorld().trips.find(t => t.kind === 'supply')")
    assert convoy['route'] == ['garden', 'home'] and convoy['duration'] == 25
    assert page.evaluate("debugGame().sugar") == garden_sugar - 6
    capture('05-convoy')
    click('visit:home')
    wait("w.active === 'home'")
    persist()
    page.keyboard.press('x')
    page.keyboard.press('x')
    expect(page.locator('#speed')).to_have_text('4×')
    run()
    # Seed 42 can miss the first storm. The next rain reaches Rose at
    # world time 2079. Bound the decision in game time even on a busy host.
    wait("w.deliveries === 1 && house.owner === 'red' && garden.sim.ecology.phase === 'Rain'",
         timeout=320_000, by=2130)
    pause()
    page.keyboard.press('b')
    # Contest Pantry Lane while heading back to rescue the garden.
    click('site:house')
    reserves = page.evaluate("debugGame().sugar")
    click('raid:house')
    wait("w.trips.some(t => t.kind === 'raid' && t.from === 'home' && t.to === 'house')")
    assert page.evaluate("debugGame().sugar") == reserves - 5
    capture('06-contest')
    click('site:garden')
    click('visit:garden')
    wait("w.active === 'garden' && s.foods[0].amount === 0")
    assert page.evaluate('debugWorld().routes') == ['garden:home']
    capture('07-rain')

    # Take over a worker when rain wipes out the peach. Return to the nest
    # and go after whichever other discovered patch still has food.
    page.keyboard.press('h')
    run()
    wait("a.inside && !a.load && a.task === 'idle' && !a.auto")
    pause()
    # A sister may bring home a load while we are out. A colony count alone
    # could accept her delivery or miss ours if both arrive on the same tick.
    worker, before, base = page.evaluate("""() => {
        const s = debugGame(), a = s.ants.find(b => b.id === s.player)
        return [a.id, a.career.delivered, s.stats.delivered]
    }""")
    page.keyboard.press('o')
    page.locator('[data-act^="go:"]:visible').first.click()
    run()
    wait("!a.auto && a.load && !a.inside")
    wait(f"a.id === {worker} && a.career.delivered === {before+1} && s.stats.delivered > {base} && a.inside")
    wait("house.owner === 'wild' && !w.trips.some(t => t.kind === 'raid')")
    pause()
    capture('08-recovery')
    persist()
    wait("w.active === 'garden' && w.deliveries === 1 && home.owner === 'us' && garden.owner === 'us'")
    print('PASS expansion, unattended nests, convoy, raid, rain response and save restoration')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    fixture = summer_save()
    assert json.loads(fixture)['s']['history']['won']
    with game_origin(BUILD.parent) as origin, sync_playwright() as pw:
        state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
            {'name': 'ants-of-earth.1', 'value': fixture}]}]}
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, storage_state=state)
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


if __name__ == '__main__':
    main()
