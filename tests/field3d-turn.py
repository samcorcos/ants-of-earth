"""Optional 1× mouse steering audit. Only the presentation clock is controlled.
Observe final pose data in a private build. No instrumentation ships in the game.
"""
from argparse import ArgumentParser
from math import hypot
from pathlib import Path
from shutil import copy, copytree, which
from subprocess import check_output, run
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from earned_tools import show_all

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--source', type=Path, help='Measure an older field3d.js without asserting improved contact')
parser.add_argument('--screens', type=Path)
args = parser.parse_args()

def build(folder):
    for name in ['src', 'web', 'server']:
        copytree(root / name, folder / name)
    for name in ['package.json', 'build.js', 'LICENSE']:
        copy(root / name, folder)
    (folder / 'node_modules').symlink_to(root / 'node_modules', target_is_directory=True)
    field = folder / 'src/field3d.js'
    source = (args.source or field).read_text()
    line = '  worker(r,s,a,false,convoySpot(s,a,at,facing))'
    assert source.count(line) == 1
    field.write_text(source.replace(line, line + '''
  ;(globalThis.samples??=[]).push(r.poses.get(a))'''))
    run(['node', 'build.js'], cwd=folder, check=True)
    return (folder / 'dist/Ants-of-Earth.html').read_bytes()

# Walk the same approach as field3d-click.py and start beside the peach.
fixture = check_output(['node', '--input-type=module', '-e', """
import {createGame,step,command} from './src/sim.js'
import {advance,campaign} from './src/campaign.js'
const s=createGame(42),w=campaign(s),a=s.ants[0],f=s.foods[0]
command(s,{type:'move',x:f.x-25,y:f.y+74})
while(s.tick<500&&(a.task!=='idle'||a.inside)){step(s);advance(w,1/30)}
if(!f.seen)throw Error("No peach")
delete w.nodes[0].sim
console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""], cwd=root, text=True)
origin = 'http://localhost'
storage = {'cookies': [], 'origins': [{'origin': origin, 'localStorage': [
    {'name': 'ants-of-earth.1', 'value': fixture}]}]}

with TemporaryDirectory() as tmp:
    game = build(Path(tmp))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, storage_state=storage)
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(origin + '/', lambda r: r.fulfill(body=game, content_type='text/html'))
    page.add_init_script("""(()=>{
        let t=10,n=0,q=new Map
        window.requestAnimationFrame=f=>{q.set(++n,f);return n}
        window.cancelAnimationFrame=id=>q.delete(id)
        Object.defineProperty(performance,"now",{value:()=>t})
        window.framesAt30=count=>{
          for(let i=0;i<count;i++){
            t+=1000/30
            for(const [id,f] of [...q])if(q.delete(id))f(t)
          }
        }
    })()""")
    page.goto(origin + '/')
    def frames(n):
        page.evaluate('n=>framesAt30(n)', n)
    frames(2)
    show_all(page)
    page.keyboard.press('m')
    frames(4)
    if not page.locator('#field3d').is_visible():
        page.locator('#documentary [data-film="mode"]').evaluate('b=>b.click()')
        frames(4)
    assert page.locator('#field3d').is_visible()
    page.mouse.click(300, 375)
    page.keyboard.press('Space')
    frames(10)
    for x in [1130, 239]:
        page.mouse.click(x, 375)
        assert page.evaluate('x=>{const a=debugGame().ants[0];return a.task==="move" && (x-683)*(a.target.x-a.x)>0}', x)
        for i in range(1, 8):
            frames(1)
            if args.screens and x==1130 and i in (2, 4, 6):
                args.screens.mkdir(exist_ok=True, parents=True)
                page.screenshot(path=args.screens / f'turn-{i}.jpg', quality=91)
        frames(2)
    poses = page.evaluate('samples')
    assert not errors, errors
    browser.close()

slips = []
for old, now in zip(poses, poses[1:]):
    if abs(now['angle']-old['angle']) < .08:
        continue
    for p, q in zip(old['feet'], now['feet']):
        if p['phase'] <= q['phase'] <= .6:
            a, b = p['claw'], q['claw']
            slips.append(hypot(a['x']-b['x'], a['z']-b['z']))
held = sum(d <= .05 for d in slips)
print(f'{held}/{len(slips)} planted, worst {max(slips):.2f}, total movement {sum(slips):.2f}')
if not args.source:
    assert len(slips) >= 24 and held/len(slips) >= .9
