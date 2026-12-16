"""Issue the first chamber order on an uncollected far scent, before and after reload."""
from argparse import ArgumentParser
from gzip import decompress
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
raw = decompress((root/'tests/fixtures/saves/dig-v10.json.gz').read_bytes()).decode()


def play(browser, origin, leave):
    storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    p = browser.new_page(viewport={'width': 1366, 'height': 768}, storage_state=storage)
    p.set_default_timeout(120000)
    p.set_default_navigation_timeout(180000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    goal, press = p.locator('#goal'), p.keyboard.press

    def shot(label):
        print(label, p.evaluate('debugGame().time'), goal.inner_text().replace('\n', ' | '), flush=True)
        if args.screenshots:
            args.screenshots.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=args.screenshots / (label+'.png'))

    def wait(cond):
        p.wait_for_function("() => {const s=debugGame(),a=s.ants[0]; return " + cond + "}", timeout=420000)

    try:
        p.goto(origin+'/Ants-of-Earth.html', wait_until='commit')
        expect(p.locator('#pauseLabel')).to_be_visible(timeout=120000)
        expect(p.get_by_role('button', name='Resume (Space)', exact=True)).to_be_visible()
        expect(p.locator('#speed')).to_have_text('1×')
        expect(goal).to_contain_text('far sweet')
        if leave:
            press('Tab')
            press('k')
        else:
            dock=p.locator('#dock [data-act="dig"]')
            expect(dock).to_contain_text('Dig after trip')
            dock.click()
        expect(goal).to_have_attribute('data-act', 'returnDig:17')
        expect(goal).not_to_contain_text('Plum')
        if leave:
            shot('return-choice')
            goal.click()
            expect(goal).to_contain_text('Returning to dig')
            assert p.evaluate("!debugGame().ants[0].haul")
            shot('walking-empty')
        else:
            press('k')
            expect(goal).to_contain_text('far sweet')
            press('k')
            expect(goal).to_have_attribute('data-act', 'returnDig:17')
            p.reload(wait_until='commit')
            expect(p.locator('#pauseLabel')).to_be_visible(timeout=120000)
            expect(goal).to_have_attribute('data-act', 'returnDig:17')
            shot('restored')
        press('Space')
        expect(p.get_by_role('button', name='Pause (Space)', exact=True)).to_be_visible(timeout=30000)
        if not leave:
            wait("a.load==='sugar'")
            expect(goal).to_contain_text('Chamber queued')
            press('Space')
            expect(p.locator('#pauseLabel')).to_be_visible()
            press('n')
            expect(p.locator('#toast')).to_contain_text('Bring protein')
            assert p.evaluate('debugGame().ants[0].haul.digOnce')
            shot('loaded')
            press('Space')
        wait("a.task==='dig'")
        expect(goal).to_contain_text('Making room')
        shot('empty-dig' if leave else 'paid-dig')
        wait('s.rooms===1')
        if not leave:
            wait("a.haul?.loads===2")
        press('Space')
        result=p.evaluate("""() => {const s=debugGame(),a=s.ants[0]
          return [s.stats.delivered,a.career.dug,s.rooms,a.haul?.source??null]}""")
        print('Returned immediately' if leave else 'Completed the run', result, flush=True)
        assert result==([0,1,1,None] if leave else [2,1,1,17])
        shot('manual' if leave else 'repeat')
        assert not errors, errors
    finally:
        p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    try:
        for leave in (True,False):
            play(browser,origin,leave)
    finally:
        browser.close()
