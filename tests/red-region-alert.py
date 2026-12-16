"""After npm run build, run python3 tests/red-region-alert.py [--screenshots /tmp/raid]."""
from argparse import ArgumentParser
from json import dumps
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from browser_server import serve_fixture, fixture_origin as ORIGIN

ROOT = Path(__file__).resolve().parents[1]


def play(browser, fixture, focus, folder):
    # Expansion starts at 1638. At +1632, Worker 02 is bringing in
    # Plum and 05 is still on her way there. A second crossing in four
    # seconds gives Red a trail. Change only the order to free carriers.
    label = 'balance' if focus is None else f'peach-{focus + 1}'
    page = browser.new_page(viewport={'width': 1000, 'height': 650})
    # Seed each fork before the document reads its slot. Under heavy load
    # the second context occasionally started with a fresh, unpaused yard.
    page.add_init_script(f"""if (location.origin === '{ORIGIN}' && !localStorage.getItem('ants-of-earth.1'))
        localStorage.setItem('ants-of-earth.1', {dumps(fixture)})""")
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    serve_fixture(page, ROOT / 'dist' / 'Ants-of-Earth.html')
    page.set_default_timeout(110_000)
    page.goto(ORIGIN + '/', timeout=150_000)
    start = page.evaluate('debugWorld().time')
    assert abs(start - 3270) < .01, start
    expect(page.locator('#pauseLabel')).to_be_visible()
    press = page.keyboard.press
    if page.evaluate("debugWorld().active!=='creek'"):
        press('b')
        page.locator('.places [data-act="site:creek"]').click()
        page.locator('#panel [data-act="visit:creek"]').click()
    expect(page.get_by_text('Your trail was spotted')).to_be_visible()
    warning = page.locator('#goal')
    expect(warning).to_contain_text('Red saw Worker 2 at Plum #9. Worker 05 is heading there.')
    expect(warning).to_have_attribute('data-act', 'orders')
    if folder:
        page.screenshot(path=folder / 'warning.png')
    if focus is not None:
        if focus == 10:
            warning.click()
            panel = page.locator('#panel')
            expect(panel).to_contain_text('Dashed ring')
            inspect = panel.get_by_role('button', name='Inspect Worker 05')
            expect(inspect).to_be_visible()
            expect(panel.locator('[data-site="8"]')).to_contain_text('Spotted')
            for target in (8, 10, 12):
                expect(panel.locator(f'[data-act="focus:{target}"]')).to_be_in_viewport(ratio=.9)
            if folder:
                page.screenshot(path=folder / 'response.png')
            inspect.click()
            expect(page.locator('#panel-title')).to_have_text('Worker 05')
            expect(panel.get_by_role('button', name='Take control')).to_be_visible()
            press('Escape')
            assert page.evaluate('debugWorld().time') == start
        press('o')
        page.locator(f'#panel [data-act="focus:{focus}"]').click()
        if page.locator('#panel').is_visible():
            press('Escape')
        assert page.evaluate('debugGame().focus') == focus
        expect(warning).not_to_contain_text('Worker 05 is heading there')
    assert page.evaluate("debugWorld().time") == start
    assert page.evaluate("debugWorld().active") == 'creek'
    press('x')
    press('x')
    press('Space')

    def parties():
        return page.evaluate("""debugWorld().trips.filter(t=>t.kind==='theft' && t.to==='creek' && t.local)
           .map(t=>t.redTeam.map(a=>a.number))""")

    # Sample both arrivals while the workers are still on the march.
    # These are observations of the running client, never simulation writes.
    page.wait_for_function('t=>debugWorld().time>=t', arg=start+32, timeout=140_000)
    early = parties()
    print(label, 'at 32s', early, flush=True)
    assert early == ([[1, 4, 6]] if focus is None else []), early
    page.wait_for_function('t=>debugWorld().time>=t', arg=start+85, timeout=165_000)
    press('Space')
    late = parties()
    print(label, 'at 85s', late, flush=True)
    assert late == ([[2, 3, 6]] if focus == 12 else []), late
    if folder:
        page.screenshot(path=folder / (label + '.png'))
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--screenshots', type=Path)
    parser.add_argument('--save', type=Path, help='Use the earned Creek checkpoint from the same build')
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as directory:
        snapshot = args.save or Path(directory) / 'local.json'
        if not args.save:
            run(['node', ROOT / 'tests/campaign-run.js', 'trail', '--seed', '42',
                 '--legacy-start', '--at', '1632', '--save', snapshot], check=True)
        fixture = snapshot.read_text()
    expect.set_options(timeout=45000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for focus in (10, None, 12):
            play(browser, fixture, focus, args.screenshots)
        browser.close()
