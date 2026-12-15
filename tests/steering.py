"""After npm run build, run python tests/steering.py with Playwright and Chromium."""
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


def play(page):
    # Only the keyboard controls play. State and projection reads verify the result.
    def wait(condition):
        page.wait_for_function(
            f"""() => {{
                const s = window.debugGame?.()
                if (!s) return false
                const a = s.ants.find(worker => worker.id === s.player)
                return {condition}
            }}""", timeout=45000)

    def hold(key, until):
        page.keyboard.down(key)
        try:
            wait(until)
        finally:
            page.keyboard.up(key)

    def stationary():
        wait("a.task === 'idle' && !a.moving && !a.inside")
        before = page.evaluate("debugGame()")
        worker = next(a for a in before['ants'] if a['id'] == before['player'])
        wait(f"s.tick >= {before['tick'] + 10}")
        position = page.evaluate("debugGame().ants.find(a => a.id === debugGame().player)")
        assert (worker['x'], worker['y']) == (position['x'], position['y'])

    # Clear the boulder south of its lip before turning north toward the peach.
    wait("s.tick > 0 && !a.inside")
    hold('d', "a.task === 'drive' && a.x > 1435")
    stationary()
    hold('w', "a.task === 'drive' && a.y < 1080")
    stationary()
    wait("s.foods[0].seen && Math.hypot(a.x-s.foods[0].x,a.y-s.foods[0].y) < 80")
    page.keyboard.press('e')
    wait("a.load === 'sugar' && !a.inside")
    wait("a.inside && s.stats.delivered === 1 && !a.load")
    page.keyboard.press('e')
    stationary()

    # In Survey, the same keys move the world beneath the camera.
    page.keyboard.press('v')
    page.locator('#dock [data-act="survey"].active').wait_for()
    start = page.evaluate("worldToScreen(debugGame().home)")
    hold('a', f"worldToScreen(s.home).x > {start['x'] + 90}")
    hold('s', f"worldToScreen(s.home).y < {start['y'] - 90}")
    stationary()
    assert page.evaluate("""() => {
        const s = debugGame(), a = s.ants.find(b => b.id === s.player)
        return Math.hypot(a.x-s.home.x,a.y-s.home.y) < 1
    }"""), 'Survey moved the worker away from the entrance'
    print('PASS manual steering, release, E pickup, deposit, E exit and independent Survey panning')


if __name__ == '__main__':
    build = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route('http://localhost/', lambda route: route.fulfill(path=build, content_type='text/html'))
        page.goto('http://localhost/')
        play(page)
        assert not errors, errors
        browser.close()
