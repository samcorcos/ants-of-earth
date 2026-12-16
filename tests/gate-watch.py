"""Use the earned summer save to teach and dismiss a defense across two raids."""
from argparse import ArgumentParser
import gzip
from pathlib import Path
from shutil import which
from time import monotonic

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()
start = gzip.decompress((ROOT / 'src/turns/heat.json.gz').read_bytes()).decode()
origin = 'http://localhost'
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': start}]}]}


def compare(browser):
    errors = []
    p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 720})
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(origin+'/', lambda r: r.fulfill(path=ROOT/'dist/Ants-of-Earth.html'))
    p.set_default_timeout(120000)
    p.goto(origin)
    press = p.keyboard.press
    def click(action):
        p.locator(f'#panel [data-act="{action}"]:visible').first.click()

    def capture(name):
        if args.screenshots:
            args.screenshots.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=args.screenshots/(name+'.png'))
        print(name, p.evaluate('''() => {
            const s=debugGame()
            return [Math.round(s.time),s.sugar,s.stats.delivered,s.group?.members.map(m=>
                s.ants.find(a=>a.id===m.id).number),s.gateWatch?.size,s.focus]
        }'''), flush=True)

    press('o')
    expect(p.locator('.orderCost')).to_contain_text('Raid · Red in 16s')
    click('groupPanel')
    pane = p.locator('.group-panel')
    expect(pane).to_contain_text('RED APPROACHING')
    expect(pane).to_contain_text('Worker 05')
    expect(pane).to_contain_text('Worker 06')
    assert not pane.locator('[data-act^="group:watch-"]').count()
    capture('01-warning')
    click('group:gate')
    press('p')
    click('group:watch-2')
    expect(pane).to_contain_text('First warning calls up to 2')
    capture('02-order')
    press('Escape')
    press('o')
    click('focus:12')
    press('Escape')
    click('save')
    p.reload()
    assert p.evaluate('debugGame().group.members.length===2&&debugGame().gateWatch.size===2&&debugGame().focus===12')
    press('x')
    press('x')
    began = monotonic()
    press('Space')
    p.wait_for_function('debugGame().time>1538')
    assert p.evaluate("!debugGame().group&&debugWorld().log.some(e=>e.time>1500&&e.text.includes('scattered Red'))")
    capture('03-released')
    p.wait_for_function('debugGame().time>1679', timeout=240000)
    press('Space')
    assert p.evaluate("debugGame().history.won&&debugGame().group?.mode==='gate'")
    press('p')
    expect(pane).to_contain_text('Worker 04')
    expect(pane).to_contain_text('Worker 05')
    capture('04-second')
    click('group:watch-0')
    click('group:dismiss')
    p.reload()
    assert p.evaluate('!debugGame().group&&debugGame().gateWatch.size===0')
    press('x')
    press('x')
    press('Space')
    p.wait_for_function('debugGame().time>1684')
    assert not p.evaluate('Boolean(debugGame().group)')
    capture('05-dismissed')
    print('Elapsed including inspections', round(monotonic()-began, 1), 's')
    assert not errors, errors

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--disable-gpu'])
    compare(browser)
    browser.close()
