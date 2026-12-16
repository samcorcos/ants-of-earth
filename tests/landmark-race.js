// Two new public colonies each time, simulated server time, loopback only.
// Each branch changes one seed approach, leaving the other player's moves alone.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createFrontier} from '../server/index.js'
import {turn as ledge} from '../server/sunrise.js'
import {turn as point} from '../server/natoma.js'
import {workerField} from '../src/shared-field.js'
import {firstLesson} from '../src/founding-plan.js'
import {seedRace,options} from '../src/frontier-flight.js'

async function branch(site,t,delay,via,expected,runs,reaction){
  const tmp=mkdtempSync(join(tmpdir(),'ants-race-'))
  const region=site===28?2:1,turn=region===2?ledge:point
  let clock=0
  const {server}=createFrontier({path:join(tmp,'race.db'),seed:42,now:()=>1000000+clock})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try{
    const upper={to:site},lower={to:site+4},players=[upper,lower]
    async function send(p,at,cmd){
      assert.ok(at>=clock)
      clock=at
      const url=!p.cookie?'join':cmd?'order':'state'
      const headers={'X-Ants-Region':String(region),'Content-Type':'application/json'}
      if(p.cookie)headers.Cookie=p.cookie
      const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+url,{
        headers,method:url==='state'?'GET':'POST',
        body:url==='state'?undefined:JSON.stringify({key:p.key,...cmd})
      })
      const s=await r.json()
      assert.equal(r.status,200,s.error)
      if(!p.cookie)p.cookie=r.headers.get('set-cookie').split(';')[0]
      p.key=s.me.orderKey
      assert.equal(s.tick,at)
      const f=workerField(s,p.to)
      if(f){
        const i=f.sites.indexOf(p.to)
        p.view={i,f,tick:s.tick}
        p.ant=f.workers[i]
      }
      p.site=s.nodes.find(n=>n.id===p.to)
      return s
    }
    const walk=(p,at,{x,y})=>send(p,at,{type:'forage',action:'move',to:p.to,ground:p.view.f.id,x,y})
    for(const p of players){
      const joined=await send(p,0)
      const free=await send(p,0,firstLesson({species:'trail'},joined.me))
      assert.ok(options(free).some(({n})=>n.id===p.to))
      const settled=await send(p,0,{type:'found',to:p.to})
      assert.equal(settled.me.stock,12)
    }
    const seed=upper.view.f.crops[upper.view.i%2+1]
    await walk(upper,t,via?turn:seed)
    const bend=upper.ant.leg.end
    await walk(lower,t+delay,seed)
    if(via){
      assert.equal(seedRace(lower.view),undefined)
      await walk(upper,bend,seed)
    }
    const arrivals=players.map(p=>p.ant.leg.end)
    for(const p of players){
      await send(p,clock)
      const label=seedRace(p.view)
      assert.ok(label,'Two visible seed approaches at '+clock)
      assert.equal(label.includes('Tied approach'),arrivals[0]===arrivals[1])
      assert.ok(label.includes('You in '+(p.ant.leg.end-clock)+'s'))
    }
    // Three seconds after both players see the race, compare breaking
    // off now with an in-flight turn or trying the new crop after a miss.
    let junction
    if(reaction){
      await send(upper,4)
      assert.match(seedRace(upper.view),/You in 2s · Rival in 1s.*Home calls her back/)
      if(reaction==='recall'){
        await send(upper,4,{type:'forage',action:'home',to:site,ground:upper.view.f.id})
      }else if(reaction==='finish'){
        await send(upper,6)
        assert.equal(upper.ant.load,null)
        assert.match(upper.ant.report,/got there first/)
      }
      if(reaction!=='turn'){
        await send(upper,upper.ant.leg.end)
        assert.equal(upper.ant.away,false)
      }
      junction={x:upper.ant.x,y:upper.ant.y}
      await walk(upper,clock,upper.view.f.crops[0])
    }
    const teach=async(p,at)=>{
      await send(p,at)
      assert.equal(seedRace(p.view),undefined)
      const other=p.view.f.workers[p===upper?lower.view.i:upper.view.i]
      for(const key of ['route','steps','queue','report','auto','cohort'])assert.ok(!(key in other))
      if(p.ant.route?.length)await send(p,clock,{type:'forage',action:'teach',to:p.to,ground:p.view.f.id})
    }
    await teach(lower,t+18)
    await teach(upper,reaction?38:t+18)
    const initial=players.map(p=>p.ant.earned)
    const route=upper.ant.route
    const ready=Math.max(t+95,120)
    for(const p of players){
      const s=await send(p,ready)
      if(!p.ant.runs){
        assert.equal(s.me.skill?.roads,undefined)
        continue
      }
      assert.equal(s.me.skill.roads.from,p.to)
      const before=p.site.guard
      const paid=await send(p,ready,{type:'rear',to:p.to,source:'mixed'})
      assert.equal(paid.me.stock,s.me.stock-8)
      assert.equal(p.site.guard,before-2)
      assert.equal(p.site.family.brood.generation,1)
      const other=await send(p===upper?lower:upper,ready)
      assert.equal(other.nodes.find(n=>n.id===p.to).family,undefined)
    }
    const automatic=players.map(p=>p.ant.runs||0)
    console.log(JSON.stringify({site,t,delay,via,arrivals,delivered:initial,automatic,reaction,route}))
    assert.deepEqual(initial,expected)
    assert.deepEqual(automatic,runs)
    if(reaction){
      const turn=reaction==='turn'
      assert.equal(route.length,turn?2:1)
      if(turn)assert.deepEqual(route[0],junction)
    }
  }finally{
    const done=once(server,'close')
    server.close()
    await done
    rmSync(tmp,{recursive:true,force:true})
  }
}

const A=[1,0],B=[0,1],neither=[0,0]
for(const reaction of ['recall','finish','turn']){
  await branch(15,0,1,false,[5,1],[reaction==='turn'?0:1,2],reaction)
}
for(const [site,t,delay,straight,bent] of [
  [15,0,1,[B,[0,2]],[A,[2,0]]],
  [15,45,1,[A,A],[B,B]],
  [28,60,2,[neither,neither],[A,A]],
  [28,120,2,[A,A],[B,B]],
  [28,60,3,[neither,neither],[A,A]],
  [28,120,3,[A,A],[A,A]]
]){
  await branch(site,t,delay,false,...straight)
  await branch(site,t,delay,true,...bent)
}
