"""Fresh oak at 1× for two minutes, then 4× through 02's return."""
from pathlib import Path
from shutil import which
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright,expect
from browser_server import game_origin

parser=ArgumentParser(description=__doc__)
parser.add_argument('folder',type=Path)
parser.add_argument('decision',choices=['fruit','brood','east','ration'],default='fruit',nargs='?')
args=parser.parse_args()
args.folder.mkdir(exist_ok=True,parents=True)
arm=args.decision

with game_origin(Path(__file__).resolve().parents[1]/'dist') as origin,sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),timeout=90000)
    p=b.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(180000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    # Track the position of actually drawn badges, never read the map to find them.
    p.add_init_script('''window.chips={}
      const draw=CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
        if(this.canvas.id==='game'){
          if(text==='Nest')window.chips={}
          const pt=new DOMPoint(x,y).matrixTransform(this.getTransform())
          const label=text==='Savory scent'&&pt.x/devicePixelRatio<innerWidth/2?'northwest':text
          chips[label]=[pt.x/devicePixelRatio,pt.y/devicePixelRatio]
        }
        return draw.call(this,text,x,y,...rest)
      }''')
    p.goto(origin+'/web/')
    goal=p.locator('#goal')
    def until(expr):
        p.wait_for_function('()=>{let s=debugGame(),a=s.ants[0],g=document.getElementById("goal");return '+expr+'}')
    def shot(stage):
        print(arm,stage,p.evaluate('''()=>{
          const s=debugGame()
          return [+s.time.toFixed(2),s.sugar,s.protein,s.stats.fed,document.getElementById("goal").dataset.act]
        }'''),flush=True)
        p.screenshot(path=args.folder/(arm+'-'+stage+'.png'))
    def click(label):
        point=p.evaluate('label=>chips[label]',label)
        assert point and p.evaluate('([x,y])=>document.elementFromPoint(x,y).id==="game"',point)
        p.mouse.click(*point)
    try:
        until("s.time>=2.9&&!!chips.northwest")
        expect(p.locator('#speed')).to_contain_text('1×')
        click('northwest')
        until("a.load==='protein'&&g.dataset.act==='feed'")
        p.keyboard.press('n')
        until('a.haul?.feedOnce')
        p.keyboard.press('k')
        until('a.haul?.digOnce')
        shot('queued')
        until('s.rooms>=1&&a.haul?.loads>=1')
        if arm=='brood':
            p.locator('#stores [data-act="stores"]').nth(2).click()
            p.locator('#panel [data-act="errand:1:repeat"]').click()
            until('s.firstTrip?.source===1&&a.haul?.source===1')
        else:
            until("g.dataset.act?.startsWith('passMoth:')||s.time>=60")
            shot('offer')
            assert goal.get_attribute('data-act').startswith('passMoth:')
            goal.click()
            until("s.firstTrip?.source===1&&a.haul?.source===0")
            until("g.dataset.act==='teachMeals:1:on'||s.time>=85")
            shot('meal')
            assert goal.get_attribute('data-act')=='teachMeals:1:on'
            goal.click()
            until('s.firstTrip?.meals')
        if arm in ('east','ration'):
            until("a.load==='sugar'&&a.haul?.source===0&&a.haul?.loads===1&&!a.inside&&!!chips['Sweet scent']||s.time>99")
            p.keyboard.press('Space')
            expect(p.locator('#pauseLabel')).to_be_visible()
            expect(goal).to_contain_text('Click a sweet scent')
            shot('second')
            if arm=='east':
                for key in ['q','Tab','Escape']:
                    p.keyboard.press(key)
                    expect(goal).to_contain_text('01 stores this load first.')
                    p.keyboard.press(key)
                    expect(goal).to_contain_text('Click a sweet scent')
                assert not p.evaluate('debugGame().foods[17].seen')
            assert p.evaluate("chips['Sweet scent']?.[0]>innerWidth/2")
            click('Sweet scent')
            until("a.afterDrop?.scentId===17&&a.load==='sugar'&&a.source===0")
            shot('choice')
            p.keyboard.press('Space')
        if arm=='ration':
            until("a.source===17&&a.load==='sugar'&&a.task==='home'")
            p.keyboard.press('o')
            once=p.locator('#panel [data-act="go:1"]')
            expect(once).to_be_visible()
            expect(p.locator('#panel .orderCost')).to_contain_text('one trip after unloading')
            shot('once')
            once.click()
            until("a.afterDrop?.scentId===1&&!a.afterDrop.repeat&&a.source===17&&!!a.load")
            until("a.source===1&&a.load==='protein'")
            p.keyboard.press('Space')
            p.keyboard.press('v')
            until("Object.keys(chips).some(t=>t.startsWith('Plum ·'))")
            shot('survey')
            click(p.evaluate("Object.keys(chips).find(t=>t.startsWith('Plum ·'))"))
            until("a.afterDrop?.scentId===17&&a.afterDrop.repeat&&a.load==='protein'")
            p.keyboard.press('Space')
        until('s.time>=120')
        expect(p.locator('#speed')).to_contain_text('1×')
        shot('120')
        if arm=='ration':
            until("s.larvae&&s.protein&&a.haul?.source===17")
            p.keyboard.press('n')
            until('a.haul?.feedOnce||a.task==="feed"||a.job==="feed"')
            shot('feed')
        p.keyboard.press('x')
        p.keyboard.press('x')
        expect(p.locator('#speed')).to_contain_text('4×')
        if arm=='east':
            until("s.border.ours?.strength===3||s.time>=197")
            shot('marks')
            assert p.evaluate('debugGame().border.ours?.strength===3')
        until('s.time>=215')
        p.keyboard.press('Space')
        shot('sister')
        result=p.evaluate('''()=>{
          const s=debugGame(),b=s.ants.find(a=>a.number===2&&!a.rival)
          return {second:b.career.firstTrip,fed:b.career.fed,meal:s.stats.fed,nurses:s.brood.flatMap(q=>q.nurses?.map(n=>n.number)||[])}
        }''')
        print(arm,result,flush=True)
        if arm=='brood':assert result['second']['source']!=1 and not result['fed']
        else:
            assert result['second']['source']==1 and result['second']['load']=='protein'
            if arm=='ration':
                assert result['fed']==0 and result['nurses'].count(1)==2
                p.keyboard.press('Space')
                until('s.issued>=4||s.time>=470')
                p.keyboard.press('o')
                p.locator('#panel [data-act="site:house"]').first.click()
                fly=p.locator('#panel [data-act="flyPass"]')
                expect(fly).to_be_visible()
                shot('flight')
                stocks='[debugGame().sugar,debugGame().protein]'
                sugar,protein=p.evaluate(stocks)
                fly.click()
                assert p.evaluate(stocks)==[sugar-10,protein-2]
                assert p.evaluate("debugWorld().trips.some(t=>t.kind==='found'&&t.to==='house'&&t.duration===26)")
                p.keyboard.press('Escape')
                until("debugWorld().nodes.find(n=>n.id==='house').owner==='us'||s.time>=500")
                p.keyboard.press('Space')
                assert p.evaluate("debugWorld().nodes.find(n=>n.id==='house').owner==='us'")
                shot('landed')
            else:assert result['fed']==1 and 2 in result['nurses']
        assert not errors,errors
    except Exception:
        print(p.evaluate("({chips,ant:debugGame().ants[0].task,load:debugGame().ants[0].load,after:debugGame().ants[0].afterDrop})"),flush=True)
        shot('failure')
        raise
    finally:
        b.close()
