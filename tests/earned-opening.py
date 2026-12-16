"""Play a fresh Oak yard at 1× using ordinary inputs. Write screenshots and observations to a private directory.

Run after npm run build. Repeat with 'sweet' on the previous build and the same seed for a baseline.
No save injection, clock replacement, state writes, or outside accounts.
"""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from time import monotonic

from playwright.sync_api import expect, sync_playwright

from browser_server import game_origin

root=Path(__file__).resolve().parents[1]
parser=ArgumentParser()
parser.add_argument('route',choices=['sweet','turn','walk','moth','teach','chamber','scout','swap'])
parser.add_argument('out',type=Path)
parser.add_argument('--dist',type=Path,default=root/'dist')
parser.add_argument('--seconds',type=int,default=300)
parser.add_argument('--shorten',action='store_true',help='During swap, redirect on the other side of the rock and compare the two trails')
parser.add_argument('--log-only',action='store_true',help='Record every change without waiting on screenshots during timed choices')
args=parser.parse_args()

def play(p,origin):
    began=monotonic()
    key=p.keyboard.press
    errors=[]
    pic=args.out
    pic.mkdir(parents=True,exist_ok=True)
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    p.set_default_timeout(150000)
    p.goto(origin+'/Ants-of-Earth.html')
    expect(p.locator('#speed')).to_have_text('1×')
    p.wait_for_function('debugGame().tick>0')
    # Keep a record every second, and at changes of job and on both sides
    # of the teaching rock. Only observe live state and visible text.
    p.evaluate("""() => {
      const read=()=> {
        const s=debugGame(),own=s.ants.filter(a=>!a.rival)
        return {t:+s.time.toFixed(2),sugar:s.sugar,protein:s.protein,fed:s.stats.fed,
          delivered:s.stats.delivered,rooms:s.rooms,workers:s.issued,
          ants:own.map(a=>[a.number,a.task,a.load,Math.round(a.x),Math.round(a.y),
            a.haul?.source,a.career?.delivered,a.auto,a.reason]),
          red:s.ants.filter(a=>a.rival).map(a=>[a.task,a.reason]),
          hint:document.querySelector('#goal')?.innerText,
          handoff:document.querySelector('#handoff')?.innerText}
      }
      window.samples=[]
      window.readOpening=read
      let lastKey
      const sample=()=>{
        const o=read()
        const key=o.ants.map(([id,job,load,x,y,haul])=>[id,job,load,haul,
           x>1260&&x<1320?Math.round(x/4):null].join(':')).join(',')
        if(lastKey!==key||Math.floor(o.t)!==Math.floor(samples.at(-1)?.t))samples.push(o)
        lastKey=key
        requestAnimationFrame(sample)
      }
      sample()
    }""")
    goal=p.locator('#goal')

    def note(name,capture=True):
        item=p.evaluate('readOpening()')
        print(round(monotonic()-began,1),name,item,flush=True)
        if capture and not args.log_only:p.screenshot(path=pic/(name+'.png'))

    def until(cond):
        p.wait_for_function('() => {const s=debugGame(),a=s.ants[0],b=s.ants.find(x=>!x.rival&&x.number===2); return '+cond+'}',timeout=900000)

    def scent(index,survey=False):
        if survey:key('v')
        coords=p.evaluate('(i)=>worldToScreen(debugGame().foods[i])',index)
        x,y=coords['x'],coords['y']
        assert 0<x<1366 and 0<y<768,coords
        p.mouse.click(x,y)

    def steer(k,condition):
        p.keyboard.down(k)
        try:until(condition)
        finally:p.keyboard.up(k)

    try:
        note('01-start',False)
        if args.route in ['sweet','turn','teach','chamber','scout','swap']:
            until('s.time>=5')
            scent(0)
            until('a.haul?.source===0')
            note('02-sweet',False)
            until('s.stats.delivered>=1')
            note('03-first-delivery',args.route=='sweet')
        if args.route in ['teach','chamber','scout','swap']:
            expect(goal).to_contain_text('Give her the peach run',timeout=30000)
            expect(goal).to_have_attribute('data-act','teachFirst:0')
            goal.click()
            assert p.evaluate('debugGame().firstTrip.repeat && debugGame().ants[0].haul.source===0')
            expect(goal).to_have_attribute('data-act','mealScent:1',timeout=30000)
            note('03-next-scent',not args.shorten)
            if args.shorten:until('!a.inside&&a.x>1335')
            goal.click()
        if args.route=='turn':
            until("document.querySelector('#goal').dataset.act==='teachTurn:0:1'")
            note('03-both')
            goal.click()
            until('s.firstTrip?.source===0 && s.firstTrip.repeat && (a.haul?.source===1 || a.afterDrop?.scentId===1)')
            note('04-turned')
        if args.route!='sweet':
            if args.route=='walk':
                steer('w','a.y<=1018')
                steer('d','a.x>=1434')
                until('s.foods[0].seen')
                note('02-on-foot')
                key('e')
                until('a.load==="sugar"')
                assert p.evaluate('!debugGame().ants[0].haul')
                until('a.career.delivered===1')
                expect(goal).to_have_attribute('data-act','teachFirst:0',timeout=30000)
                note('03-delivered')
                goal.click()
                assert p.evaluate('debugGame().firstTrip.repeat')
                key('e')
                until('!a.inside')
            if args.route not in ['turn','teach','chamber','scout','swap']:scent(1,True)
            until('a.load==="protein"')
            note('04-moth')
            expect(goal).to_have_attribute('data-act','feed')
            goal.click()
            until('a.haul?.feedOnce')
            if args.route in ['chamber','scout','swap']:
                key('k')
                expect(goal).to_contain_text('Chamber queued',timeout=30000)
                assert p.evaluate('debugGame().ants[0].haul.digOnce')
            note('05-queued',args.route!='swap')
            if args.route=='swap':
                expect(goal).to_have_attribute('data-act','swapRuns:1:0',timeout=90000)
                note('05-swap',False)
                goal.dblclick()
                until("s.firstTrip.source===1 && a.haul?.source===0")
                expect(goal).to_have_attribute('data-act','swapRuns:0:1:undo')
                expect(goal).to_contain_text('UNDO SWAP')
                note('05-swapped')
            until('s.stats.fed===1')
            if args.route in ['chamber','scout','swap']:
                assert goal.evaluate("el=>el.classList.contains('underground')")
            note('06-served',args.route!='scout')
            if args.route=='scout':
                until('s.rooms===1')
                expect(goal).to_have_attribute('data-act','opening:early-0-1',timeout=30000)
                note('07-first-chamber',False)
                goal.click()
                until("s.opening?.active && a.role==='scout'")
                note('07-scout',False)
                until("document.querySelector('#goal').dataset.act?.startsWith('opening:bring-')")
                note('07-new-find',False)
                goal.click()
                until('a.haul?.source===17')
                note('07-second-route')
                assert p.evaluate('debugGame().firstTrip.source===0')
            if args.route=='swap':
                until('s.rooms===1')
                assert p.evaluate('debugGame().ants[0].haul?.source===0')
                note('07-after-swap')
                if args.shorten:
                    expect(goal).to_have_attribute('data-act','compareLesson:1',timeout=30000)
                    goal.click()
                    expect(p.locator('#panel .lesson-map')).to_be_visible()
                    size=p.locator('#panel .lesson-map').bounding_box()
                    assert size['height']>=130 and 2.2<size['width']/size['height']<2.4,size
                    note('07-paths')
                    p.locator('[data-act="changeLesson:1:mark"]').click()
                    until('s.foods[1].planned?.points.length===0')
                    p.locator('[data-act="stores"]').first.click()
                    p.locator('#panel [data-act="compareLesson:1"]').click()
                    p.locator('[data-act="changeLesson:1:restore"]').click()
                    until('!s.foods[1].planned&&s.foods[1].line?.length')
                    p.locator('[data-act="stores"]').first.click()
                    p.locator('#panel [data-act="compareLesson:1"]').click()
                    p.locator('[data-act="changeLesson:1:mark"]').click()
                    until('s.foods[1].planned?.points.length===0')
            if args.route=='chamber':
                until('s.rooms===1')
                note('07-dig')
                assert p.evaluate('debugGame().ants[0].haul?.source===1')
                until("!s.foods[1].amount && !a.load && (a.haul?.source===1 && a.haul.loads===3 || s.lastHaul?.worker===1 && s.lastHaul.source===1 && s.lastHaul.loads===3)")
                note('07-all-three-stored')
                assert p.evaluate('debugGame().ants[0].career.dug===1')
            if args.route=='walk':
                until('!a.inside&&!a.load')
                key('k')
                until('s.rooms===1')
                note('07-dig')
                key('e')
                until('!a.inside')
                scent(0,True)
                until('a.haul?.source===0')
            elif args.route=='moth':
                until("!s.foods[1].amount && !a.load && (a.haul?.source===1 && a.haul.loads===3 || s.lastHaul?.worker===1 && s.lastHaul.source===1 && s.lastHaul.loads===3)")
                note('07-third-moth')
                if p.evaluate('debugGame().ants[0].inside'):
                    key('e')
                    until('!a.inside')
                scent(0,True)
                until('a.haul?.source===0')
        if args.seconds>=120:
            until('s.time>=120')
            # In slower openings a third store can land after minute two.
            # Report that moment from the buffered sample, not a late screenshot.
            marker=p.evaluate('samples.find(o=>o.t>=120) || readOpening()')
            print(round(monotonic()-began,1),'08-two-minutes',marker,flush=True)
            if not args.log_only and p.evaluate('debugGame().time')<122:
                p.screenshot(path=pic/'08-two-minutes.png')
        if args.seconds>=180:
            until('s.issued>=2')
            note('09-joined')
        if args.route=='swap' and args.seconds>=225:
            expect(p.locator('#handoff')).to_contain_text('moth run')
            until('b.career.delivered')
            note('10-pupil')
            assert p.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===2).career.firstTrip.source===1')
            if args.shorten:
                assert p.evaluate('samples.filter(o=>o.t>=180&&o.t<=189).every(o=>!o.ants[1]||o.ants[1][3]<=1151)')
            until('b.career.delivered>=2')
        if args.route=='walk' and args.seconds>=205:
            expect(p.locator('#handoff')).to_contain_text('peach run')
            until('b.career.delivered')
            note('10-pupil')
            assert p.evaluate('debugGame().ants.find(a=>!a.rival&&a.number===2).career.firstTrip.source===0')
            # Use the time to go back for Moth if she still needs our help.
            if p.evaluate('debugGame().foods[1].amount && !debugGame().ants[0].load'):
                if p.evaluate('debugGame().ants[0].inside'):
                    key('e')
                    until('!a.inside')
                scent(1,True)
                until('a.haul?.source===1||!s.foods[1].amount')
        until('s.time>='+str(args.seconds))
        note('11-end')
        expect(p.locator('#speed')).to_have_text('1×')
        if args.route=='walk' and args.seconds>=205:
            crossings = p.evaluate('''[1,2].map(n => samples.flatMap(s=>
              s.ants.filter(a=>a[0]===n && !a[2] && !a[6] && Math.abs(a[3]-1290)<32)
              .map(a=>[s.t,a[3],a[4]])).sort((a,b)=>Math.abs(a[1]-1290)-Math.abs(b[1]-1290))[0])''')
            print('Teacher and pupil at the opening rock',crossings,flush=True)
            assert all(pt and pt[2]<1050 for pt in crossings)
            assert abs(crossings[0][2]-crossings[1][2])<8
        assert not errors,errors
    except Exception:
        note('failure')
        raise
    finally:
        (pic/'samples.json').write_text(p.evaluate('JSON.stringify(samples)'))

with game_origin(args.dist) as url, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=90000)
    try:play(browser.new_page(viewport={'width':1366,'height':768}),url)
    finally:browser.close()
