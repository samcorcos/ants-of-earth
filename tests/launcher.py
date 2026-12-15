"""Test the optional Python launcher on an OS-assigned port."""
import os
import signal
import subprocess
import sys
import time
from hashlib import sha256
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "dist" / "Ants-of-Earth.html"


def check_game(page, url):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    assert page.goto(url).body() == HTML.read_bytes()
    for name in ("index.html", HTML.name):
        assert page.request.get(url + name).body() == HTML.read_bytes()
    for name in ("play.py", "START-HERE.txt"):
        assert page.request.get(url + name).status == 404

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
    server = subprocess.Popen(
        [sys.executable, "play.py", "--no-browser", "--port", "0"], cwd=ROOT,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    try:
        first_line = server.stdout.readline()
        assert first_line.startswith("Ants of Earth   http://127.0.0.1:"), first_line
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=which("chromium"))
            try:
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                check_game(page, first_line.split()[-1])
            finally:
                browser.close()
    finally:
        if server.poll() is None:
            if os.name == "nt":
                server.terminate()
            else:
                server.send_signal(signal.SIGINT)
        server.communicate(timeout=5)
    print("PASS launcher, first delivery and restored save", sha256(HTML.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
