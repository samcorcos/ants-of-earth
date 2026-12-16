"""One accepted scent must reach the pantry even when we visit another nest."""
from pathlib import Path
from earned_tools import single_trip
from shutil import which

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost"
HTML = ROOT / "dist/Ants-of-Earth.html"
FIXTURE = ROOT / "tests/fixtures/saves/two-nests.json"


def visit(page, site):
    page.keyboard.press("b")
    page.locator(f'.places [data-act="site:{site}"]:visible').click()
    page.locator(f'[data-act="visit:{site}"]:visible').click()
    page.wait_for_function("site => debugWorld().active === site", arg=site)


def run(browser):
    errors = []

    def open_save(state):
        page = browser.new_page(viewport={"width": 1440, "height": 900}, storage_state=state)
        page.set_default_timeout(90000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route(ORIGIN + "/", lambda route: route.fulfill(path=HTML))
        page.goto(ORIGIN)
        page.wait_for_selector("#pauseLabel")
        return page

    start = {"name": "ants-of-earth.1", "value": FIXTURE.read_text()}
    page = open_save({"cookies": [], "origins": [{"origin": ORIGIN, "localStorage": [start]}]})
    visit(page, "house")
    key = page.keyboard.press
    key("e")
    key("Space")
    page.wait_for_function("!debugGame().ants[0].inside")
    key("Space")
    page.wait_for_selector("#pauseLabel")
    assert not page.evaluate("debugGame().foods[1].seen")
    single_trip(page, 368, 210)  # NW savory scent label, the undiscovered Moth
    expect(page.locator("#toast")).to_contain_text("savory scent")
    key("Escape")
    page.locator('#panel [data-act="save"]').click()
    accepted = page.context.storage_state()
    page.context.close()

    for mode in ("stay", "visit and return", "stay away"):
        page = open_save(accepted)
        key = page.keyboard.press
        if mode != "stay":
            visit(page, "home")
        if mode == "visit and return":
            visit(page, "house")
        key("x")
        key("x")
        key("Space")
        # Wait only until her first delivery or a missed opportunity.
        result = page.wait_for_function("""() => {
            const s = debugWorld().nodes.find(n => n.id === 'house').sim
            const a = s.ants[0]
            if (a.career.delivered || s.time >= 40)
                return {time:s.time, delivered:a.career.delivered, moth:s.foods[1].amount,
                        protein:s.protein, task:a.task, reason:a.reason}
        }""").json_value()
        print(mode, result, flush=True)
        assert result["delivered"] == 1 and result["moth"] == 5 and result["protein"] == 2, (mode, result)
        page.context.close()
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        run(pw.chromium.launch(executable_path=which("chromium")))
