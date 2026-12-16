"""Teach a fruit route before Worker 02 emerges and switch to an unseen scent on the way home."""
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
raw = decompress((root/'tests/fixtures/saves/redirect-v6.json.gz').read_bytes()).decode()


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
    goal = p.locator('#goal')
    expect(paused).to_be_visible(timeout=30000)
    expect(goal).to_contain_text('Give her the peach run')
    assert p.evaluate('debugGame().ants[0].load==="sugar" && debugGame().stats.fed===0')
    picture('teach')
    expect(goal).to_have_attribute('data-act','teachFirst:0')
    goal.dblclick()
    assert p.evaluate('debugGame().firstTrip.repeat && debugGame().ants[0].haul.source===0')
    expect(p.locator('#panel')).not_to_be_visible()
    expect(goal).to_contain_text('Pick a savory scent')
    # At the fruit the next scent is out of range. Move closer to the
    # gate and use the actual anonymous scent while still carrying.
    key('Space')
    p.wait_for_function('''() => {
      const s=debugGame(),a=s.ants[0],f=s.foods[1]
      return a.load==='sugar' && Math.hypot(f.x-a.x,f.y-a.y)<520
    }''')
    key('Space')
    expect(paused).to_be_visible()
    at = p.evaluate('debugGame().tick')
    assert at > 686 and p.evaluate('debugGame().stats.delivered===1')
    key('v')
    p.wait_for_function("""() => {
      const pt=worldToScreen(debugGame().foods[1])
      return pt.y>124 && pt.x>260 && pt.y<innerHeight-120
    }""")
    point = p.evaluate('worldToScreen(debugGame().foods[1])')
    p.mouse.click(point['x'], point['y'])
    expect(goal).to_contain_text('Next · savory scent')
    assert 'Moth' not in goal.inner_text()
    assert p.evaluate('!debugGame().foods[1].seen && debugGame().ants[0].afterDrop.repeat')
    picture('queued')
    key('Escape')
    p.locator('[data-act=save]').click()
    p.reload()
    expect(paused).to_be_visible(timeout=30000)
    expect(goal).to_contain_text('Next · savory scent')
    assert p.evaluate('debugGame().firstTrip.repeat&&debugGame().tick') == at
    key('x')
    key('x')
    key('Space')
    p.wait_for_function('debugGame().stats.delivered>=2')
    p.wait_for_function('debugGame().ants[0].load==="protein"')
    key('Space')
    expect(paused).to_be_visible()
    assert p.evaluate("""() => {
      const s=debugGame(),a=s.ants[0]
      return !a.afterDrop && a.haul.source===1 && s.sugar===8 &&
        s.foods[0].amount===9 && s.foods[1].seen && a.career.delivered===2
    }""")
    expect(goal).to_contain_text('Press N to feed')
    key('n')
    key('Space')
    p.wait_for_function('debugGame().issued===2', timeout=200000)
    key('Space')
    expect(paused).to_be_visible()
    expect(p.locator('#handoff')).to_contain_text('repeating the peach run', timeout=15000)
    result = p.evaluate("""() => {
      const s=debugGame(), b=s.ants.find(a=>!a.rival&&a.number===2)
      return [s.time,s.stats.fed,b.haul?.source,s.ants[0].career.delivered,s.foods[1].amount]
    }""")
    print('Seconds · meals · inherited patch · 01 receipts · moth remaining', result)
    assert result[1] >= 1 and result[2] == 0 and result[3] >= 5 and result[4] == 0
    picture('new-sister')
    assert not errors, errors
    p.close()


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    try:
        play(browser, origin)
    finally:
        browser.close()
