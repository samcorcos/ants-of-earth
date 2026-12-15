"""python tests/review-alerts.py [--earned] [--speed 1] [--screenshots /tmp/alerts]

Give Red two sightings while an earned migrant arrives and the creek floods.
Compare the cost of ignoring Red, posting a guard and leading a field party.
Use --earned for an independent regional attack without seeded sightings.
"""
import argparse
import json
from hashlib import sha256
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost'


def add_sightings(save):
    # Control only Red's observations. The simulation has to find and pay
    # three actual idle workers, dispatch them and resolve the engagement.
    data = json.loads(save)
    pantry = next(n['sim'] for n in data['realm']['nodes'] if n['id'] == 'house')
    jam = pantry['foods'][0]
    pantry['rival']['intel']['crossings'] = [
        dict(key=f'fixture-{age}', at=pantry['time'] - age, x=jam['x'], y=jam['y'])
        for age in (35, 10)]
    return json.dumps(data)


def branch(browser, build, fixture, plan, speed, folder, earned):
    storage = {'cookies': [], 'origins': [{'origin': ORIGIN, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': fixture}]}]}
    p = browser.new_page(viewport={'width': 1280, 'height': 800}, storage_state=storage)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(ORIGIN + '/', lambda r: r.fulfill(body=build, content_type='text/html'))
    p.goto(ORIGIN + '/')
    press = p.keyboard.press
    pause = p.locator('#pauseLabel')
    lead = p.locator('#distress [data-act="intercept:house"]')
    post = p.locator('#distress [data-act="post:house"]')

    def snap(label):
        if folder:
            p.screenshot(path=folder / f'{plan}-{label}.png')

    def until(condition):
        expect(pause).to_be_visible()
        if speed == 4 and p.locator('#speed').inner_text() == '1×':
            press('x')
            press('x')
        expect(p.locator('#speed')).to_have_text(f'{speed}×')
        press('Space')
        p.wait_for_function(f'''() => {{
            const w = debugWorld(), h = w.nodes.find(n=>n.id==="house").sim
            const c = w.nodes.find(n=>n.id==="creek").sim
            return {condition}
        }}''', timeout=75000)
        press('Space')
        expect(pause).to_be_visible()

    def sugar():
        return p.evaluate('debugWorld().nodes.find(n=>n.id==="house").sim.sugar')

    if earned:
        until('h.incursion && h.incursion.ends-h.time<=15')
    else:
        until('h.incursion && c.incoming && c.ecology.phase==="Flood"')
    assert p.evaluate('debugWorld().trips.some(t=>t.kind==="theft" && t.to==="house" && t.redTeam?.length===3)')
    expect(lead).to_be_visible()
    snap('raid')
    if not earned:
        expect(p.locator('#distress .d-move')).to_be_visible()
        origin = p.evaluate('debugWorld().trips.find(t=>t.kind==="move").party[0].origin')
        until('h.incursion && !c.incoming && c.time>=115')
        assert p.evaluate('origin=>debugGame().ants.some(a=>a.origin===origin)', origin)
        for kind in ('raid', 'settled', 'flood'):
            expect(p.locator('#distress .d-' + kind)).to_be_visible()
        expect(lead).to_be_visible()
        snap('migrant')
    if plan == 'guard':
        press('Escape')
        p.locator('#panel [data-act="save"]').click()
        p.reload()
        expect(pause).to_be_visible()
        expect(lead).to_be_visible()
        before = sugar()
        post.click()
        assert p.evaluate('debugWorld().active') == ('home' if earned else 'creek')
        assert sugar() == before - 4
        snap('post')
    if plan == 'party':
        press('b')
        snap('atlas')
        p.locator('#panel [data-act="intercept:house"]').click()
        assert p.evaluate('debugWorld().active') == 'house'
        p.locator('[data-act="group:size-4"]').click()
        p.locator('[data-act="group:gate"]').click()
        assert p.evaluate('debugGame().group.mode') == 'gate'
        snap('gate')
    until('!h.incursion')
    snap('resolved')
    outcome = p.evaluate('debugWorld().log.at(-1).text')
    remaining = sugar()
    print(plan, outcome, remaining, 'sugar', flush=True)
    assert not errors, errors
    p.close()
    return outcome, remaining


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--speed', type=int, choices=(1, 4), default=4)
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--earned', action='store_true')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    build = (ROOT / 'dist/Ants-of-Earth.html').read_bytes()
    print('Build', sha256(build).hexdigest(), flush=True)
    with TemporaryDirectory() as temp:
        file = Path(temp) / 'raid.json'
        mode = '--raid' if args.earned else '--incident'
        run(['node', ROOT / 'tests/review-creek.js', mode, file], check=True)
        fixture = file.read_text() if args.earned else add_sightings(file.read_text())
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            idle, guard, party = [branch(browser, build, fixture, plan, args.speed, args.screenshots, args.earned)
                                  for plan in ('ignore', 'guard', 'party')]
        finally:
            browser.close()
    assert 'took 8' in idle[0]
    assert 'took' not in guard[0] and 'scattered' in party[0]
    assert idle[1] < guard[1] < party[1]


if __name__ == '__main__':
    main()
