"""Run python tests/shared-field.py [--screenshots DIR] after npm run build.

Two isolated Chromium profiles. Only the clock is stepped. Movement, food,
recovery and delegation are earned through clicks and keys on the real game.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

from frontier import control, frontier, qualify, server


def play(browser, tmp, shots):
    errors = []
    profiles = [browser.new_context(viewport={"width": 1360, "height": 820}) for _ in range(2)]

    def tick(t):
        nxt = tmp / "next"
        nxt.write_text(str(1_000_000 + t))
        nxt.replace(tmp / "clock")

    def capture(page, label):
        if shots:
            page.screenshot(path=shots / (label + ".png"))

    def steer(page, action):
        with page.expect_response(lambda r: r.url.endswith("/api/order")) as result:
            if isinstance(action, tuple):
                x, y = action
                box = page.locator("#frontier canvas").bounding_box()
                page.mouse.click(box["x"] + x * box["width"] / 900, box["y"] + y * box["height"] / 410)
            else:
                page.keyboard.press(action)
        data = result.value.json()
        assert result.value.ok, data.get("error")
        return data["field"]["workers"]

    tick(0)
    with server(tmp) as port:
        a, b = (frontier(c, port, errors) for c in profiles)
        for page, site in ((a, 5), (b, 6)):
            qualify(page, site)
            control(page, f"ground:{site}").click()
            expect(page.locator("#frontier canvas")).to_be_visible()
        steer(a, (450, 205))
        rivals = steer(b, (450, 205))
        assert rivals[0]["away"] and "report" not in rivals[0]
        tick(8)
        expect(a.locator(".sf-report")).to_contain_text("Carrying")
        expect(b.locator(".sf-report")).to_contain_text("Another worker")
        capture(a, "race")
        tick(19)
        expect(a.locator(".sf-record")).to_contain_text("4 stock")
        tick(60)
        steer(a, (450, 205))
        tick(70)
        expect(a.locator(".sf-report")).to_contain_text("Water")
        capture(a, "flood")
        waypoint = steer(a, (265, 85))[0]["leg"]["to"]
        assert abs(waypoint["x"]-265)<=2 and abs(waypoint["y"]-85)<=2
        tick(75)
        steer(a, (450, 205))
        tick(94)
        expect(a.locator(".sf-record")).to_contain_text("8 stock")
        worker = steer(a, "t")[0]
        assert worker["auto"] and worker["route"] == [waypoint, {"x": 450, "y": 205}], worker
        capture(a, "taught")
        tick(133)
        expect(a.locator(".sf-report")).to_contain_text("Carrying")
        control(a, "fieldBack").click()
        a.close()
        b.close()
    tick(204)
    with server(tmp, port):
        a, b = (frontier(c, port, errors) for c in profiles)
        control(a, "ground:5").click()
        control(b, "ground:6").click()
        expect(a.locator(".sf-record")).to_contain_text("16 stock")
        expect(b.locator(".sf-record")).to_contain_text("0 stock")
        capture(a, "return")
        assert not steer(a, "h")[0]["auto"]
        worker = steer(a, "w")[0]
        assert worker["leg"]["to"] == {"x": 80, "y": 109}
        assert not errors, errors
        for c in profiles:
            c.close()
    print("PASS two profiles, shared fruit, flooded shortcut, teaching, server restart, unattended deliveries and recall")


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            play(browser, Path(folder), args.screenshots)
        finally:
            browser.close()
