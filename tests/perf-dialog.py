"""Measure desktop dialog backdrop work on a playable save, with optional A/B."""
import argparse
import json
from pathlib import Path
from shutil import which
from time import monotonic

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("save", type=Path)
parser.add_argument("--build", type=Path, default=Path("dist/Ants-of-Earth.html"))
parser.add_argument("--before", type=Path)
parser.add_argument("--seconds", type=float, default=3)
args = parser.parse_args()
assert args.seconds >= 1
origin = "http://localhost"
storage = {"cookies": [], "origins": [{"origin": origin, "localStorage": [
    {"name": "ants-of-earth.1", "value": args.save.read_text()}]}]}


def measure(browser, system, build, check):
    p = browser.new_page(viewport={"width": 1440, "height": 900}, storage_state=storage)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.route(origin + "/", lambda r: r.fulfill(path=build.resolve()))
    # Count the main canvas transform reset, independent of Atlas and overlay canvases.
    p.add_init_script("""
      window.paints=0
      const fn=CanvasRenderingContext2D.prototype.setTransform
      CanvasRenderingContext2D.prototype.setTransform=function(...args){
        if(this.canvas.id==='game')window.paints++
        return fn.apply(this,args)
      }
      // Register after the game has scheduled the current frame. A foreground
      // paint must happen by the first animation frame following Escape.
      window.addEventListener('keydown',e=>{
        if(e.key!=='Escape')return
        const before=window.paints
        window.reopened=null
        requestAnimationFrame(()=>window.reopened=window.paints>before)
      })
    """)
    p.goto(origin)
    p.locator("#pauseLabel").wait_for()
    page = p.context.new_cdp_session(p)
    page.send("Performance.enable")

    def snapshot():
        cpu = {x["id"]: x["cpuTime"] for x in system.send("SystemInfo.getProcessInfo")["processInfo"]}
        metrics = {x["name"]: x["value"] for x in page.send("Performance.getMetrics")["metrics"]}
        return monotonic(), p.evaluate("window.paints"), metrics, cpu

    tick = p.evaluate("debugGame().tick")
    for key in ("o", "b"):
        p.keyboard.press(key)
        p.locator("#panel h1").wait_for()
        p.wait_for_timeout(750)
        t0, px0, m0, c0 = snapshot()
        p.wait_for_timeout(1000 * args.seconds)
        t1, px1, m1, c1 = snapshot()
        elapsed = t1 - t0
        cpu = sum(c1[i] - c0[i] for i in c0 if i in c1)
        print(json.dumps(dict(build=str(build), heading=p.locator("#panel h1").inner_text(),
                              paintsPerSecond=round((px1 - px0) / elapsed, 1),
                              cpuMsPerSecond=round(1000 * cpu / elapsed),
                              scriptMsPerSecond=round(1000 * (m1["ScriptDuration"] - m0["ScriptDuration"]) / elapsed))),
              flush=True)
        if check:
            assert 0 < px1 - px0 <= elapsed * 4 + 2
        assert p.evaluate("debugGame().tick") == tick
        p.keyboard.press("Escape")
        p.locator("#shade").wait_for(state="hidden")
        p.wait_for_function("window.reopened!==null")
        assert p.evaluate("window.reopened")
    p.keyboard.press("Space")
    p.wait_for_function("n=>debugGame().tick>n+6", arg=tick)
    p.close()
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    system = browser.new_browser_cdp_session()
    builds = [args.before, args.build, args.build, args.before] if args.before else [args.build]
    for build in builds:
        measure(browser, system, build, build == args.build)
    browser.close()
