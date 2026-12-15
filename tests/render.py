"""Optional packaged-client measurements.

Run npm run build, then python tests/render.py [--seconds 6]. Requires Node,
Python Playwright and a Chromium executable. Uses temporary browser storage.
Results describe callback cadence and DOM acknowledgment on this machine.
They cannot measure display latency or substitute for a desktop GPU benchmark.
"""
import argparse
import json
import platform
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import ceil
from pathlib import Path
from shutil import which
from statistics import median
from threading import Thread

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "dist/Ants-of-Earth.html"


def late_save():
    # Generate an actual colony via commands in the source simulation. Avoid
    # fabricating a population by copying actors or overwriting worker counts.
    script = """
        import {createGame, step, command} from './src/sim.js'
        import {initHistory, recordHistory} from './src/history.js'
        const s=createGame(42)
        initHistory(s)
        const orders=new Map([
          [0,{type:'move',x:1460,y:1060}], [8,{type:'food',id:0}],
          [30,{type:'move',x:740,y:920}], [45,{type:'food',id:1}],
          [75,{type:'dig'}], [125,{type:'auto'}],
          [300,{type:'dig'}], [360,{type:'auto'}],
          [570,{type:'dig'}], [630,{type:'auto'}],
        ])
        for (let tick=0;tick<30*1800&&!s.over;tick++) {
          if(orders.has(tick/30)) command(s,orders.get(tick/30))
          step(s)
          recordHistory(s)
          const workers=s.ants.filter(a=>!a.rival)
          if(workers.length>=10 && workers.filter(a=>!a.inside).length>=5) {
            console.log(JSON.stringify({s,muted:true,scents:true}))
            break
          }
        }
    """
    result = subprocess.run(["node", "--input-type=module", "-e", script], cwd=ROOT,
                            capture_output=True, check=True, text=True)
    if not result.stdout:
        raise RuntimeError("This policy never reached ten workers")
    return json.loads(result.stdout)


def measure(page, name, cutaway, seconds):
    # Tab twice if necessary to pin the scene, even as a carrier goes underground.
    if page.locator("#radar").is_hidden() == cutaway:
        page.keyboard.press("Tab")
        page.wait_for_function("inside => document.querySelector('#radar').hidden !== inside", arg=cutaway)
    page.keyboard.press("Tab")
    page.wait_for_function("inside => document.querySelector('#radar').hidden === inside", arg=cutaway)
    page.wait_for_timeout(1000)
    data = page.evaluate("""seconds => new Promise(resolve => {
        const start = performance.now(), tick = debugGame().tick
        const frames = []
        let prev = start
        function sample(){
          const t = performance.now()
          frames.push(t-prev)
          prev=t
          if(t-start<seconds*1000 || frames.length<3) requestAnimationFrame(sample)
          else resolve({frames:frames.slice(1),ticks:debugGame().tick-tick,
                        workers:debugGame().ants.filter(a=>!a.rival).length})
        }
        requestAnimationFrame(sample)
    })""", seconds)
    assert data["ticks"] > 0
    assert page.locator("#radar").is_hidden() == cutaway
    frames = sorted(data["frames"])
    fps = 1000 * len(frames) / sum(frames)
    p95 = frames[ceil(len(frames) * 0.95) - 1]

    # Keyboard event creation to DOM indicator update. No automation polling
    # interval included. Presentation on a physical screen may happen later.
    delays = []
    for _ in range(3):
        page.evaluate("""() => {
          window.pauseMs = null
          window.addEventListener('keydown', e => {
            const label=document.querySelector('#pauseLabel')
            const observer=new MutationObserver(()=>{
              if(!label.hidden){
                window.pauseMs=performance.now()-e.timeStamp
                observer.disconnect()
              }
            })
            observer.observe(label,{attributes:true, attributeFilter:['hidden']})
          }, {once:true, capture:true})
        }""")
        page.keyboard.press("Space")
        page.wait_for_function("window.pauseMs !== null")
        delays.append(page.evaluate("window.pauseMs"))
        page.keyboard.press("Space")
        page.wait_for_function("document.querySelector('#pauseLabel').hidden")
    print(f"{name}: workers={data['workers']}, {len(frames)} intervals, {fps:.1f} fps, "
          f"frame median/p95 {median(frames):.1f}/{p95:.1f} ms, "
          f"pause median/max (3) {median(delays):.1f}/{max(delays):.1f} ms", flush=True)
    return data["workers"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seconds", type=float, default=6)
    args = parser.parse_args()
    if not BUILD.exists() or not which("chromium"):
        parser.error("Build first and put chromium on PATH")
    if not 1 <= args.seconds <= 60:
        parser.error("--seconds must be between 1 and 60")
    save = late_save()
    handler = partial(SimpleHTTPRequestHandler, directory=BUILD.parent)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"), headless=True)
        print(platform.system(), platform.machine(), "Chromium", browser.version,
              "headless 1280x800 DPR 1, 1x")
        try:
            page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.goto(f"http://127.0.0.1:{server.server_port}/{BUILD.name}")
            page.wait_for_function("debugGame().tick > 0")
            measure(page, "opening surface", False, args.seconds)
            measure(page, "opening cutaway", True, args.seconds)
            # pagehide saves on navigation. Set a fixture on the new document
            # before the packaged client reads local storage during startup.
            page.add_init_script("localStorage.setItem('ants-of-earth.1'," +
                                 json.dumps(json.dumps(save)) + ")")
            page.reload()
            page.wait_for_function("!document.querySelector('#pauseLabel').hidden")
            assert page.evaluate("debugGame().tick") == save["s"]["tick"]
            print(f"Loaded command-generated save at {save['s']['time']:.1f} simulated seconds")
            page.keyboard.press("Space")
            for cutaway in (False, True):
                name = "late cutaway" if cutaway else "late surface"
                assert measure(page, name, cutaway, args.seconds) >= 10
            assert not errors, errors
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
