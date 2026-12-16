"""Test the optional Python launcher on an OS-assigned port."""
import os
import re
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
    workers = []
    page.on("worker", lambda worker: workers.append(worker.url))
    response = page.goto(url)
    assert response.body() == HTML.read_bytes()
    policy = response.headers["content-security-policy"].split("; ")
    assert {"worker-src blob:", "media-src blob:", "default-src 'none'", "script-src 'unsafe-inline'"} <= set(policy)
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
    assert workers and all(path.startswith("blob:") for path in workers)
    # A clip stored in this browser must also be reviewable under the
    # launcher's policy. Only the synthetic microphone is enabled.
    page.context.grant_permissions(["microphone"], origin=url.rstrip("/"))
    chip = page.locator("#voiceChip")
    chip.click()
    page.locator("#voiceNotes [data-voice=start]").click()
    expect(chip).to_contain_text("Recording mic", timeout=60000)
    expect(chip.locator("time")).to_have_text(re.compile(r"00:(?:0[2-9]|[1-5][0-9])"), timeout=30000)
    chip.click()
    preview = page.locator("#voiceReview video")
    expect(preview).to_be_visible(timeout=30000)
    preview.evaluate("v=>{v.muted=true;return v.play()}")
    assert preview.evaluate("v=>v.videoWidth>900&&v.src.startsWith('blob:')")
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
            browser = pw.chromium.launch(executable_path=which("chromium"),
                                         args=["--use-fake-device-for-media-stream"])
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
    print("PASS launcher, yard worker, restored first delivery and synthetic video playback", sha256(HTML.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
