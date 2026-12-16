"""Replay the learned crossing and invite a sister to a real young garden."""
from pathlib import Path
from earned_tools import show_all
import re
import subprocess
from shutil import which
import sys
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parent.parent
origin = 'http://localhost'
build = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'dist/Ants-of-Earth.html'
save = subprocess.check_output(['node', 'tests/shoreline-run.js', '--fixture'], cwd=root, text=True)
state = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': save}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page(storage_state=state, viewport={'width': 1280, 'height': 720})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(origin + '/', lambda r: r.fulfill(path=build.resolve()))
    p.goto(origin + '/', timeout=120_000)
    p.set_default_timeout(30000)
    press = p.keyboard.press
    # This earned crossing predates the daughter chamber that unlocks memories.
    show_all(p)

    def click(key, area=''):
        p.locator(f'{area} [data-act="{key}"]:visible').first.click()

    press('b')
    atlas = p.locator('#earth')
    atlas.press('g')
    atlas.press('r')
    expect(atlas).to_have_attribute('aria-label', re.compile('25s via east tip'))
    click('memory', '#panel')
    expect(p.locator('.trace-fate')).to_contain_text('Rose Garden via east tip · 25s')
    click('site:home', '#panel')
    click('site:garden', '.places')
    expect(p.locator('.dispatch')).to_contain_text('25s instead of 40s')
    click('found:2')
    press('Escape')
    press('x')
    press('x')
    press('Space')
    p.wait_for_function("debugWorld().nodes[1].owner === 'us'", timeout=90000)
    press('Space')
    press('b')
    click('site:garden', '.places')
    click('visit:garden')
    press('b')
    click('habitat:policy')
    press('Escape')
    click('welcome', '#welcome')
    expect(p.locator('.welcome')).to_contain_text('25s away')
    click('dig', '.welcome')
    press('Space')
    p.wait_for_function("debugGame().rooms > 0", timeout=90000)
    press('Space')
    # Opening a chamber from the invitation keeps that choice in the
    # supply lesson itself. Clicking it must never move the worker.
    expect(p.locator('#birth')).to_contain_text('Room for sisters', timeout=15000)
    click('welcome', '#birth')
    expect(p.locator('.welcome')).to_contain_text('25s away')
    assert not p.evaluate("debugWorld().trips.some(t=>t.kind==='move')")
    click('invite:1:home', '.welcome')
    assert p.evaluate("debugWorld().trips.find(t=>t.kind==='move').duration") == 25
    press('Escape')
    click('auto', '#dock')
    press('Space')
    p.wait_for_function('debugGame().ecology.age >= 145', timeout=180000)
    print('Aphids', p.evaluate('debugGame().ecology.rose'), flush=True)
    assert p.evaluate('debugGame().ecology.success')
    assert p.evaluate('debugGame().ecology.rose.repelled') >= 1
    assert not errors, errors
    browser.close()
