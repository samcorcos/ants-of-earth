// One fresh colony per decision. Use the same commands and clocks as the client.
import assert from 'node:assert/strict'
import {createGame,command,step} from '../src/sim.js'
import {campaign,site,advance,launch,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {chooseTrip} from '../src/first-trip.js'
import {teachMeals,mealLesson} from '../src/meal-lesson.js'
import {scoutGoal,openingOrder} from '../src/opening.js'
import {trailPermit} from '../src/border.js'
import {dist} from '../src/terrain.js'
import {observe,passGoal,passOrder} from '../src/moth-pass.js'

const plans=['brood','fruit','skip','mark','scout','bring','east','plum','ration','keep','swap','swap2','wait','waitFeed']
function run(plan){
  assert.ok(plans.includes(plan))
  const s=createGame(42),w=campaign(s),n=site(w),a=s.ants[0]
  const [peach,moth]=s.foods,plum=s.foods[s.border.food]
  const send=(type,args={})=>command(s,{type,...args})
  const click=f=>{
    assert.ok(!a.inside&&dist(a,f)<530)
    send('move',{x:f.x,y:f.y,scentId:f.id,repeat:true,queue:!!a.load})
  }
  const scout=key=>{
    const [, ,action]=scoutGoal(s,a)
    assert.ok(action.startsWith('opening:'+key))
    openingOrder(s,action.slice(8),command)
  }
  const mark=f=>{
    assert.ok(s.rooms&&f.seen&&f.amount)
    send('trail',{id:f.id,points:[]})
    assert.ok(f.planned)
  }
  // In each of these runs mark the three trails as they become available.
  const turns={
    keep:[92.1],
    swap:[92.1,114.4,138.17,160.47],
    swap2:[74.43,96.73,120.5,142.8,166.57]
  }[plan]
  const wait=plan==='wait'||plan==='waitFeed',brood=wait||plan==='brood'
  const result={plan}
  for(let tick=0;tick<=600*30;tick++){
    const time=+(tick/30).toFixed(2)
    if(time===3)click(moth)
    if(time===12)send('feed',{queue:true,resume:true})
    if(time===14)send('dig',{queue:true})
    if(time===18)observe(s,a,peach)
    if(time===43.37){
      const key=passGoal(s,n,a,true)?.[2]
      assert.equal(key,'passMoth:1:0')
      if(brood)chooseTrip(s,1,true)
      else passOrder(s,n,a,true,key,send)
      assert.equal(s.firstTrip?.source,1)
      assert.equal(a.haul?.source,brood?1:0)
    }
    if(time===46&&turns)mark(moth)
    if(time===54.3&&(turns||plan==='mark'))mark(peach)
    if(wait&&time===61){
      assert.equal(a.load,'protein')
      assert.equal(moth.amount,1)
      click(peach)
      assert.equal(a.afterDrop.scentId,peach.id)
    }
    if(time===(wait?75:54.8)&&plan!=='brood'&&plan!=='skip'){
      assert.ok(peach.seen)
      teachMeals(s,n,mealLesson(s,n,a)[2])
      assert.ok(s.firstTrip.meals)
    }
    if(time===67.9&&(plan==='scout'||plan==='bring'))scout('early-')
    if(time===80.6&&plan==='bring')scout('bring-')
    if(turns?.includes(time)){
      assert.equal(a.load,'sugar')
      const next=a.source===peach.id?plum:peach
      click(next)
      assert.equal(a.afterDrop.scentId,next.id)
    }
    if(turns&&time===(plan==='swap2'?93.63:111.23))mark(plum)
    if(time===(wait?96:74.57)&&(wait||['east','plum','ration'].includes(plan))){
      assert.equal(a.haul.loads,1)
      assert.equal(a.source,peach.id)
      assert.equal(a.load,'sugar')
      assert.equal(plum.seen,false)
      click(plum)
      assert.equal(a.afterDrop.scentId,plum.id)
      assert.equal(a.load,'sugar')
    }
    if(time===93.6&&plan==='plum')mark(plum)
    if(plan==='ration'){
      // In Orders, Send me to Moth once. In Survey, click the known Plum.
      const after=(from,to,repeat)=>{
        assert.equal(a.source,from.id)
        assert.ok(a.load&&to.seen&&to.amount)
        send('move',{x:to.x,y:to.y,scentId:to.id,repeat,queue:true})
        assert.equal(a.afterDrop.scentId,to.id)
      }
      if(time===101.33)after(plum,moth,false)
      if(time===121.37)after(moth,plum,true)
    }
    if(time===156&&(plan==='ration'||plan==='waitFeed')){
      assert.ok(s.larvae&&s.protein)
      send('feed',{queue:true})
      assert.ok(a.haul?.feedOnce||a.job==='feed')
    }
    const sister=s.ants.find(x=>!x.rival&&x.number===2)
    if(!moth.amount)result.empty??=time
    if(tick===3600||tick===5400)result['pantry'+time]=[s.sugar,s.protein]
    if(time===180){
      assert.equal(sister?.haul?.source,plan==='brood'?undefined:1)
      result.block=s.firstTrip?.blocked
    }
    if(plum.seen)result.found??=time
    if(s.border.ours?.strength===3)result.report??=time
    if(s.stats.fed===2)result.meal??=time
    if(sister?.career.firstTrip)result.sister??=[time,sister.career.firstTrip.patch]
    if(sister?.career.fed)result.sisterFed??=time
    if(trailPermit(w)&&!result.flight){
      result.flight=[time,workers(s),s.sugar,s.protein]
      assert.match(launch(w,'house',2,true),/Pantry Lane/)
    }
    if(site(w,'house').owner==='us')result.settled??=time
    if(time===600){
      result.lastReport=s.border.ours?.strength??0
      return result
    }
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

for(const plan of process.argv.length>2?process.argv.slice(2):plans)console.log(JSON.stringify(run(plan)))
