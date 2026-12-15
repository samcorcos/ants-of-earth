"""Restore two qualified players across a cold restart of the default SQLite server."""
import os
import subprocess
from contextlib import contextmanager
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
from frontier import prepare_yard


@contextmanager
def serve(folder, home, port=0):
    env = dict(os.environ, HOME=str(home), USERPROFILE=str(home), PORT=str(port))
    for name in ("ANTS_DB", "ANTS_SEED", "NODE_PATH", "NODE_OPTIONS"):
        env.pop(name, None)
    with subprocess.Popen(["node", "server/index.js"], cwd=folder, env=env,
                          stdout=subprocess.PIPE, text=True) as process:
        try:
            line = process.stdout.readline().strip()
            assert line.startswith("Ants of Earth at http://127.0.0.1:"), line
            yield line.split()[-1]
        finally:
            if process.poll() is None:
                process.terminate()


def open_frontier(context, address, html):
    page = context.new_page()
    prepare_yard(page)
    assert page.goto(address).body() == html
    expect(page.locator("#goal")).to_be_visible()
    page.keyboard.press("Escape")
    page.locator('#panel [data-act="frontier"]').click()
    with page.expect_response(lambda r: r.url.endswith('/api/join')) as joined:
        page.locator('[data-front="manual"]').click()
    assert joined.value.ok, joined.value.status
    expect(page.locator('#f-connection')).to_have_text('Connected')
    return page


def main():
    with TemporaryDirectory() as directory, sync_playwright() as pw:
        tmp = Path(directory)
        home = tmp / "player home"
        home.mkdir()
        folder = ROOT
        html = (folder / "dist" / "Ants-of-Earth.html").read_bytes()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        players = [browser.new_context() for _ in range(2)]
        names = []
        with serve(folder, home) as address:
            port = urlparse(address).port
            for profile in players:
                page = open_frontier(profile, address, html)
                for action in ("defend", "defend", "forage", "nurse", "nurse", "nurse"):
                    button = "yard:" + action
                    with page.expect_response(lambda r: r.url.endswith("/api/order")) as response:
                        page.locator(f'[data-front="{button}"]').click()
                    assert response.value.ok, response.value.status
                    expect(page.locator('#f-connection')).to_have_text('Connected')
                player = response.value.json()["me"]
                assert player["qualified"]
                names.append(player["name"])
                page.close()
            assert names[0] != names[1]
        assert (home / ".ants-of-earth" / "region.db").stat().st_size > 0
        with serve(folder, home, port) as address:
            for profile, name in zip(players, names):
                page = open_frontier(profile, address, html)
                expect(page.locator("#f-who")).to_have_text(name)
                expect(page.locator(".f-grid")).to_be_visible()
                page.close()
        browser.close()
        print("PASS frontier, two qualifying profiles, default SQLite path and cold restart")


if __name__ == "__main__":
    main()
