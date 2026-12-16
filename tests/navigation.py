"""Exercise the standalone game with ordinary mouse/keyboard input.

Run npm run build, then python tests/navigation.py with Playwright and Chromium.
"""
from earned_tools import show_all, single_trip
import re
from browser_server import game_origin
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

BUILD = Path(__file__).resolve().parents[1] / "dist" / "Ants-of-Earth.html"


def play(page, url):
    # debugGame is read-only here. Every change goes through visible controls.
    def wait(condition):
        page.wait_for_function(
            f"""() => {{
                const s = window.debugGame?.()
                if (!s) return false
                const a = s.ants.find(ant => ant.id === s.player)
                return {condition}
            }}""",
            timeout=90_000,
        )

    def click(action):
        page.locator(f'[data-act="{action}"]:visible').click()

    def plan():
        page.keyboard.press("o")
        expect(page.locator("#atlas")).to_be_visible()
        click("plan:0")
        expect(title).to_contain_text("Peach")

    page.goto(url)
    wait("s.tick > 0 && !a.inside")
    initial = page.evaluate("debugGame()")
    show_all(page)
    peach = initial["foods"][0]
    assert not peach["seen"]
    # Tab includes Feedback in the inspector. Escape closes that dialogue
    # without changing the selected worker, resuming play or losing focus.
    page.keyboard.press("i")
    panel = page.locator("#panel")
    expect(panel).to_contain_text("Assign a job")
    buttons = panel.locator("button")
    expect(buttons.first).to_be_focused()
    frozen = page.evaluate("debugGame().tick")
    page.keyboard.press("Tab")
    expect(buttons.nth(1)).to_be_focused()
    page.keyboard.press("Shift+Tab")
    page.keyboard.press("Shift+Tab")
    feedback = page.get_by_role('button', name='Voice feedback')
    expect(feedback).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("#voiceNotes")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#voiceNotes")).to_be_hidden()
    expect(feedback).to_be_focused()
    expect(panel).to_be_visible()
    page.keyboard.press("Shift+Tab")
    expect(buttons.last).to_be_focused()
    page.keyboard.press("Tab")
    expect(feedback).to_be_focused()
    page.keyboard.press("Tab")
    expect(buttons.first).to_be_focused()
    assert frozen == page.evaluate("debugGame().tick")
    page.keyboard.press("Escape")
    expect(panel).to_be_hidden()
    wait(f"s.tick > {frozen} && !a.inside")
    page.keyboard.press("x")
    page.keyboard.press("x")
    expect(page.locator("#speed")).to_have_text("4×")
    # The first sweet scent at the initial 1440 x 900 camera position.
    single_trip(page, 1195, 236)
    wait("a.inside && s.stats.delivered === 1")
    # At 4× a single delayed frame can span the narrow marked bend.
    # Watch both crossings at normal speed, including the Tab camera swap.
    page.keyboard.press("x")
    expect(page.locator("#speed")).to_have_text("1×")
    page.keyboard.press("o")
    atlas = page.locator("#atlas")
    expect(atlas).to_be_visible()
    expect(page.locator("#panel")).to_contain_text("Foraging orders")
    rect = atlas.bounding_box()
    page.mouse.click(
        rect["x"] + rect["width"] * peach["x"] / 3200,
        rect["y"] + rect["height"] * peach["y"] / 2200,
    )
    site = page.locator('[data-site="0"].lit')
    expect(site).to_contain_text("Peach")
    expect(site.locator("b").first).to_have_text("1")
    expect(site).to_contain_text(re.compile(r"[0-9]+s\b"))
    expect(page.locator('[data-act="plan:0"]')).to_have_accessible_name("Plan trail for Peach")
    click("plan:0")
    title = page.locator("#routeTitle")
    expect(title).to_contain_text("Peach")
    expect(title).to_contain_text("PAUSED")
    direct = title.text_content()
    frozen = page.evaluate("debugGame().tick")
    page.mouse.click(810, 690)
    expect(title).not_to_have_text(direct)
    click("undo")
    expect(title).to_have_text(direct)
    page.mouse.click(810, 690)
    click("resetpath")
    expect(title).to_have_text(direct)
    assert frozen == page.evaluate("debugGame().tick")
    click("apply")
    wait("s.foods[0].planned?.points.length === 0")

    plan()
    page.mouse.click(810, 690)
    expect(title).not_to_have_text(direct)
    click("apply")
    wait("s.foods[0].planned?.points.length === 1")
    page.keyboard.press("o")
    expect(page.locator('[data-act="plan:0"]')).to_have_accessible_name("Edit trail for Peach")
    click("go:0")
    wait("!a.inside && a.task === 'forage'")
    # Inspect the nest remotely. The worker keeps traveling via the marked bend.
    page.keyboard.press("Tab")
    expect(page.locator("#scene")).to_contain_text("View yard")
    wait("!a.inside && !a.load && a.y > 1260")
    page.keyboard.press("Tab")
    expect(page.locator("#scene")).to_contain_text("View nest")
    wait("a.load === 'sugar' && !a.inside && a.y > 1260")
    page.keyboard.press("f")
    wait("a.inside && s.stats.delivered === 2")
    expect(page.locator("#scene")).to_contain_text("View yard")
    plan()
    click("release")
    wait("!s.foods[0].planned")
    page.keyboard.press("Escape")
    click("restart")
    expect(page.locator("#panel")).to_contain_text("Same yard")
    click("retry")
    wait("!a.inside && !s.stats.delivered && s.tick > 0")
    restarted = page.evaluate("debugGame()")
    assert restarted["seed"] == initial["seed"]
    assert restarted["foods"] == initial["foods"]
    expect(page.locator("#speed")).to_have_text("1×")
    print("PASS inspector focus, atlas, direct route, undo, marked round trip, Tab observation, release and same-yard restart")


if __name__ == "__main__":
    with game_origin(BUILD.parent) as origin, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            play(page, f"{origin}/{BUILD.name}")
            assert not errors, errors
        finally:
            browser.close()
