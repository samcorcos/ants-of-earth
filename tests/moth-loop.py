"""Play a single uninterrupted click from a fresh hidden scent to the empty moth."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots', type=Path)
parser.add_argument('--speed',type=int,choices=(1,4),default=4)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(exist_ok=True, parents=True)


def check(p, base):
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(90000)

    def photo(name):
        if args.screenshots:
            p.screenshot(path=args.screenshots/(name+'.png'))

    p.goto(base+'/Ants-of-Earth.html')
    p.wait_for_function("debugGame().tick>0")
    p.keyboard.press('v')
    p.wait_for_function("""() => {
      const pt = worldToScreen(debugGame().foods[1])
      return pt.y>124 && pt.x>260 && pt.y<innerHeight-120
    }""")
    point = p.evaluate("""() => {
      const f = debugGame().foods[1]
      return {...worldToScreen(f),seen:f.seen, loads:f.amount}
    }""")
    assert point['seen'] is False and point['loads'] == 3, point
    photo('scent')
    # Sample immediately after each frame. A screenshot can occupy longer
    # than the worker needs to pick up her next load at 4×.
    p.evaluate("""() => {
        window.visits=[]
        function observe(){
          const s=debugGame(),a=s.ants[0],f=s.foods[1]
          if(s.stats.delivered>visits.length)visits.push({
            time:s.time,loads:a.haul?.loads??s.lastHaul?.loads,left:f.amount,
            delivered:a.career.delivered,protein:s.protein,repeat:!!a.haul
          })
          if(visits.length<3)requestAnimationFrame(observe)
        }
        observe()
    }""")
    p.mouse.click(point['x'], point['y'])
    p.wait_for_function('debugGame().ants[0].haul?.source===1',timeout=5000)
    expect(p.locator('#status')).to_contain_text('REPEAT')
    expect(p.locator('#status')).not_to_contain_text('Moth')
    photo('repeat')
    if args.speed==4:
        p.keyboard.press('x')
        p.keyboard.press('x')
    expect(p.locator('#speed')).to_have_text(f'{args.speed}×')
    p.wait_for_function("debugGame().ants[0].task==='deposit'")
    expect(p.locator('#status')).to_contain_text('Moth')
    photo('unloading')
    p.wait_for_function('visits.length===3&&!debugGame().ants[0].haul',timeout=180000)
    for loads,row in enumerate(p.evaluate('visits'),1):
        print(row, flush=True)
        assert row['loads']==row['delivered']==row['protein']==loads, row
        assert row['left']==3-loads, row
        if loads<3:
            assert row['repeat'], row
    photo('stored-all')
    done = p.evaluate('debugGame().lastHaul')
    assert done['loads']==3 and done['reason']=='Patch empty', done
    assert not errors, errors
    print('One click, all three moth loads delivered', done, flush=True)


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which('chromium'))
    try:
        check(b.new_page(viewport={'width':1440,'height':900}), origin)
    finally:
        b.close()
