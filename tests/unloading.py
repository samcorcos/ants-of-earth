"""A first delivery, a queued dig and a real five-second excavation at 1×."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--screenshots',type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(exist_ok=True, parents=True)


def check(p, base):
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def wait(what):
        p.wait_for_function("""() => {
          const s=debugGame(),a=s.ants.find(b=>b.id===s.player)
          return """ + what + "}", timeout=90000)

    def photo(name):
        if args.screenshots:
            p.screenshot(path=args.screenshots/(name+'.png'))

    # Observe the shipped painter. No resource, clock or input overrides.
    p.add_init_script("""const label=CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText=function(text,...args){
        if(typeof text==='string'&&/^(Unloading|Digging)/.test(text)){
          (window.jobsSeen??=new Set()).add(text)
        }
        return label.call(this,text,...args)
      }""")
    p.goto(base+'/Ants-of-Earth.html')
    wait('s.tick>0')
    expect(p.locator('#speed')).to_have_text('1×')
    p.keyboard.down('Shift')
    p.mouse.click(1195, 236)
    p.keyboard.up('Shift')
    wait("a.task==='deposit' && a.progress>=.12")
    p.keyboard.press('k')
    wait("a.task==='deposit' && a.afterDrop?.type==='dig'")
    expect(p.locator('#status')).to_contain_text('Unloading')
    photo('unloading')
    wait("a.task==='dig' && a.progress>=.16")
    photo('digging')
    start = p.evaluate("""() => {const s=debugGame(),a=s.ants.find(b=>b.id===s.player)
        return [s.time-a.progress*5,s.sugar,s.stats.delivered,s.capacity]}""")
    wait('s.rooms===1')
    result = p.evaluate("""() => {const s=debugGame()
        return [s.history.firsts.dig.time,s.sugar,s.stats.delivered,s.capacity]}""")
    assert abs(result[0]-start[0]-5)<1/30, (start,result)
    assert result[1:] == [start[1]-1,1,start[3]+3], (start,result)
    words = p.evaluate('Array.from(window.jobsSeen)')
    assert any(w.startswith('Unloading sugar') for w in words), words
    assert any(w.startswith('Digging') for w in words), words
    assert not errors, errors
    photo('open')
    print('1× load to queued chamber', start, result, [w for w in words if 'Unloading' in w], flush=True)


with game_origin(root/'dist') as origin, sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'))
    try:
        check(b.new_page(viewport={'width':1440,'height':900}), origin)
    finally:
        b.close()
