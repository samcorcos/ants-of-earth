"""After npm run package, stop npm start and run python scripts/check_package.py.

Requires Python Playwright, Chromium and free loopback port 5173.
"""
import os
import signal
import subprocess
import sys
import time
from hashlib import sha256
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
URL = "http://127.0.0.1:5173/"
HTML = ROOT / "dist" / "Ants-of-Earth.html"


def check_game(page):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    assert page.goto(URL).body() == HTML.read_bytes()
    for name in ("index.html", HTML.name):
        assert page.request.get(URL + name).body() == HTML.read_bytes()
    for name in ("play.py", "START-HERE.txt"):
        assert page.request.get(URL + name).status == 404

    # The launcher's CSP blocks wait_for_function's eval. Poll read-only state.
    expect(page.locator("#goal")).to_be_visible()
    page.mouse.click(1032, 183)  # Sweet scent at the initial 1280 x 720 camera.
    page.keyboard.press("x")
    page.keyboard.press("x")
    deadline = time.monotonic() + 30
    carried = False
    while time.monotonic() < deadline:
        state = page.evaluate("debugGame()")
        carried |= state["ants"][0]["load"] == "sugar"
        if state["stats"]["delivered"]:
            break
        page.wait_for_timeout(100)
    assert carried and state["ants"][0]["inside"] and state["sugar"] == 6, state["stats"]
    page.keyboard.press("Space")
    page.keyboard.press("Escape")
    page.get_by_role("button", name="Save here").click()
    page.reload()
    expect(page.locator("#pauseLabel")).to_be_visible()
    assert page.evaluate("debugGame().stats.delivered") == 1
    assert not errors, errors


def main():
    with TemporaryDirectory() as tmp:
        folder = Path(tmp) / "Ants of Earth"
        files = [HTML, ROOT / "play.py", ROOT / "START-HERE.txt"]
        with ZipFile(ROOT / "play" / "Ants-of-Earth.zip") as archive:
            files += [ROOT / "server" / name for name in ("index.js", "region.js", "orchard.js", "field.js", "habitat.js", "harvest.js", "corridor.js", "compact.js")]
            def member(f):
                return Path("server") / f.name if f.parent.name == "server" else Path(f.name)
            assert sorted(archive.namelist()) == sorted("Ants of Earth/" + member(f).as_posix() for f in files)
            archive.extractall(tmp)
        for f in files:
            assert (folder / member(f)).read_bytes() == f.read_bytes(), f.name
        server = subprocess.Popen(
            [sys.executable, "play.py", "--no-browser"], cwd=folder, stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, text=True,
        )
        try:
            first_line = server.stdout.readline()
            assert URL in first_line, first_line
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=which("chromium"), headless=True)
                try:
                    check_game(browser.new_page(viewport={"width": 1280, "height": 720}))
                finally:
                    browser.close()
        finally:
            if server.poll() is None:
                if os.name == "nt":
                    server.terminate()
                else:
                    server.send_signal(signal.SIGINT)
            server.communicate(timeout=5)
    print("PASS ZIP, launcher, first delivery and restored save", sha256(HTML.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
