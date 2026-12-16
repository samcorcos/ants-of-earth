"""Build first. Open the earned Rose Garden crisis through its own field card."""
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import fixture_origin as origin, serve_fixture

expect.set_options(timeout=90000)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.set_default_timeout(90000)
    serve_fixture(page, Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html')
    page.goto(origin + '/')
    def act(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()
    act('menu')
    if not page.locator('#panel [data-act=turns]').is_visible():
        act('showAll')
    act('turns')
    act('tryTurn:rose')
    expect(page.locator('.d-age').first).to_be_visible()
    act('close')
    goal = page.locator('#goal')
    expect(goal).to_contain_text('2 workers aging')
    expect(goal).to_contain_text('5 larvae, no protein. No room for relief')
    print(goal.inner_text(), flush=True)
    goal.click()
    expect(page.locator('.d-age [data-act="digRoom:garden"]')).to_be_visible()
    expect(page.locator('[data-act="feedBrood:garden:home"]')).to_be_visible()
    browser.close()
