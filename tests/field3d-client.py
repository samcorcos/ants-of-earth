"""Follow a real autonomous crossing through the bundled game. Exercise the
same view without WebGL on a phone. Timings are diagnostics, not thresholds.
"""
import argparse
from pathlib import Path
from shutil import which
from statistics import median, mean
from subprocess import check_output
from time import perf_counter

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
ORIGIN='http://localhost'
# Walk to a distant scent and return. Let the pupa emerge, then assign
# carriers to the straddling fruit source and save as #02 nears the slab.
SCRIPT="""
import {createGame,step,command} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {recordHistory} from './src/history.js'
const s=createGame(42,'crossing'),w=campaign(s)
command(s,{type:'move',...s.foods[12]})
while(s.tick<193*30){
  if(s.tick===30*30)command(s,{type:'move',...s.home})
  if(s.tick===180*30)command(s,{type:'assign',id:12})
  step(s);advance(w,1/30);recordHistory(s)
}
delete w.nodes[0].sim
console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""

# Stop where the two couriers are within two world units of one another.
PASS=SCRIPT.replace('delete w.nodes[0].sim',"""
const b=s.ants.find(a=>!a.rival&&a.number===2)
command(s,{type:'follow',id:b.id})
while(s.tick<6091){step(s);advance(w,1/30);recordHistory(s)}
const a=s.ants.find(a=>!a.rival&&a.number===1)
if(Math.hypot(a.x-b.x,a.y-b.y)>2||b.load!=='sugar')throw Error('Missed crossing')
delete w.nodes[0].sim
""")

def check(pw,build,folder,gl,passing=False):
    args=['--enable-unsafe-swiftshader'] if gl else ['--disable-webgl']
    browser=pw.chromium.launch(executable_path=which('chromium'),args=args)
    save=check_output(['node','--input-type=module','-e',PASS if passing else SCRIPT],cwd=ROOT,text=True)
    storage={'cookies':[],'origins':[{'origin':ORIGIN,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
    page=browser.new_page(viewport={'width':1280,'height':720} if gl else {'width':390,'height':844},
                          storage_state=storage,has_touch=True,is_mobile=not gl)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(ORIGIN+'/',lambda r:r.fulfill(body=build,content_type='text/html'))
    page.goto(ORIGIN+'/',timeout=90000)
    page.set_default_timeout(45000)
    bar=page.locator('#documentary')
    canvas=page.locator('#field3d')
    def snap(label):
        if folder:
            page.screenshot(path=folder/(('field-' if gl else 'phone-')+label+'.png'))
    def film(key):
        bar.locator('[data-film="'+key+'"]').tap()
    def current():
        return page.evaluate('debugGame().ants.find(a=>a.id===debugGame().player)')
    page.locator('#clock [data-act="menu"]').tap()
    start=perf_counter()
    page.locator('[data-act="lens"]').tap()
    expect(bar).to_be_visible()
    print('Macro entry incl. tap',round(1000*(perf_counter()-start)),'ms',flush=True)
    if not gl:
        expect(canvas).to_be_hidden()
    if passing:
        if not canvas.is_visible():
            film('mode')
        expect(canvas).to_be_visible(timeout=45000)
        expect(bar).to_contain_text('Worker 02')
        snap('passing')
        assert current()['load']=='sugar'
        assert not errors,errors
        browser.close()
        return
    film('next')
    expect(bar).to_contain_text('Worker 02')
    assert current()['auto'] and current()['task']=='forage'
    snap('auto')
    start=perf_counter()
    if not canvas.is_visible():
        film('mode')
    if gl:
        expect(canvas).to_be_visible(timeout=45000)
        print('3D entry incl. tap',round(1000*(perf_counter()-start)),'ms',flush=True)
        assert canvas.evaluate('c=>c.width>=1000')
    else:
        expect(bar.locator('[data-film=mode]')).to_be_disabled()
        expect(canvas).to_be_hidden()
    snap('crossing')
    page.evaluate("""()=>{window.periods=[];let last;
        function watch(now){if(last)periods.push(now-last);last=now;requestAnimationFrame(watch)}
        requestAnimationFrame(watch)}""")
    film('pause')
    page.wait_for_function('debugGame().ants.some(a=>a.number===2&&!a.rival&&a.load==="sugar")')
    expect(bar).to_contain_text('Carrying sugar')
    snap('carrying')
    page.wait_for_function('debugGame().time>202')
    frames=page.evaluate('periods.slice(2)')
    assert frames
    print('Live crossing',round(1000/mean(frames),1),'fps, median',round(median(frames),1),'ms, samples',len(frames),flush=True)
    film('pause')
    snap('still')
    assert current()['auto'] and current()['load']=='sugar'
    if gl:
        film('mode')
        expect(canvas).to_be_hidden()
    start=perf_counter()
    film('back')
    expect(bar).to_be_hidden()
    print('Return incl. tap',round(1000*(perf_counter()-start)),'ms',flush=True)
    assert current()['auto'] and current()['load']=='sugar'
    for _ in range(2):
        page.locator('#speed').tap()
    page.locator('#pause').tap()
    page.wait_for_function('debugGame().ants.find(a=>a.id===debugGame().player).career.delivered>0')
    assert not errors,errors
    print('Software 3D' if gl else 'No WebGL','selected, crossed, picked up, returned, delivered.',flush=True)
    browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--dist',type=Path,default=ROOT/'dist')
    parser.add_argument('--passing',action='store_true',help='Capture the fixed crossing at tick 6091')
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(exist_ok=True,parents=True)
    build=(args.dist/'Ants-of-Earth.html').read_bytes()
    with sync_playwright() as pw:
        for gl in ([True] if args.passing else [True,False]):
            check(pw,build,args.screenshots,gl,args.passing)
