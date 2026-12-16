"""Run python tests/groups.py [--screenshots /tmp/groups] after npm run build.

Use the earned seed-42 save as a starting point, then only normal controls.
"""
import argparse
from pathlib import Path
from shutil import which
from frontier import summer_save

from playwright.sync_api import expect, sync_playwright


HERE = Path(__file__).resolve().parent
BUILD = HERE.parent / 'dist' / 'Ants-of-Earth.html'


def play(page, screenshots):
    press = page.keyboard.press

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').click(timeout=30000)

    def wait(condition):
        page.wait_for_function(f"""() => {{
            const s = debugGame(), g = s.group
            const leader = s.ants.find(a=>a.id===s.player)
            const party = g?.members.map(m=>s.ants.find(a=>a.id===m.id))
            return {condition}
        }}""", timeout=45000)

    def capture(name):
        if screenshots:
            page.screenshot(path=screenshots / f'{name}.png')
        print(name, page.evaluate('''() => {
            const s = debugGame()
            return [Math.round(s.time),s.group?.mode,s.group?.members.length,
                    s.ants.filter(a=>a.rival&&a.visible).length]
        }'''), flush=True)

    page.route("http://127.0.0.1/yard", lambda route: route.fulfill(path=BUILD))
    page.goto("http://127.0.0.1/yard", timeout=90000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    press('x')
    press('x')
    press('o')
    click('groupPanel')
    click('group:size-2')
    expect(page.locator('.group-panel .active')).to_have_text('2')
    capture('01-party')
    click('group:follow')
    wait("g.mode==='follow' && g.members.length===2 && g.lead===leader.id")
    press('o')
    click('go:2')
    press('Space')
    wait("""!leader.inside && leader.y>1430 && party?.every(a=>
        a.task==='escort' && a.escortId===leader.id && Math.hypot(a.x-leader.x,a.y-leader.y)<110)""")
    press('Space')
    capture('02-escort')
    press('p')
    click('group:rally')
    wait("g.mode==='rally' && g.anchor.y===leader.y")
    press('p')
    click('group:defend-2')
    wait("g.mode==='defend' && g.food===2")
    saved = page.evaluate('debugGame().group')
    page.reload(timeout=90000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    assert page.evaluate('debugGame().group') == saved
    # Keep 1× after reload. At 4× the target can flee between spotting the
    # interception and pausing, which automatically dismisses the escorts.
    press('Space')
    wait("s.ants.some(a=>a.rival && a.visible && a.cooldown<=s.time)")
    press('Space')
    press('p')
    capture('03-contact')
    page.locator('[data-act^="group:intercept-"]:visible').first.click(timeout=30000)
    wait("g?.mode==='intercept'")
    before = page.evaluate("debugGame().tick")
    press('Space')
    wait(f"s.tick > {before + 10} && party?.every(a=>a.reason.includes('Intercepting'))")
    press('Space')
    assert page.evaluate("debugGame().group?.mode === 'intercept'")
    capture('04-intercept')
    press('p')
    click('group:retreat')
    wait("!g && s.ants.some(a=>!a.rival && a.task==='flee' && a.role==='general')")
    press('x')
    press('x')
    press('Space')
    wait("leader.inside && !leader.load")
    capture('05-home')
    print('PASS party controls, escort, rally, trail defense, reload, interception and withdrawal')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots', type=Path)
    directory = parser.parse_args().screenshots
    if directory:
        directory.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        fixture = summer_save()
        state = {'cookies': [], 'origins': [{'origin':'http://127.0.0.1', 'localStorage': [
            {'name':'ants-of-earth.1', 'value':fixture}]}]}
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, storage_state=state)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            play(page, directory)
            assert not errors, errors
        except Exception:
            if directory:
                page.screenshot(path=directory / 'failure.png')
            print('Browser errors', errors)
            print(page.locator('body').inner_text()[:1500])
            raise
        finally:
            browser.close()
