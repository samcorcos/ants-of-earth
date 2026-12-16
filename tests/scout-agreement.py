"""Watch reports change two workers' departures in the earned Lean 77 campaign."""
from argparse import ArgumentParser
import json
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


def play(browser, fixture, number, report, trip, explanation, override=False):
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': fixture}]}]}
    page = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 720})
    page.route(origin + '/yard', lambda route: route.fulfill(path=args.build))
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/yard', timeout=90000)
    press = page.keyboard.press
    panel = page.locator('#panel')

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()

    expect(page.locator('#pauseLabel')).to_be_visible()
    if override:
        fourth = page.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===4).id')
        click('workers')
        click('inspect:' + str(fourth))
        click('take:' + str(fourth))
    press('o')
    page.locator('#standing > summary').click()
    gate = panel.locator('[data-act="recruit:gate"]')
    expect(gate).to_have_attribute('aria-pressed', 'true')
    line = panel.locator('p').filter(has_text=report)
    line.scroll_into_view_if_needed()
    expect(line).to_be_in_viewport()
    label = 'shift' if override else str(number)
    if number == 1:
        expect(panel).to_contain_text('#3 saw Red here.')
    if override:
        shift = panel.locator('[data-act="opening:carrier-0-17"]')
        shift.scroll_into_view_if_needed()
        expect(shift).to_be_in_viewport()
    if args.screenshots:
        page.screenshot(path=args.screenshots / f'reports-{label}.png')
    if override:
        shift.click()
    else:
        press('Escape')
    press('Space')
    page.wait_for_function("""([number, trip, site]) => debugGame().ants.some(a =>
        !a.rival && a.number === number && a.source === site && a.task === 'forage'
        && a.reason.includes(trip))""", arg=[number, trip, 17 if override else 8], timeout=90000)
    press('Space')
    worker = page.evaluate('n=>debugGame().ants.find(a=>!a.rival&&a.number===n).id', number)
    click('workers')
    click('inspect:' + str(worker))
    expect(panel).to_contain_text(trip)
    expect(panel).to_contain_text(explanation)
    if args.screenshots:
        page.screenshot(path=args.screenshots / f'recruit-{label}.png')
    click(f'role:{worker}:scout')
    assert page.evaluate('id=>debugGame().ants.find(a=>a.id===id).role', worker) == 'scout'
    if override:
        assert not page.evaluate('debugGame().opening.active')
        assert page.evaluate('debugGame().player') == fourth
    assert not errors, errors
    print(f'Lean 77 · #{number:02} left on this trip and accepted a scouting assignment · {trip}', flush=True)
    page.close()


if __name__ == '__main__':
    agreement, warning = json.loads(check_output(['node', here / 'scout-agreement.js', '--both']))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            play(browser, agreement, 3, '#2 and #1 agree on fruit #9',
                 '#2 and #1 agree · Plum #9', 'Up to three recruits')
            play(browser, warning, 1, '#3 saw Red at fruit #18',
                 'Changing trails after #3 saw Red at fruit #18 · Plum #9', 'another reported patch')
            play(browser, warning, 1, '#3 saw Red at fruit #18',
                 'Your haul shift · Plum #18', 'priority over gate reports', override=True)
        finally:
            browser.close()
