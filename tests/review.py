"""python tests/review.py [--migration] [--screenshots /tmp/review]

Fork the earned save at the first Red settlement. Measure what an immediate
contest actually costs versus standing down. With --migration, first excavate
a chamber at Pantry Lane in all branches, then compare sending workers there
alone and in combination with a raid.
All actions use game controls. This is a comparative playtest, not a balance
assertion. Sample times can differ by a frame or two.
"""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://127.0.0.1'
KEY = 'ants-of-earth.1'


def review(browser, build, folder, migration):
    errors = []
    earned = check_output(['node', ROOT / 'tests/mature.js'], text=True)
    start = json.loads(earned)['s']['tick']

    def load(save):
        storage = {'cookies': [], 'origins': [{'origin': ORIGIN, 'localStorage': [
            {'name': KEY, 'value': save}]}]}
        p = browser.new_page(viewport={'width': 1280, 'height': 800}, storage_state=storage)
        p.on('pageerror', lambda error: errors.append(str(error)))
        p.route(ORIGIN + '/yard', lambda route: route.fulfill(body=build, content_type='text/html'))
        p.goto(ORIGIN + '/yard')
        expect(p.locator('#pauseLabel')).to_be_visible()
        p.keyboard.press('x')
        p.keyboard.press('x')
        expect(p.locator('#speed')).to_have_text('4×')
        return p

    def click(action):
        area = '.places ' if action.startswith('site:') else ''
        page.locator(f'{area}[data-act="{action}"]:visible').click(timeout=8000)

    def run_until(condition, limit):
        stop = page.evaluate('debugWorld().tick') + limit * 30
        page.keyboard.press('Space')
        page.wait_for_function(f'''stop => {{
            const w = debugWorld(), s = debugGame()
            return w.tick >= stop || ({condition})
        }}''', arg=stop, timeout=30000 + limit*800)
        page.keyboard.press('Space')
        expect(page.locator('#pauseLabel')).to_be_visible()
        assert page.evaluate(f'() => {{const w = debugWorld(), s = debugGame(); return {condition}}}'), condition

    def until_offset(seconds):
        target = at_choice + round(seconds * 30)
        run_until(f'w.tick >= {target}', seconds + 5)

    def visit(site_id):
        page.keyboard.press('b')
        click('site:'+site_id)
        click('visit:'+site_id)
        expect(page.locator('#pauseLabel')).to_be_visible()

    def snapshot(label):
        w = page.evaluate('debugWorld()')
        print(label, round((w['tick']-start)/30, 1), end=' ')
        for n in w['nodes'][:4]:
            s = n.get('sim')
            if s:
                ants = [a for a in s['ants'] if not a['rival']]
                print(n['id'], f"{len(ants)}w {s['sugar']}s {s['stats']['delivered']}d", end=' | ')
            else:
                print(n['id'], n['owner'], n['defense'], end=' | ')
        print([(t['kind'],t['to']) for t in w['trips']], flush=True)
        if folder:
            page.screenshot(path=folder / (label+'.png'))
        return w

    page = load(earned)
    page.keyboard.press('b')
    click('site:house')
    click('found:0')
    page.keyboard.press('Escape')
    if migration:
        run_until("w.nodes.some(n=>n.id==='house' && n.owner==='us')", 60)
        visit('house')
        page.keyboard.press('h')
        run_until('s.ants.find(a=>a.id===s.player).inside', 45)
        click('dig')
        run_until('s.rooms>=1', 90)
        visit('home')
    run_until("w.nodes.some(n=>n.id==='garden' && n.owner==='red')", 600)
    page.keyboard.press('Escape')
    click('save')
    fork = page.evaluate('key=>localStorage.getItem(key)', KEY)
    at_choice = json.loads(fork)['realm']['tick']
    assert at_choice == page.evaluate('debugWorld().tick')
    page.close()
    plans = ['contest','wait']
    if migration:
        plans.extend(['migrate', 'both'])

    # Contest runs first, so every branch can be observed on the same clock
    # even if the journey duration changes. No fixed settlement tick needed.
    def at_home(world):
        oak = next(n['sim'] for n in world['nodes'] if n['id'] == 'home')
        return {a['id'] for a in oak['ants'] if not a['rival']}

    for plan in plans:
        page = load(fork)
        page.keyboard.press('b')
        click('site:garden')
        original = snapshot(plan+'-before')
        assert original['tick'] == at_choice
        raid = plan in ('contest', 'both')
        if plan in ('migrate', 'both'):
            click('site:house')
            click('move3:house')
            moved = snapshot(plan+'-migrating')
            assert any(t['kind']=='move' for t in moved['trips'])
            original = moved
            click('site:garden')
        if raid:
            click('raid:garden')
            launch = snapshot(plan+'-paid')
            trip = next(t for t in launch['trips'] if t['kind']=='raid')
            leg = trip['duration']
            away = {a['id'] for a in trip['party']}
            assert away and at_home(launch) == at_home(original) - away
            print('Party', [a['number'] for a in trip['party']], flush=True)
        page.keyboard.press('Escape')
        until_offset(leg/2)
        travelling = snapshot(plan+'-midway')
        if raid:
            assert away.isdisjoint(at_home(travelling))
        until_offset(leg + 4)
        page.keyboard.press('b')
        click('site:garden')
        outcome = snapshot(plan+'-outcome')
        if raid:
            assert away.isdisjoint(at_home(outcome))
            assert any(t['kind']=='return' for t in outcome['trips'])
        # A reduced home crew may have to wait until the field party returns.
        founder = page.locator('[data-act="found:1"]:visible:enabled')
        sent = raid and founder.count()
        if sent:
            click('found:1')
        page.keyboard.press('Escape')
        until_offset(2 * leg + 4)
        returned = snapshot(plan+'-return')
        if raid:
            assert away <= at_home(returned)
            if not sent:
                page.keyboard.press('b')
                click('site:garden')
                if founder.count():
                    click('found:1')
                page.keyboard.press('Escape')
        until_offset(max(2 * leg + 60, 210))
        page.keyboard.press('b')
        click('site:creek')
        result = snapshot(plan+'-late')
        print([r['text'] for r in result['log']], flush=True)
        page.close()
    assert not errors, errors


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--screenshots', type=Path)
    cli.add_argument('--migration', action='store_true')
    args = cli.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    html = (ROOT/'dist/Ants-of-Earth.html').read_bytes()
    print(sha256(html).hexdigest(), flush=True)
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(executable_path=which('chromium'))
        review(chrome, html, args.screenshots, args.migration)
        chrome.close()
