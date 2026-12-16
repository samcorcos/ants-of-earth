"""Replay earned Leafcutter saves. See research/cultivar.md for the checkpoints."""
import re
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import Error, expect, sync_playwright

from browser_server import game_origin


def play(browser, origin, args, line):
    file = args.file
    if file.is_dir():
        checkpoints = {'helper': 'helper-42', 'early': 'early-42',
                       'dry-report': 'desert-dry-return-report', 'wet-report': 'desert-wet-keep-report'}
        file = file / (checkpoints.get(line, 'creek-42') + '.json')
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': file.read_text()}]}]}
    page = browser.new_page(viewport={'width': 1280, 'height': 844}, storage_state=state)
    page.set_default_timeout(90000)
    panel, press = page.locator('#panel'), page.keyboard.press
    errors = []
    failed = False
    page.on('pageerror', lambda error: errors.append(str(error)))
    dry = not line.startswith('wet')
    variety = 'dry' if dry else 'wet'
    crop = variety.capitalize()
    economy = 'debugGame().lineage.economy'
    child = "debugWorld().nodes.find(n=>n.id==='desert')"

    def act(action):
        panel.locator(f'[data-act="{action}"]:visible').first.click()

    def atlas():
        press('b')
        panel.locator('.places [data-act="site:desert"]').first.click()

    def lineage():
        press('b')
        panel.locator('.mapTabs [data-act="lineages"]').click()

    def role(worker, duty):
        page.locator('#stores [data-act="workers"]').click()
        panel.locator('.labor .list', has_text=f'Worker {worker:02}').locator('[data-act^="inspect:"]').click()
        panel.locator(f'[data-act^="role:"][data-act$=":{duty}"]').click()
        if panel.is_visible():
            press('Escape')
        assert page.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===' + str(worker) + ').role') == duty

    def snap(name, target):
        print(line, name, flush=True)
        target.scroll_into_view_if_needed()
        assert panel.evaluate('p => p.scrollWidth <= p.clientWidth + 1')
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{line}-{name}.png', timeout=180000)

    def until(check):
        speed = page.locator('#speed')
        rates = ('1×', '2×', '4×', '8×')
        for _ in range(3 - rates.index(speed.inner_text())):
            press('x')
        expect(speed).to_have_text('8×')
        press('Space')
        page.wait_for_function(check, timeout=600000)
        press('Space')

    def check_bed():
        result = page.evaluate(economy)
        assert result['culture'] == variety
        assert result['harvest'] == (1 if dry else 0)
        if not dry:
            assert result['progress'] == .75
        status = page.locator('#status')
        expect(status).to_contain_text('Garden needs leaves' if dry else 'Tending moisture')
        if args.screenshots:
            page.screenshot(path=args.screenshots / f'{line}-nurse.png', timeout=180000)
        return result

    def emergency():
        assert page.evaluate('debugWorld().active') == 'house'
        page.locator('#stores [data-act="workers"]').click()
        crew = panel.locator('.labor .list')
        grower = crew.filter(has_text='Tending emergency crop').first
        free = crew.filter(has_text='General').filter(has_not_text='Tending emergency crop').first
        helper = int(re.search(r'Worker (\d+)', grower.inner_text()).group(1))
        nurse = int(re.search(r'Worker (\d+)', free.inner_text()).group(1))
        snap('roster', grower)
        grower.locator('[data-act^="inspect:"]').click()
        expect(panel).to_contain_text('Only assigned Nurses can tend a deep bed')
        press('Escape')
        lineage()
        expect(panel).to_contain_text(f'General #{helper} on emergency garden duty')
        panel.locator('summary', has_text='Mixed garden').first.click()
        act('lineage:bed-line-wet')
        warning = panel.get_by_text('Growth stopped.', exact=False)
        expect(warning).to_contain_text('a Nurse to help the General')
        expect(panel).to_contain_text('0/1 beds staffed')
        snap('stalled', warning)
        press('Escape')
        role(nurse, 'nurse')
        until(economy + '.progress > .07 && debugGame().ants.some(a=>a.number===' +
              str(nurse) + "&&!a.rival&&a.role==='nurse'&&a.inside)")
        lineage()
        expect(panel).to_contain_text('1/1 beds staffed')
        deep = panel.locator('[data-act="lineage:bed-start"]')
        expect(deep).to_be_disabled()
        expect(panel).to_contain_text('The deep bed needs two Nurses inside.')
        snap('ordinary', deep)
        press('Escape')
        role(helper, 'nurse')
        lineage()
        expect(deep).to_be_enabled()
        deep.click()
        expect(panel).to_contain_text('Harvest once from the new garden')
        press('Escape')
        until(economy + '.deep.crops >= 1')
        lineage()
        expect(panel).not_to_contain_text('Harvest once from the new garden')
        snap('deep', panel.locator('h2', has_text='Deep bed'))
        print('PASS emergency grower', helper, 'and Nurse', nurse, flush=True)

    try:
        print(line, 'loading', flush=True)
        page.goto(origin, timeout=90000)
        expect(page.locator('#pauseLabel')).to_be_visible()
        if line.endswith('-report'):
            assert page.evaluate('debugWorld().active') == 'desert'
            check_bed()
            print('PASS', line, flush=True)
            return
        if line == 'helper':
            emergency()
            return
        assert page.evaluate('debugWorld().active') == 'creek'
        leaves = page.evaluate(economy + '.garden')
        prior = page.evaluate(economy + '.harvest')
        start = page.evaluate('debugWorld().time')
        atlas()
        expect(panel).to_contain_text('Mixed fungus')
        if line == 'early':
            expect(panel).to_contain_text('Raise six workers')
            expect(panel).to_contain_text('The site stays open to other queens.')
            expect(panel.locator('[data-act^="found:"]')).to_have_count(0)
        panel.locator('summary', has_text='Compare garden varieties').click()
        replant = panel.locator(f'[data-act="lineage:bed-line-{variety}"]')
        expect(panel).to_contain_text('Growth needs two Nurses inside here.')
        expect(replant).to_contain_text('2 leaves')
        snap('cuttings', replant)
        replant.click()
        expect(panel).to_contain_text(crop + ' garden')
        expect(panel).to_contain_text('Harvest once from the new garden')
        if dry:
            expect(panel).to_contain_text('Growth stopped.')
        assert page.evaluate(economy + '.garden') == leaves - 2
        act('campaign')
        expect(panel).to_contain_text(crop + ' fungus')
        if line == 'early':
            expect(panel).not_to_contain_text('Regular flight available now.')
            expect(panel).to_contain_text('Raise six workers')
            assert not page.evaluate("debugWorld().trips.some(t=>t.to==='desert')")
            print('PASS planning with four workers', flush=True)
            return
        expect(panel).to_contain_text('Regular flight available now.')
        depart = panel.locator('[data-act="found:3"]')
        expect(depart).to_be_disabled()
        expect(depart).to_contain_text('Harvest once')
        snap('waiting', depart)
        if line == 'urgent':
            act('found:2')
            assert page.evaluate('debugWorld().time') == start
            assert page.evaluate(economy + '.garden') == leaves - 2
            assert page.evaluate("debugWorld().trips.find(t=>t.to==='desert'&&t.kind==='found').lineage.economy.culture") == 'dry'
            print('PASS immediate ordinary flight', flush=True)
            return
        press('Escape')
        if dry:
            role(4, 'nurse')
        until(economy + f'.harvest > {prior}')
        waited = page.evaluate('debugWorld().time') - start
        assert waited >= (60 if dry else 29.9)
        leaves = page.evaluate(economy + '.garden')
        atlas()
        expect(depart).to_be_enabled()
        expect(panel).to_contain_text('12s with one Nurse inside' if dry else '23s with two Nurses inside')
        if not dry:
            expect(panel).to_contain_text('A lone worker cannot finish')
        snap('flight', depart)
        depart.click()
        assert page.evaluate(economy + '.garden') == leaves - 3
        if dry:
            panel.locator('.mapTabs [data-act="lineages"]').click()
            panel.locator('summary', has_text='Dry garden').first.click()
            act('lineage:bed-line-wet')
            assert page.evaluate(economy + '.culture') == 'wet'
        assert page.evaluate("debugWorld().trips.find(t=>t.to==='desert'&&t.kind==='found').lineage.economy.culture") == variety
        press('Escape')
        if dry:
            role(4, 'general')
        until(child + ".owner==='us'")
        atlas()
        act('visit:desert')
        assert page.evaluate(economy + '.progress') == .75
        role(1, 'nurse')
        until('debugGame().time >= 40')
        result = check_bed()
        lineage()
        if not dry:
            warning = panel.get_by_text('Growth stopped.', exact=False).last
            expect(warning).to_contain_text('a second Nurse')
            snap('staffing', warning)
        branch = panel.locator('.ancestry .branch').first
        branch.locator('summary').first.click()
        trace = branch.get_by_text('Queen carried', exact=False)
        expect(trace).to_contain_text(f'Queen carried {crop} fungus. Current garden · {crop}')
        snap('ledger', trace)
        print('PASS', line, 'waited', round(waited, 1), 'harvest', result['harvest'], result['progress'], flush=True)
    except Exception as exc:
        failed = True
        print('FAIL', line, str(exc), errors, flush=True)
        try:
            print(panel.inner_text(timeout=5000)[-1150:], flush=True)
            if args.screenshots:
                page.screenshot(path=args.screenshots / f'{line}-error.png', timeout=30000)
        except Error as diagnostic:
            print('Could not capture failure', diagnostic, flush=True)
        raise
    finally:
        page.close()
        if not failed:
            assert not errors, errors


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path, help='An earned save or output directory of cultivar-run.js')
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--build-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'dist')
    parser.add_argument('--case', choices=['dry', 'wet', 'urgent', 'helper', 'early', 'dry-report', 'wet-report'], action='append')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=90000)
    with game_origin(args.build_dir) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
        for key in args.case or ['dry', 'wet', 'urgent']:
            play(browser, origin, args, key)
        browser.close()
