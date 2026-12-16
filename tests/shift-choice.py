"""Choose who stays on the plum in a two-worker Lean 77 campaign."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from subprocess import check_output

from playwright.sync_api import expect, sync_playwright

here = Path(__file__).resolve().parent
parser = ArgumentParser(description=__doc__)
parser.add_argument('--build', type=Path, default=here.parent / 'dist/Ants-of-Earth.html')
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)
origin = 'http://127.0.0.1'


def play(browser, fixture, handoff):
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': fixture}]}]}
    size = {'width': 390, 'height': 844} if handoff else {'width': 1280, 'height': 720}
    page = browser.new_page(storage_state=state, viewport=size, has_touch=handoff)
    page.route(origin + '/yard', lambda route: route.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/yard', timeout=90000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    card = page.locator('#opening')
    expect(card).to_contain_text('2 hungry larvae')
    expect(card).to_contain_text('13 loads left')
    buttons = [card.get_by_role('button', name=name) for name in ['02 repeats', 'Use Scout 01']]
    for button in buttons:
        expect(button).to_be_in_viewport(ratio=1)
        assert button.evaluate("""b => {
            const r=b.getBoundingClientRect()
            return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }"""), button.inner_text()
    assert card.evaluate('el=>el.scrollWidth<=el.clientWidth')
    if args.screenshots:
        page.screenshot(path=args.screenshots / f'shift-{size["width"]}.png')
    target = 1 if handoff else 2
    if handoff:
        buttons[1].tap()
    else:
        page.keyboard.press('o')
        page.locator('#standing > summary').click()
        page.locator('#panel').get_by_role('button', name='02 repeats').click()

    def check():
        assert page.evaluate("""target => {
            const s=debugGame(), a=s.ants.find(a=>a.id===s.player), b=s.ants.find(b=>b.id===s.opening.id)
            const c=target===1?a:b
            return a.number===1 && a.role==='scout' && b.role==='general' && !s.opening.active &&
                b.load==='sugar' && c.haul?.source===s.opening.fruit && s.focus===-1
        }""", target)

    check()
    page.reload(timeout=90000)
    expect(page.locator('#pauseLabel')).to_be_visible()
    check()
    if handoff:
        page.keyboard.press('x')
        page.keyboard.press('x')
        page.keyboard.press('Space')
        page.wait_for_function('debugGame().ants.some(b=>!b.rival&&b.number===2&&b.career.fed)',
                               timeout=90000)
        page.keyboard.press('Space')
        assert page.evaluate('debugGame().ants.some(a=>a.number===1&&!a.rival&&a.haul)')
    print(f'Lean 77 · Worker 0{target} repeats after reload', flush=True)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    fixture = check_output(['node', here / 'shift-choice.js', '--fixture'], text=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser, fixture, False)
            play(browser, fixture, True)
        finally:
            browser.close()
