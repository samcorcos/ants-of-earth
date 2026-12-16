"""N at the work site keeps the chamber, serves from stores and restarts Moth."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
expect.set_options(timeout=45000)


def play(browser, origin):
    p = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(180000)
    goal, press = p.locator('#goal'), p.keyboard.press

    def wait(cond):
        p.wait_for_function("() => {if(!window.debugGame)return false;const s=debugGame(),a=s.ants[0];return " + cond + "}", timeout=420000)

    def note(label):
        print(label,p.evaluate('debugGame().time'),goal.inner_text().replace('\n',' | '),flush=True)
        if args.screenshots:
            args.screenshots.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=args.screenshots/(label+'.png'))

    try:
        p.goto(origin+'/Ants-of-Earth.html', wait_until='commit')
        wait('s.tick>0')
        press('Space')
        expect(p.locator('#pauseLabel')).to_be_visible()
        press('y')
        p.get_by_role('button',name='Repeat Savory scent · northwest').click()
        dock=p.locator('#dock [data-act="dig"]')
        expect(dock).to_contain_text('Dig after trip')
        note('before')
        dock.click()
        expect(dock).to_contain_text('Skip dig')
        press('Space')
        wait("a.task==='dig' && a.progress>.15")
        press('Space')
        expect(p.locator('#pauseLabel')).to_be_visible()
        progress = p.evaluate('debugGame().ants[0].progress')
        assert .15 < progress < 1
        press('n')
        expect(goal).to_contain_text('Meal after digging')
        assert progress==p.evaluate('debugGame().ants[0].progress')
        note('after')
        p.reload(wait_until='commit')
        expect(goal).to_contain_text('Meal after digging',timeout=180000)
        assert progress==p.evaluate('debugGame().ants[0].progress')
        goal.click()
        expect(goal).to_contain_text('Making room')
        press('n')
        press('Space')
        wait("a.task==='feed'")
        assert p.evaluate("debugGame().rooms===1&&debugGame().protein===1")
        note('opened')
        wait("a.haul?.loads===2")
        press('Space')
        result = p.evaluate("""() => {const s=debugGame(),a=s.ants[0]
            return [s.stats.delivered,s.rooms,s.stats.fed,a.haul?.source,a.career.dug]}""")
        print(result,flush=True)
        assert result==[2,1,1,1,1]
        note('returned')
        assert not errors,errors
    finally:
        p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    try:
        play(browser, origin)
    finally:
        browser.close()
