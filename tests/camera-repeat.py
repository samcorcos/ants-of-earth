"""One uninterrupted sweet run, first delivery, save below ground, follow and dig from the yard."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots', type=Path)
args = parser.parse_args()


def play(page, origin):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(240000)
    page.set_default_navigation_timeout(90000)
    key = page.keyboard.press

    def pic(name):
        if args.screenshots:
            args.screenshots.mkdir(exist_ok=True, parents=True)
            page.screenshot(path=args.screenshots/(name+'.png'))

    def until(condition):
        page.wait_for_function('() => {const s=debugGame(),a=s.ants[0]; return '+condition+'}')

    # Locate the visible work, including after a reload, by its own label.
    page.add_init_script("""const paint = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function(t,x,y,...args) {
        if (this.canvas.id==='game') {
          if (t==='Nest') window.windowLabel=null
          if (/^(To pantry · sugar|Unloading sugar · [1-3]s)$/.test(t)) {
            const dot = new DOMPoint(x,y).matrixTransform(this.getTransform())
            window.windowLabel=[t,dot.x/devicePixelRatio,dot.y/devicePixelRatio]
          }
        }
        return paint.call(this,t,x,y,...args)
      }""")
    page.goto(origin+'/Ants-of-Earth.html')
    until('s.tick>0 && !a.inside')
    expect(page.locator('#speed')).to_have_text('1×')
    page.evaluate("""() => {
      window.visits=[]
      function observe(){
        const s=debugGame(),a=s.ants[0],below=document.querySelector('#goal').classList.contains('underground')
        if(visits.at(-1)?.below!==below||visits.at(-1)?.inside!==!!a.inside)
          visits.push({t:+s.time.toFixed(2),loads:a.haul?.loads??0,inside:!!a.inside,below})
        if(s.stats.delivered<3)requestAnimationFrame(observe)
      }
      observe()
    }""")
    point = page.evaluate('worldToScreen(debugGame().foods[0])')
    page.mouse.click(point['x'], point['y'])
    until('a.haul?.source===0')
    until('a.inside && a.haul?.loads>=1 && a.load==="sugar"')
    key('Space')
    paused = page.locator('#pauseLabel')
    expect(paused).to_be_visible()
    visits = page.evaluate('window.visits')
    print('View changes', visits, flush=True)
    assert any(v['below'] and v['inside'] and not v['loads'] for v in visits)
    assert not any(v['below'] and v['loads'] for v in visits)
    assert page.evaluate('debugGame().ants[0].inside && debugGame().ants[0].load==="sugar"')
    yard = page.locator('#dock [data-act=survey]')
    expect(yard).to_be_visible()
    until('window.windowLabel')
    pic('second-delivery')
    key('Escape')
    page.locator('[data-act=save]').click()
    print("Saved during the second delivery", flush=True)
    page.reload()
    expect(paused).to_be_visible(timeout=30000)
    expect(yard).to_be_visible()
    key('f')
    expect(yard).to_be_visible()
    assert page.evaluate('debugGame().ants[0].inside && debugGame().ants[0].haul.loads>=1')
    until('window.windowLabel')
    label, x, y = page.evaluate('window.windowLabel')
    page.mouse.click(x, y)
    expect(yard).to_be_hidden()
    expect(page.locator('#toast')).to_contain_text('Observing')
    assert page.evaluate('debugGame().ants[0].haul.source===0 && debugGame().ants[0].load==="sugar"')
    key('f')
    expect(yard).to_be_visible()
    expect(page.locator('#toast')).not_to_contain_text('Observing')
    # WASD while she is underground must leave her assigned to this trail.
    page.keyboard.down('d')
    key('Space')
    until("a.task==='deposit' && a.progress>=.22")
    until("window.windowLabel?.[0].startsWith('Unloading sugar')")
    print("Receipt still on the way", page.evaluate('window.windowLabel'), flush=True)
    pic('active-window')
    until('s.stats.delivered>=2')
    page.keyboard.up('d')
    until('!a.inside && a.task==="forage" && a.haul?.source===0')
    key('Space')
    expect(paused).to_be_visible()
    expect(yard).to_be_visible()
    # Toast lifetime is wall time. Record it in the renderer so a slow
    # host cannot lose a notice between Python polls.
    print('Following on the surface', flush=True)
    before = page.evaluate('''() => {
      const toast=document.querySelector('#toast')
      window.results=[]
      new MutationObserver(()=>{
        if(toast.textContent)results.push([performance.now(),toast.textContent])
      }).observe(toast,{childList:true,subtree:true,characterData:true})
      return debugGame().sugar
    }''')
    # K keeps the job. Confirm Return empty to leave it immediately.
    key('k')
    goal = page.locator('#goal')
    expect(goal).to_have_attribute('data-act', 'returnDig:0')
    assert page.evaluate("debugGame().ants[0].haul.digOnce")
    goal.click()
    assert page.evaluate("!debugGame().ants[0].haul && debugGame().ants[0].job==='dig'")
    key('Space')
    until('s.rooms===1')
    page.wait_for_function("results.some(r=>r[1].includes('Worker 01 is idle'))")
    key('Space')
    messages = page.evaluate('results')
    print('Chamber result and idle reminder', messages, flush=True)
    chamber = next(t for t, msg in messages if 'Chamber opened' in msg)
    idle = next(t for t, msg in messages if 'Worker 01 is idle' in msg)
    assert idle - chamber >= 3200
    result = page.evaluate('''() => {
      const s=debugGame(),a=s.ants[0]
      return [s.time,s.stats.delivered,s.sugar,a.task,a.career.dug]
    }''')
    print('Seconds · receipts · sugar · task · digs', result, flush=True)
    assert result[1] >= 2 and result[2]<=before-1 and result[3:]==['idle',1]
    pic('idle')
    assert not errors, errors


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which('chromium'), timeout=90000)
    try:
        play(b.new_page(viewport={'width': 1280, 'height': 800}), origin)
    finally:
        b.close()
