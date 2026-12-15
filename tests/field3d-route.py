"""Switch to perspective midway through a real haul south on the lake margin."""
from earned_tools import show_all
import argparse
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=root/'dist')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
if args.screenshots:args.screenshots.mkdir(exist_ok=True,parents=True)
fixture="""
import {createGame,step,command} from './src/sim.js'
import {campaign,advance} from './src/campaign.js'
import {shorePlan} from './src/shore-plan.js'
import {lakeSeed} from './src/natoma.js'
const s=createGame(lakeSeed,'natoma'),w=campaign(s)
function run(condition){while(s.tick<2200&&!condition()){step(s);advance(w,1/30)}}
command(s,{type:'move',...shorePlan(s).scout})
run(()=>s.foods[10].seen)
command(s,{type:'trail',id:10,points:[]})
command(s,{type:'food',id:10})
run(()=>s.tick===802)
delete w.nodes[0].sim
console.log(JSON.stringify({s,realm:w,muted:true,scents:true}))
"""
save=check_output(['node','--input-type=module','-e',fixture],cwd=root,text=True)
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1280,'height':720},storage_state=storage)
    page.set_default_timeout(90000)
    expect.set_options(timeout=90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(origin+'/',lambda r:r.fulfill(body=(args.dist/'Ants-of-Earth.html').read_bytes(),content_type='text/html'))
    page.goto(origin+'/')
    show_all(page)
    def snap(name):
        if args.screenshots:
            page.screenshot(path=args.screenshots/(name+'.jpg'))
    bar=page.locator('#documentary')
    def hit(key):bar.locator('[data-film="'+key+'"]').click()
    page.keyboard.press('m')
    expect(bar).to_contain_text('Mud ahead')
    canvas=page.locator('#field3d')
    if not canvas.is_visible():hit('mode')
    expect(canvas).to_be_visible()
    before=page.evaluate('JSON.stringify(debugGame())')
    snap('01-fixed')
    hit('trail')
    expect(bar).to_contain_text('Lock north')
    assert page.evaluate('JSON.stringify(debugGame())')==before
    snap('02-trail')
    hit('pause')
    expect(bar).to_contain_text('Mud · 12% speed')
    hit('pause')
    expect(bar).to_contain_text('Paused')
    snap('03-silt')
    # Turn north, back to the last peach, with the sugar still in hand.
    hit('pause')
    page.keyboard.down('w')
    expect(bar).to_contain_text('Trail cam')
    page.wait_for_function('debugGame().ants.find(a=>a.id===debugGame().player).y<636')
    page.keyboard.up('w')
    hit('pause')
    expect(bar).to_contain_text('Paused')
    snap('04-return')
    assert page.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).load')=='sugar'
    hit('mode')
    expect(canvas).to_be_hidden()
    assert not errors,errors
    browser.close()
