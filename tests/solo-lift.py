"""Run npm run build, then python3 tests/solo-lift.py with Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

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
        wait(help_button, 'Call')
        # Let the smoothly following camera settle before targeting a scent.
        page.wait_for_timeout(900)

    page.mouse.click(372, 171)  # the other savory scent
    wait('#status', 'Home · protein')
    page.keyboard.press('n')
    wait('#toast', 'Larva fed')
    print('Both solo exits worked. First larva fed at', page.locator('#time').inner_text())


def main():
    build = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'
    assert build.exists(), 'Run npm run build first'
    handler = partial(SimpleHTTPRequestHandler, directory=build.parent)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            page = browser.new_page(viewport={'width': 1366, 'height': 768})
            page.goto(f'http://127.0.0.1:{server.server_port}/{build.name}')
            play(page)
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
