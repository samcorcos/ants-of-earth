"""Choose the northwest meal by keyboard and verify a refused feed leaves Repeat working."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
expect.set_options(timeout=30000)


def play(browser, origin):
    p = browser.new_page(viewport={'width': 1366, 'height': 768})
    p.set_default_timeout(180000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    press, panel = p.keyboard.press, p.locator('#panel')

    def wait(cond):
        p.wait_for_function("() => {if(!window.debugGame)return false;const s=debugGame(),a=s.ants[0];return " + cond + "}", timeout=320000)

    def shot(label):
        if args.screenshots:
            args.screenshots.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=args.screenshots / (label+'.png'))

    def toggle_and_list():
        # No animation frame between these keystrokes. Changing Q and
        # reading the previous paint used to reveal stale choices.
        p.evaluate("""() => {
            for(const key of ['q','y']){
                document.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
                document.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true}))
            }
        }""")
        expect(panel.get_by_role('heading',name='Food in view')).to_be_visible()

    def choose(name):
        target=panel.get_by_role('button',name=name,exact=True)
        expect(target).to_be_visible()
        for _ in range(panel.get_by_role('button').count()):
            if target.evaluate('el=>el===document.activeElement'):
                press('Enter')
                return
            press('Tab')
        raise AssertionError('Could not focus '+name)

    try:
        p.goto(origin+'/Ants-of-Earth.html', wait_until='commit')
        wait('s.tick>0')
        press('Space')
        expect(p.get_by_role('button',name='Resume (Space)',exact=True)).to_be_visible()
        toggle_and_list()
        expect(panel).to_contain_text('No food labels')
        press('Escape')
        toggle_and_list()
        print(panel.inner_text().replace('\n',' | '),flush=True)
        expect(panel).not_to_contain_text('Moth')
        shot('choices')
        choose('Repeat Savory scent · northwest')
        wait('a.haul?.source===1')
        press('n')
        expect(p.locator('#toast')).to_contain_text('Bring protein')
        assert p.evaluate('debugGame().ants[0].haul.source===1')
        press('y')
        expect(panel.get_by_role('button',name='End repeat Savory scent · northwest')).to_be_visible()
        press('Escape')
        press('Space')
        wait('a.load==="protein"')
        press('n')
        wait('a.haul?.feedOnce')
        shot('queued')
        wait('s.stats.fed===1')
        wait('a.haul?.loads===2')
        press('Space')
        result=p.evaluate("""() => {const s=debugGame(),a=s.ants[0]
            return [s.time,s.stats.fed,s.stats.delivered,a.haul?.source]}""")
        print('At second delivery',result,flush=True)
        assert result[1:]==[1,2,1]
        assert not errors, errors
    finally:
        p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    try:
        play(browser,origin)
    finally:
        browser.close()
