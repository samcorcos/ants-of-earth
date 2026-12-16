"""Use Brood to hand a worked trail to Worker 02, then excavate during her first trip."""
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
raw = decompress((root/'tests/fixtures/saves/first-trip-v6.json.gz').read_bytes()).decode()


def play(browser, origin):
    state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
        {'name': 'ants-of-earth.1', 'value': raw}]}]}
    p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 720})
    p.set_default_timeout(90000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    key = p.keyboard.press

    def picture(name):
        if args.screenshots:
            args.screenshots.mkdir(exist_ok=True, parents=True)
            p.screenshot(path=args.screenshots/(name+'.png'))

    p.goto(origin+'/Ants-of-Earth.html')
    paused = p.locator('#pauseLabel')
    expect(paused).to_be_visible(timeout=30000)
    assert p.evaluate('debugGame().firstTrip.source===0 && !debugGame().firstTrip.repeat')
    p.locator('#stores [data-act=stores]').last.click()
    panel = p.locator('#panel .first-trip')
    expect(panel).to_contain_text('feeding and scouting')
    repeat = panel.get_by_role('button', name='Repeat Peach #1')
    expect(repeat).to_be_in_viewport(ratio=1)
    expect(panel.locator('[data-act="errand:0"]')).to_contain_text('Once')
    picture('choice')
    repeat.click()
    p.reload()
    expect(paused).to_be_visible(timeout=30000)
    assert p.evaluate('debugGame().firstTrip.repeat && debugGame().ants[0].haul.loads===5')
    key('x')
    key('Space')
    p.wait_for_function('debugGame().issued===2')
    key('Space')
    expect(paused).to_be_visible()
    card = p.locator('#handoff')
    expect(card).to_contain_text('repeating the peach run', timeout=15000)
    assert p.evaluate('''() => {
      const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
      return s.player===s.ants[0].id&&!s.ants[0].haul&&b.haul.source===0&&b.haul.loads===0
    }''')
    picture('sisters')
    # A handoff ends Repeat without discarding 01's unfinished load.
    dig = card.locator('[data-act=dig]')
    expect(dig).to_be_in_viewport(ratio=1)
    dig.click()
    key('Space')
    p.wait_for_function('''() => {
      const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
      return s.rooms>0&&b.career.delivered>=2
    }''', timeout=120000)
    key('Space')
    result = p.evaluate('''() => {
      const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
      return [s.ants[0].career.dug,b.career.firstTrip.patch,b.career.firstTrip.manual,
              b.career.delivered,s.time]
    }''')
    print('Chambers · first patch · manual · receipts · seconds', result)
    assert result[:3] == [1, 'peach', False] and result[3] >= 2 and result[4] < 230
    picture('work')
    assert not errors, errors
    p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    try:
        play(browser, origin)
    finally:
        browser.close()
