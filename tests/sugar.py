"""The first dig overlaps a worker meal. Follow both charges through the HUD."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from sys import argv

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
# Replay the opening without changing stores. The first worker eats at 75s
# and the chamber opens at 75.8s. Save the same approach for every viewport.
fixture = check_output(["node", "--input-type=module", "-e", """
import {createGame,step,command} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {recordHistory} from './src/history.js'
import {dump} from './src/save.js'
const s=createGame(42,'oak'), realm=campaign(s,'trail'), a=s.ants[0]
function until(done){
  while(!done()){
    if(s.time>74)throw Error('Missed the opening dig')
    step(s); recordHistory(s); advance(realm,1/30)
  }
}
function go(id){
  const {x,y}=s.foods[id]
  command(s,{type:'move',x,y})
  until(()=>s.foods[id].seen)
  command(s,{type:'food',id})
}
go(2); until(()=>a.task==='waiting')
command(s,{type:'move',x:s.home.x,y:s.home.y}); until(()=>a.task==='idle')
go(1); until(()=>a.load); command(s,{type:'feed',queue:true})
until(()=>s.tick===68*30); command(s,{type:'dig'})
until(()=>s.tick===73*30)
delete realm.nodes[0].sim
console.log(dump({s,realm,muted:true,scents:true}))
"""], cwd=root, text=True)
origin = "http://localhost"
state = {"cookies": [], "origins": [{"origin": origin, "localStorage": [
    {"name": "ants-of-earth.1", "value": fixture}]}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(viewport={"width": 1366, "height": 768}, storage_state=state)
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route(origin + "/", lambda route: route.fulfill(path=root / "dist/Ants-of-Earth.html"))
    page.goto(origin)
    page.wait_for_selector("#pauseLabel")
    key = page.keyboard.press
    sugar = page.locator("#stores button").first
    report = page.locator(".sugar-outlook")
    assert page.evaluate("debugGame().sugar === 4 && debugGame().stats.fed === 1")
    initial = sugar.bounding_box()
    sugar.click()
    expect(report).to_contain_text("Digging")
    print("Before", report.inner_text(), flush=True)
    key("Tab")
    assert page.evaluate("document.activeElement.closest('#panel') !== null")
    key("Escape")
    expect(sugar).to_be_focused()
    key("Space")
    page.wait_for_function("debugGame().rooms === 1")
    key("Space")
    expect(sugar).to_be_focused()
    assert page.evaluate("debugGame().sugar === 2")
    assert sugar.bounding_box() == initial
    for width, height in [(1366, 768), (1024, 720)]:
        page.set_viewport_size({"width": width, "height": height})
        cost = sugar.locator(".sugar-cost")
        expect(cost).to_have_text("Food −1 · Dig −1")
        assert cost.evaluate("""e=>{
            const r=e.getBoundingClientRect(),button=e.closest('button')
            return r.bottom<=e.closest('header').getBoundingClientRect().bottom &&
                r.right<=button.nextElementSibling.getBoundingClientRect().left &&
                r.left>=document.querySelector('#brand').getBoundingClientRect().right
        }""")
        if len(argv)>1:
            page.screenshot(path=Path(argv[1]) / f"sugar-{width}.jpg")
    key("Enter")
    expect(report).to_contain_text("worker meals −1")
    expect(report).to_contain_text("digging −1")
    print("After", report.inner_text(), flush=True)
    if len(argv)>1:
        page.screenshot(path=Path(argv[1]) / "sugar-panel.jpg")
    assert not errors, errors
    page.context.close()

    # Artificial near-miss to check the actual escape key path. With one
    # more sugar both the meal and the chamber would fit (see sugar.test.js).
    hot = check_output(["node", "--input-type=module", "-e", """
import {createGame,worker} from './src/sim.js'
import {campaign} from './src/campaign.js'
import {dump} from './src/save.js'
import {heat} from './src/terrain.js'
const s=createGame(42,'oak')
while(s.issued<8)worker(s)
Object.assign(s,{rooms:2,capacity:10,sugar:4,energy:70,time:655,tick:655*30,heat:heat(655)})
const realm=campaign(s,'trail')
Object.assign(s.history,{holding:true,wasHot:true})
Object.assign(s.ants[0],{inside:true,task:'dig',progress:.99})
delete realm.nodes[0].sim
console.log(dump({s,realm,muted:true,scents:true}))
"""], cwd=root, text=True)
    state["origins"][0]["localStorage"][0]["value"] = hot
    page = browser.new_page(viewport={"width": 1280, "height": 720}, storage_state=state)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route(origin + "/", lambda route: route.fulfill(path=root / "dist/Ants-of-Earth.html"))
    page.set_default_timeout(90000)
    page.goto(origin)
    page.wait_for_selector("#pauseLabel")
    sugar = page.locator("#stores button").first
    alert = sugar.locator(".sugar-cost")
    expect(alert).to_have_text("Keep 3 for heat")
    expect(alert).to_have_attribute("title", "Digging risks your reserve. Check the pantry.")
    expect(page.locator("#goal")).to_contain_text("Stop your dig with Z")
    alert.click()
    expect(page.locator(".sugar-outlook")).to_contain_text("Esc then Z")
    if len(argv)>1:
        page.screenshot(path=Path(argv[1]) / "sugar-heat.jpg")
    key = page.keyboard.press
    key("Escape")
    key("z")
    key("Space")
    page.wait_for_function("debugGame().time >= 658")
    assert page.evaluate("debugGame().history.won && debugGame().rooms===2 && debugGame().sugar===3")
    assert not errors, errors
    print("Stopping the dig protected the heat watch", flush=True)
    browser.close()
