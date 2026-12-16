"""Review the search choice in a paused browser save with no fruit listed.

python3 tests/fruit-sweep.py --screens /tmp/sweep
"""
from argparse import ArgumentParser
from gzip import decompress
from pathlib import Path
from shutil import which

from browser_server import game_origin
from playwright.sync_api import sync_playwright, expect

parser=ArgumentParser(description=__doc__)
parser.add_argument("save",type=Path,nargs="?",default=Path(__file__).parent/"fixtures/saves/summer-v6.json.gz")
parser.add_argument("--screens",type=Path)
args=parser.parse_args()
if args.screens:
    args.screens.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]

with game_origin(root/"dist") as url, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which("chromium"))
    data=args.save.read_bytes()
    if args.save.suffix==".gz": data=decompress(data)
    storage={"cookies":[],"origins":[{"origin":url,"localStorage":[{"name":"ants-of-earth.1","value":data.decode()}]}]}
    page=browser.new_page(storage_state=storage,viewport={"width":1280,"height":800})
    page.set_default_timeout(90000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url+"/Ants-of-Earth.html")
    press=page.keyboard.press
    def snap(name):
        if args.screens: page.screenshot(path=args.screens/(name+".jpg"))
    try:
        page.locator("#pauseLabel").wait_for()
        press("o")
        hint=page.locator(".orderCost")
        assert "No fruit listed" in hint.inner_text()
        expect(hint).to_be_in_viewport()
        assert not page.locator("[data-site] .sugar").count()
        snap("start")
        def choose(title,act):
            standing=page.locator("#standing")
            if standing.get_attribute("open") is None: standing.locator(":scope > summary").click()
            detail=standing.locator("details:not([open]) > summary",has_text=title)
            if detail.count(): detail.click()
            button=standing.locator(f'[data-act="{act}"]')
            button.click()
            expect(button).to_have_attribute('aria-pressed','true')
            button.scroll_into_view_if_needed()
            snap(act.split(':')[1])
        choose("Search ·","search:fan")
        choose("Recruitment ·","recruit:gate")
        press("Escape")
        press("o")
        assert "searching for scents" in hint.inner_text()
        assert "carriers alone" in hint.inner_text()
        assert not page.locator("[data-site] .sugar").count()
        for width,height in [(1280,800),(1024,720)]:
            page.set_viewport_size({'width':width,'height':height})
            expect(hint).to_be_in_viewport()
            assert hint.evaluate("e=>e.scrollWidth<=e.clientWidth")
            snap(str(width))
        press("Escape")
        press("Space")
        page.wait_for_function("debugGame().ants.some(a=>a.reason==='Turning toward a sweet scent')")
        press("Space")
        press("o")
        assert "No fruit listed" in hint.inner_text()
        assert not page.locator("[data-site] .sugar").count()
        print(hint.inner_text())
        snap("scent")
        assert not errors,errors
    except Exception:
        snap("failure")
        print(page.locator("#panel").inner_text()[:1200],errors)
        raise
    finally:
        browser.close()
