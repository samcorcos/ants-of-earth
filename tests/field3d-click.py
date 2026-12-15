from earned_tools import show_all
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright,expect
import sys
import subprocess
m=Path(__file__).resolve().parents[1]
near=subprocess.check_output(["node","--input-type=module","-e", """import {createGame,step,command} from './src/sim.js'
import {advance,campaign} from './src/campaign.js'
const s=createGame(42),w=campaign(s),a=s.ants[0],f=s.foods[0]
command(s,{type:'move',x:f.x-25,y:f.y+74})
while(s.tick<500&&(a.task!=='idle'||a.inside)){step(s);advance(w,1/30)}
if(!f.seen)throw Error("No peach")
delete w.nodes[0].sim

console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""],cwd=m,text=True)

origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':near}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1366,'height':768},storage_state=storage)
    page.set_default_timeout(90000)
    expect.set_options(timeout=90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(origin+'/',lambda r:r.fulfill(body=(m/'dist/Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    page.goto(origin+'/')
    show_all(page)
    def snap(name):
        if len(sys.argv)>1:page.screenshot(path=Path(sys.argv[1])/(name+'.jpg'))
    bar=page.locator('#documentary')
    def hit(key):bar.locator('[data-film="'+key+'"]').click()
    page.keyboard.press('m')
    expect(bar).to_be_visible()
    if not page.locator('#field3d').is_visible():hit('mode')
    expect(page.locator('#field3d')).to_be_visible()
    def wait(test):
        page.wait_for_function('()=>{const s=debugGame(),a=s.ants[0];return '+test+'}')
    def worker():return page.evaluate('debugGame().ants[0]')
    canvas=page.locator('#field3d')
    tip=page.locator('#fieldTip')
    page.mouse.move(816,146)
    expect(tip).to_contain_text('Peach')
    snap('peach')
    page.mouse.click(816,146)
    wait("a.source===0&&a.task==='forage'")
    expect(canvas).to_be_visible()
    page.keyboard.press('z')
    page.mouse.click(416,321)
    wait("a.task==='move'&&a.target.x<1435")
    q1=worker()['target']
    snap('steer')
    page.mouse.wheel(0,420)
    page.evaluate('()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>f(true))))')
    page.mouse.click(416,321)
    q2=worker()['target']
    print('Click',q1,q2,flush=True)
    assert q2['x']<q1['x']-8
    hit('trail')
    page.mouse.click(416,321)
    q3=worker()['target']
    print('Turn',q3,flush=True)
    assert abs(q3['y']-q2['y'])>6
    hit('trail')
    page.mouse.move(416,321)
    page.mouse.wheel(0,-420)
    page.keyboard.press('z')
    page.mouse.move(816,146)
    expect(tip).to_contain_text('Peach')
    def repeat():
        page.keyboard.down('Shift')
        page.mouse.click(816,146)
        page.keyboard.up('Shift')
    repeat()
    wait('a.haul?.source===0')
    expect(tip).to_contain_text('end repeat')
    repeat()
    wait('!a.haul')
    repeat()
    page.keyboard.press('Space')
    wait("a.load==='sugar'")
    page.keyboard.press('Space')
    page.mouse.click(338,263,button='right')
    wait("a.reason.includes('via your marker')&&a.load==='sugar'&&a.haul?.source===0")
    snap('carry')
    page.keyboard.press('x')
    page.keyboard.press('x')
    page.keyboard.press('Space')
    wait("a.inside")
    expect(bar).to_be_visible()
    wait("a.haul?.loads>=1&&!a.inside")
    page.keyboard.press('Space')
    expect(canvas).to_be_visible()
    expect(bar).to_contain_text('1 stored')
    snap('deposit')
    hit('auto')
    wait('!a.haul')
    for key in ('h','e','r','c'):
        page.keyboard.press(key)
        print(key,worker()["task"],"inside",worker()["inside"],flush=True)
        expect(bar).to_be_visible()
    page.keyboard.press('Escape')
    expect(bar).to_be_hidden()
    assert not errors,errors
    print('3D steering, zoom, trail bearing, direct pickup, repeat, detour, delivery, release and exit passed')
