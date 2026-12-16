// Continue ordinary Three plums controls after the opening +56s.
// Run node tests/heat-party.js --queens. Review once a second through +240s.
import assert from 'node:assert/strict'
import {load} from '../src/save.js'
import {advance,site,blocked,cost,order,launch,workers} from '../src/campaign.js'
import {muster} from '../src/foray.js'
import {recordHistory} from '../src/history.js'
import {step} from '../src/sim.js'

export function compareQueens(raw){
  const until=240
  for(const policy of ['small','small-cool','full','wait','late']){
    const {s,realm:w}=load(raw)
    const home=site(w),rose=site(w,'garden'),start=w.time-56
    home.sim=s
    let sent=0,queen=false
    const r={policy,actions:[],floor:s.sugar}
    for(let t=56;t<until;t++){
      const hot=s.history.holding
      const early=policy==='small'||policy==='small-cool'
      const late=policy==='late'
      const when=policy==='wait'?!hot:late?t>=68:true
      // Pay for just enough posts to match the visible defense. A late
      // miss gets one more try after the first party returns.
      if(when&&sent<(late?2:1)&&!s.outgoing&&rose.owner==='red'){
        const team=muster(home)
        const hold=(early||late)&&team.smaller
        const selected=hold||team
        const add=Math.max(0,rose.defense-selected.power)
        const price=5+4*add
        if(!team.reason&&add+home.defense<=3&&s.sugar>=price&&(!late||!hot||s.sugar-price>=3)){
          const before=s.sugar
          for(let i=0;i<add;i++)order(w,'defend',home.id)
          const message=order(w,'raid',rose.id,hold?'hold':undefined)
          assert.match(message,/contesting/)
          assert.equal(s.sugar,before-price)
          r.actions.push([t,before,add,message,s.sugar])
          sent++
        }
      }
      if(!queen&&!blocked(w,rose)){
        r.affordable??=t
        if(!hot||policy!=='small-cool'&&!late){
          const before=s.sugar,price=cost(rose).sugar
          const message=launch(w,rose.id,0)
          assert.equal(s.sugar,before-price)
          r.actions.push([t,before,message,s.sugar])
          queen=true
        }
      }
      for(let i=0;i<30;i++){
        step(s)
        recordHistory(s)
        advance(w,1/30)
        r.floor=Math.min(r.floor,s.sugar)
        if(rose.sim&&workers(rose.sim)>0)r.first??=Math.round((t+(i+1)/30)*30)/30
      }
    }
    const h=s.history,first=h.firsts.setback
    const a=rose.sim
    console.log(JSON.stringify({...r,end:until,won:h.won,lost:first&&[Math.round((first.time-start)*30)/30,first.text],
      home:{sugar:s.sugar,protein:s.protein,workers:workers(s),posts:home.defense,deliveries:s.stats.delivered,lost:s.stats.lost},
      rose:{owner:rose.owner,defense:rose.defense,workers:a&&workers(a),sugar:a?.sugar,protein:a?.protein,meals:a?.stats.fed,deliveries:a?.stats.delivered},
      log:w.log.filter(e=>e.id==='garden'&&e.time>=start).map(e=>[Math.round(e.time-start),e.text])}))
  }
}
