"""Run python tests/recruit.py after npm run build. The test starts with a
seed-42 save one second before the second worker emerges. One fixture
simulates loss of the patch while the first forager is away. Gameplay after
loading uses only the packaged controls, including changing jobs at 4×."""
from earned_tools import show_all
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright, expect


HERE = Path(__file__).resolve().parent
BUILD = HERE.parent / 'dist' / 'Ants-of-Earth.html'


def play(browser, mode, dry, intervene=False):
    fixture = check_output(['node', HERE / 'recruit-fixture.js'] + (['--dry'] if dry else []), text=True)
    state = {'cookies': [], 'origins': [{'origin': 'http://127.0.0.1', 'localStorage': [
        {'name':'ants-of-earth.1','value':fixture}]}]}
    page = browser.new_page(viewport={'width':1280,'height':760}, storage_state=state)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('http://127.0.0.1/yard',lambda route:route.fulfill(path=BUILD))
    page.goto('http://127.0.0.1/yard')
    show_all(page)
    press = page.keyboard.press

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click(timeout=5000)

    def wait(code):
        page.wait_for_function(f"""() => {{
            const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
            return {code}
        }}""",timeout=45000)

    expect(page.locator('#pauseLabel')).to_be_visible()
    press('o')
    page.locator('#standing>summary').click()
    click('recruit:'+mode)
    expect(page.locator(f'[data-act="recruit:{mode}"]')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#panel')).to_contain_text('Peach 1')
    press('Escape')
    page.reload()
    wait(f"s.recruit.mode==='{mode}'")
    press('x')
    press('x')
    press('Space')
    wait("b?.task==='forage' && s.time>=182")
    press('Space')
    expected = 3 if mode=='discovery' else 0
    wait(f"b.source==={expected}")
    if intervene:
        click('workers')
        click('inspect:3')
        click('take:3')
        press('o')
        click('go:3')
        wait("s.player===b.id && !b.auto && b.source===3 && s.ants[0].auto")
    press('Space')
    wait('b.career.delivered>0')
    press('Space')
    elapsed = page.evaluate('debugGame().time-179')
    assert not errors,errors
    page.close()
    print(mode,'dry' if dry else 'stocked','takeover' if intervene else 'auto',
          'first new delivery after',round(elapsed,1),'simulated seconds',flush=True)
    return elapsed


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            takeover = play(browser,'old',True,True)
            stale = play(browser,'old',True)
            probe = play(browser,'discovery',True)
            stocked = play(browser,'old',False)
            assert stocked<probe<stale and takeover<stale
        finally:
            browser.close()
