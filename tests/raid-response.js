// Optional continuation of the Pantry turning point. All decisions use a
// visible warning, the selected Red site or the nest we actually visit.
import assert from 'node:assert/strict'
import {launch,order,site,visit,workers} from '../src/campaign.js'
import {muster} from '../src/foray.js'
import {raidFor,timeLeft} from '../src/raids.js'
import {expeditionHTML} from '../src/expedition.js'
import {dist} from '../src/terrain.js'
import {command} from '../src/sim.js'

export function raidResponse(w,r,mode,divert){
  assert.ok(['pantry','reserve','oak','supply','late'].includes(mode))
  assert.ok(!divert||mode==='supply'&&['first','repeat'].includes(divert))
  const lane=site(w),oak=site(w,'home'),rose=site(w,'garden'),start=w.time
  assert.equal(lane.id,'house')
  const result=r.counter={mode,divert,lowest:oak.sim.sugar}
  const act=(t,...a)=>r.actions.push([t,...a])
  const move=id=>assert.ok(visit(w,id))
  let guards,sent,queen,turned

  function advice(){
    const html=expeditionHTML(w,rose.id,'',['',''])
    return html.match(/(?:Check Oak Hollow|A win can keep Red|Red reaches Oak Hollow|The raid at Oak Hollow)[^<]+/)?.[0]
  }
  function counter(t,raid){
    const local=mode==='oak'||mode==='supply'
    if(!result.warning){
      result.warning={t,strength:muster(lane).power,sugar:lane.sim.sugar,protein:lane.sim.protein,advice:advice()}
    }
    // Let the older raid win a tied arrival in the late control.
    if(mode==='late'&&timeLeft(raid)>22)return
    if(local)move(oak.id)
    const source=site(w),{power,reason,party}=muster(source)
    const add=Math.max(0,rose.defense-power),price=5+4*add
    if(!reason&&(!add||local&&add+source.defense<=3)&&source.sim.sugar>=price){
      const before=source.sim.sugar
      for(let i=0;i<add;i++)act(t,order(w,'defend',source.id))
      result.dispatch={t,price,workers:party.map(b=>b.number),advice:advice()}
      act(t,order(w,'raid',rose.id))
      assert.equal(before-source.sim.sugar,price)
      sent=true
    }
    if(local)move(lane.id)
    if(sent&&mode==='supply')act(t,order(w,'supply',oak.id))
  }
  function redirect(t){
    const seen=divert==='first'?'Red spotted Worker':'Two fruit runs exposed'
    if(!w.log.some(e=>e.id===oak.id&&e.time>start&&e.text.includes(seen)))return
    move(oak.id)
    const s=oak.sim
    const other=s.foods.filter(f=>f.seen&&f.amount&&f.kind==='protein'&&!f.heavy&&!(f.alarm>s.time))
      .sort((a,b)=>dist(s.home,a)-dist(s.home,b))[0]
    if(other){
      command(s,{type:'assign',id:other.id})
      assert.equal(s.focus,other.id)
      act(t,'divert at Oak',other.name,other.id+1)
    }
    turned=true
    move(lane.id)
  }
  return {
    review(t){
      const raid=raidFor(w,oak.id)
      if(!sent&&raid?.from===rose.id&&rose.owner==='red')counter(t,raid)
      if(sent&&!queen&&rose.owner==='wild'){
        move(oak.id)
        act(t,launch(w,rose.id,0))
        move(lane.id)
        queen=true
      }
      if(sent&&guards&&!lane.sim.outgoing){
        for(const a of guards)if(lane.sim.ants.includes(a)){
          command(lane.sim,{type:'role',id:a.id,role:'general'})
          act(t,'release guard',a.number)
        }
        guards=null
      }
      if(divert&&!turned)redirect(t)
      result.lowest=Math.min(result.lowest,oak.sim.sugar)
    },
    focus(t,f){
      // Pay for keeping the current party off the first two-worker lift.
      if(mode!=='reserve'||guards||sent||!f?.heavy||rose.owner!=='red')return
      guards=muster(lane).party.filter(a=>a.role==='general')
      for(const a of guards){
        command(lane.sim,{type:'role',id:a.id,role:'guard'})
        assert.equal(a.role,'guard')
        act(t,'guard',a.number)
      }
    },
    finish(){
      const h=oak.sim
      result.oak={sugar:h.sugar,protein:h.protein,workers:workers(h),posts:oak.defense}
      result.rose={owner:rose.owner,workers:rose.sim&&workers(rose.sim),meals:rose.sim?.stats.fed}
      result.log=w.log.filter(e=>e.time>start&&(e.id===oak.id||e.id===rose.id))
        .map(e=>[Math.round(e.time-start),e.text])
    }
  }
}
