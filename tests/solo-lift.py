"""Run npm run build, then python3 tests/solo-lift.py with Playwright and Chromium."""
from browser_server import game_origin
from pathlib import Path
from earned_tools import single_trip
from shutil import which

from playwright.sync_api import expect, sync_playwright


def play(page):
    # Only rendered controls and labels. At 1366×768 the southern scent becomes
    # a named beetle at this same location when viewed from the entrance.
    def wait(selector, text):
        expect(page.locator(selector)).to_contain_text(text, timeout=90000)

    wait('#goal', 'Find the first meal')
    help_button = '#dock [data-act="help"]'
    for method in ('click', 'key'):
        page.mouse.click(788, 629)
        wait('#status', 'Waiting')
        wait('#goal', 'It takes two')
        wait(help_button, 'Backtrack')
        if method == 'click':
            page.locator(help_button).click()
        else:
            page.keyboard.press('c')
        wait('#status', 'Move')
        wait('#status', 'Idle')
        wait('#goal', 'Back at the entrance')
        # Before a sister emerges, only contextual Backtrack is available.
        expect(page.locator(help_button)).to_be_hidden()
        # Let the smoothly following camera settle before targeting a scent.
        page.wait_for_function("""() => {
            const s = debugGame()
            const a = s.ants.find(ant => ant.id === s.player)
            const p = worldToScreen(a)
            return a.task === 'idle' && Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2) < 1
        }""")

    single_trip(page, 372, 171)  # the other savory scent
    wait('#status', 'Home · protein')
    # Rejected trips to the southern beetle must not teach the next
    # worker to walk there on the way to the northwestern moth.
    assert page.evaluate('debugGame().foods[1].line.every(p=>p.y<=debugGame().home.y+1)')
    page.keyboard.press('n')
    wait('#toast', 'Larva fed')
    print('Both solo exits worked. First larva fed at', page.locator('#time').inner_text())


def main():
    build = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'
    assert build.exists(), 'Run npm run build first'
    with game_origin(build.parent) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            page = browser.new_page(viewport={'width': 1366, 'height': 768})
            page.goto(f'{origin}/{build.name}', timeout=120_000)
            play(page)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
