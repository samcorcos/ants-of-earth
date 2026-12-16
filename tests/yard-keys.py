"""Run after npm run build. Desktop keyboard acceptance checks for #3."""
from pathlib import Path
from browser_server import game_origin
from earned_tools import single_trip
from shutil import which

from playwright.sync_api import sync_playwright, expect


def play(page):
    key = page.keyboard.press

    def wait(condition):
        page.wait_for_function(
            f"""() => {{
              const s = debugGame(), a = s.ants.find(b => b.id === s.player)
              return {condition}
            }}""", timeout=45000)

    def corners():
        return page.evaluate("""() =>
            [worldToScreen({x:0,y:0}),worldToScreen({x:3200,y:2200})]""")

    wait("s.tick > 0")
    # Fit visibly between the header and dock, then return from two zoom levels.
    for leave in ('v', 'f'):
        before = corners()
        prev = before[1]['x'] - before[0]['x']
        key('v')
        page.locator('#dock [data-act="survey"].active').wait_for()
        start, end = corners()
        assert 0 <= start['x'] < end['x'] <= page.viewport_size['width']
        assert 74 <= start['y'] < end['y'] <= page.locator('#dock').bounding_box()['y']
        key('+')
        wait(f"worldToScreen({{x:3200,y:0}}).x > {end['x'] + 10}")
        key(leave)
        wait(f"Math.abs(worldToScreen({{x:3200,y:0}}).x-worldToScreen({{x:0,y:0}}).x-{prev}) < .01")
        if leave == 'v':
            key('+')
            wait(f"worldToScreen({{x:3200,y:0}}).x-worldToScreen({{x:0,y:0}}).x>{prev+1}")

    # Back to the initial magnification and pick up the near sweet scent.
    key('-')
    key('x')
    key('x')
    wait("Math.abs(worldToScreen(s.home).x-720)<1")
    single_trip(page, 1195, 236)
    wait("a.inside && s.stats.delivered===1 && a.task==='idle'")
    expect(page.locator('#dock [data-act="dig"] kbd')).to_have_text('K')
    sugar, tick = page.evaluate('[debugGame().sugar,debugGame().tick]')
    page.keyboard.down('d')
    wait(f"s.tick > {tick + 45}")
    wait(f"a.inside && a.task==='idle' && s.sugar==={sugar}")
    page.keyboard.up('d')
    # Hold the exit open while trying three conflicting chamber orders.
    # A busy browser can otherwise finish walking before the keys arrive.
    key('x')
    expect(page.locator('#speed')).to_have_text('1×')
    key('Space')
    key('e')
    wait("a.inside && a.job==='exit'")
    for letter in ('g','n','k'):
        key(letter)
    assert page.evaluate("debugGame().ants[0].job==='exit'")
    key('Space')
    page.keyboard.down('d')
    wait("!a.inside && a.task==='drive' && a.x>s.home.x+75")
    page.keyboard.up('d')
    assert page.evaluate('debugGame().sugar') == sugar

    key('Tab')
    page.keyboard.down('d')
    tick = page.evaluate('debugGame().tick')
    wait(f"s.tick > {tick+30} && !a.inside && a.task==='idle' && s.sugar==={sugar}")
    page.keyboard.up('d')
    key('k')
    wait("a.job==='dig'||a.task==='dig'")
    print('PASS whole-yard Survey, V/F restore, D in pantry, E+D exit, remote Tab and K dig')


if __name__ == '__main__':
    build = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'
    with game_origin(build.parent) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(origin+'/'+build.name, timeout=90000)
        play(page)
        assert not errors, errors
        browser.close()
