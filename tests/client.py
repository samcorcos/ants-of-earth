"""Run after npm run build with Python Playwright and Chromium installed.

python tests/client.py [--screenshots /tmp/ants]
"""
import argparse
from browser_server import game_origin
from pathlib import Path
from earned_tools import single_trip
from shutil import which

from playwright.sync_api import expect, sync_playwright


BUILD = Path(__file__).resolve().parents[1] / "dist" / "Ants-of-Earth.html"


def play(page, screenshots, url):
    # Only normal pointer/key input can affect gameplay. Read the simulation to
    # check real deliveries, resource costs and save restoration behind the UI.
    def wait_for(condition):
        page.wait_for_function(
            f"""() => {{
                const s = window.debugGame?.()
                if (!s) return false
                const a = s.ants.find(ant => ant.id === s.player)
                return {condition}
            }}""",
            timeout=45_000,
        )

    def capture(name):
        if screenshots:
            page.screenshot(path=screenshots / f"{name}.png")

    page.set_default_navigation_timeout(90_000)
    page.goto(url)
    wait_for("s.tick > 0 && !a.inside")
    initial = page.evaluate("debugGame()")
    peach = next(f for f in initial["foods"] if f["name"] == "Peach")
    assert not peach["seen"]
    capture("01-surface")
    goal = page.locator("#goal")
    page.keyboard.press("q")
    expect(goal).to_contain_text("Turn Scents back on with Q")
    page.keyboard.press("q")
    expect(goal).to_contain_text("Click gold")
    speed = page.locator("#speed")
    expect(speed).to_have_text("1×")
    speed.click()
    expect(speed).to_have_text("2×")
    page.keyboard.press("x")
    expect(speed).to_have_text("4×")

    # The undiscovered sweet scent is centered on its source.
    pos = page.evaluate("p => worldToScreen(p)", peach)
    single_trip(page, pos["x"], pos["y"])
    # Reload before the scent has revealed its source. The pickup and
    # automatic trip home should still happen without any further order.
    page.keyboard.press("Space")
    wait_for("!s.foods[0].seen")
    expect(goal).to_contain_text("Following the scent")
    page.reload()
    expect(page.locator("#pauseLabel")).to_be_visible()
    page.keyboard.press("x")
    page.keyboard.press("x")
    page.keyboard.press("Space")
    wait_for("a.load === 'sugar' && s.stats.delivered === 0")
    capture("02-return")
    wait_for("a.inside && !a.load && s.stats.delivered === 1")
    stored = page.evaluate("debugGame()")
    assert stored["sugar"] > initial["sugar"]
    assert stored["foods"][peach["id"]]["amount"] < peach["amount"]
    capture("03-pantry")

    # Inspect the short first dig at normal speed.
    page.keyboard.press("x")
    expect(speed).to_have_text("1×")
    # Click the first excavation label on the underground canvas (1440 × 900).
    page.mouse.click(913, 612)
    wait_for("a.task === 'dig' && a.progress > 0.1")
    expect(goal).to_contain_text("Leaving now cancels the dig")
    # Without protein, the nursery label used to send the digger outside.
    page.mouse.click(1116, 256)
    wait_for("a.task === 'dig' && a.progress > 0.2")
    capture("04-dig")
    wait_for("s.rooms === 1")
    expect(goal).to_contain_text("Press E to surface")
    dug = page.evaluate("debugGame()")
    assert dug["capacity"] == stored["capacity"] + 3
    assert dug["sugar"] < stored["sugar"]
    # Queen visits and visits to another site share a verb. G stays local.
    page.keyboard.press('g')
    wait_for("a.task === 'tunnel' && a.job === 'visit'")
    assert page.evaluate("debugWorld().active") == "home"
    page.locator('#dock [data-act="exit"]').click()
    wait_for("!a.inside")
    page.keyboard.press("Space")
    expect(page.locator("#pauseLabel")).to_be_visible()
    paused = page.evaluate("debugGame()")
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")
    assert page.evaluate("debugGame().tick") == paused["tick"]
    capture("05-paused")
    page.keyboard.press("Escape")
    page.locator('#panel [data-act="save"]').click()
    assert page.evaluate('JSON.parse(localStorage.getItem("ants-of-earth.1")).s') == paused
    page.reload()
    expect(page.locator("#pauseLabel")).to_be_visible()
    restored = page.evaluate("debugGame()")
    assert restored == paused, "Unexpected change in colony state after reload"
    page.locator("#pause").click()
    wait_for(f"s.tick > {paused['tick']}")
    print(f"PASS: first delivery, excavation, exit, speed, pause and reload at tick {paused['tick']}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if not BUILD.exists():
        parser.error("Build missing. Run npm run build first.")
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with game_origin(BUILD.parent) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"), headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        try:
            play(page, args.screenshots, f"{origin}/{BUILD.name}")
            assert not errors, errors
        except Exception:
            if args.screenshots:
                page.screenshot(path=args.screenshots / "failure.png")
            if errors:
                print("Browser errors:", errors[:3])
            raise
        finally:
            browser.close()


if __name__ == "__main__":
    main()
