"""Run python tests/load-browser.py --seconds 30 after npm run build.

Checks two real browser profiles on the extracted ZIP. Uses local temporary
data only, ordinary browser polling, and the documented Node.js command.
"""
from argparse import ArgumentParser
from math import ceil
from pathlib import Path
from shutil import which
import sys
from tempfile import TemporaryDirectory
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

from frontier import control, order, qualify

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_frontier_package import open_frontier, package, serve


def race_tabs(profile, url, html, page):
    # Delay a real order until another tab has consumed the same key. Neither
    # the server response nor the browser's retry behavior is simulated.
    other = open_frontier(profile, url, html)
    expect(control(other, "outpost:on")).to_be_visible()
    held = []
    other.route("**/api/order", lambda route: held.append(route), times=1)
    with other.expect_request("**/api/order"):
        control(other, "outpost:on").click()
    current = order(page, "policy:harvest")
    assert not current["me"]["outpost"]
    assert len(held) == 1
    with other.expect_response("**/api/state") as refresh:
        with other.expect_response("**/api/order") as rejected:
            held[0].continue_()
    assert rejected.value.status == 409
    assert rejected.value.json()["code"] == "stale_order"
    assert refresh.value.json()["me"]["policy"] == "harvest"
    expect(control(other, "policy:guard")).to_be_enabled()
    updated = order(other, "policy:guard")
    assert updated["me"]["policy"] == "guard" and not updated["me"]["outpost"]
    other.close()
    return current


def play(browser, tmp, seconds):
    game = package(tmp)
    html = (game / "Ants-of-Earth.html").read_bytes()
    home = tmp / "profiles"
    home.mkdir()
    profiles = [browser.new_context(viewport={"width": 1280, "height": 760}) for _ in range(2)]
    identities = []
    errors = []
    timings = []

    def finished(request):
        if "/api/" in request.url:
            timing = request.timing
            if timing["responseEnd"] >= 0:
                timings.append(timing["responseEnd"])

    for profile in profiles:
        profile.on("page", lambda p: p.on("pageerror", lambda err: errors.append(str(err))))
        profile.on("requestfinished", finished)
    with serve(game, home) as url:
        port = urlparse(url).port
        pages = [open_frontier(c, url, html) for c in profiles]
        for page, site in zip(pages, (5, 6)):
            identities.append(qualify(page, site))
            control(page, f"ground:{site}").click()
            expect(page.locator("#frontier canvas")).to_be_visible()
        assert identities[0]["id"] != identities[1]["id"]
        for page in pages:
            with page.expect_response(lambda r: r.url.endswith("/api/order")) as response:
                page.locator("[data-food='0']").click()
            assert response.value.ok
        initial = len(timings)
        pages[0].wait_for_timeout(seconds * 1000)
        assert len(timings) > initial
        for page in pages:
            expect(page.locator("#f-connection")).to_have_text("Connected")
            print(page.locator(".sf-record").inner_text())
            page.close()

    with serve(game, home, port) as url:
        for profile, identity in zip(profiles, identities):
            page = open_frontier(profile, url, html)
            expect(page.locator("#f-who")).to_have_text(identity["name"])
            state = race_tabs(profile, url, html, page)
            assert state["me"]["id"] == identity["id"]
            profile.close()
    assert not errors, errors
    timings.sort()
    print("PASS extracted ZIP, cold restart, two profiles. Browser API requests", len(timings),
          "p95 ms", round(timings[ceil(.95 * len(timings)) - 1], 1),
          "max ms", round(timings[-1], 1))


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--seconds", type=int, default=30)
    seconds = parser.parse_args().seconds
    assert seconds >= 5
    with TemporaryDirectory() as d, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            play(browser, Path(d), seconds)
        finally:
            browser.close()
