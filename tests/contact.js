// node tests/contact.js [--save /tmp/first-contact.json]
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createGame,step,command} from '../src/sim.js'
import {campaign,advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {contactHTML} from '../src/contact.js'
import {openingOrder} from '../src/opening.js'

export function run(w,seconds){
  const s=site(w).sim
  for(let i=0;i<Math.round(seconds*30)&&!s.over;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

export const choice=s=>contactHTML(s).match(/opening:(track-send-\d+)/)?.[1]

export function earned(mode='crossing',seed=42,stop=Infinity){
  const s=createGame(seed,mode),w=campaign(s)
  // Approach two nearby scents, dig and leave the second worker autonomous.
  for(let i=0;i<30*1350&&!s.over;i++){
    const t=i/30
    if(t===0||t===30){
      const {x,y}=s.foods[t===0?0:1]
      command(s,{type:'move',x,y})
    }
    if(t===6||t===37)command(s,{type:'food',id:t===6?0:1})
    if(t===70||t===300)command(s,{type:'dig'})
    if(t===125||t===360)command(s,{type:'auto'})
    if(t===540)command(s,{type:'role',id:s.ants.find(a=>!a.rival&&a.id!==s.player)?.id,role:'scout'})
    run(w,1/30)
    if(s.time>=stop||s.track?.offer&&choice(s))return w
  }
  throw new Error('No observed Red load with a free witness in '+mode+' '+seed)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const [mode,seed] of [['crossing',69],['crossing',77],['oak',1234],['lean',42]]){
    const base=earned(mode,seed),s=site(base).sim
    const file=process.argv.indexOf('--save')
    if(mode==='crossing'&&seed===77&&file!==-1){
      const realm=earned(mode,seed,s.time-.5),home=site(realm)
      const {sim}=home
      delete home.sim
      writeFileSync(process.argv[file+1],JSON.stringify({s:sim,realm,muted:true,scents:true}))
      if(process.argv.includes('--save-only'))break
    }
    const rows=[]
    for(const delay of [-1,0,4,8,16,20,28,45]){
      const w=structuredClone(base),sim=site(w).sim
      if(delay>0)run(w,delay)
      const action=delay===-1?'track-dismiss':choice(sim)
      const nearby=contactHTML(sim).match(/(\d+) Red nearby/)?.[1]??0
      if(action)openingOrder(sim,action,command)
      let report
      for(let i=Math.max(delay,0);i<90;i++){
        run(w,1)
        report??=sim.track.report
      }
      assert.equal(sim.tick,s.tick+2700)
      rows.push({delay:delay===-1?'pass':delay,nearby,worker:report?.number??'-',
        result:report?.reason??(delay===-1?'pass':action?'expired':'busy'),sugar:sim.sugar,
        deliveries:sim.stats.delivered-s.stats.delivered,
        finds:sim.foods.filter(f=>f.seen&&!s.foods[f.id].seen).length})
    }
    console.log(mode,seed,'first offer',Math.round(s.time),'outcomes after 90 seconds')
    console.table(rows)
  }
}
