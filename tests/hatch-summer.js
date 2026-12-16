// Earn a report from the historical summer, then branch without changing
// any stores, positions, reports, clocks, rival duties or prey populations.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'
import {load,dump} from '../src/save.js'
import {command,step} from '../src/sim.js'
import {advance,site,order} from '../src/campaign.js'
import {groupOrder} from '../src/groups.js'
import {raidFor} from '../src/raids.js'
import windfall from '../src/mechanics/windfall.view.js'
import {recordHistory} from '../src/history.js'
import {carriedReport,recruitOrder} from '../src/recruit.js'
import {searchOrder} from '../src/search.js'
import {hatchOrders,huntHTML,huntOrder} from '../src/prey.js'
import {dist} from '../src/terrain.js'

const {values:{from,save,seen},positionals}=parseArgs({allowPositionals:true,
  options:{from:{type:'string'},save:{type:'string'},seen:{type:'string'}}})
const team=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const stamp=s=>Math.round(s.time*10)/10
function restore(raw){
  const d=load(raw)
  site(d.realm).sim=d.s
  return d
}
function snapshot(d){
  delete site(d.realm).sim
  const raw=dump(d)
  site(d.realm).sim=d.s
  return raw
}
function tick({s,realm}){
  step(s)
  recordHistory(s)
  advance(realm,1/30)
}

function earn(){
  const d=restore(gunzipSync(readFileSync('tests/fixtures/saves/summer-v6.json.gz')))
  const {s}=d
  let orders=false,scout,observed=false
  while(!s.over&&s.tick<5100*30){
    if(s.hunt&&!orders){
      console.log(stamp(s),recruitOrder(s,'gate'),searchOrder(s,'adapt'))
      orders=true
    }
    if(orders&&!scout){
      scout=team(s).filter(a=>a.role==='general'&&a.auto&&!a.load).sort((a,b)=>b.number-a.number)[0]
      if(scout){
        command(s,{type:'role',role:'scout',id:scout.id})
        console.log(stamp(s),'Scout',scout.number)
      }
    }
    tick(d)
    if(s.tick%6)continue
    if(s.tick%9000===0)console.log(stamp(s),'stores',s.sugar,s.protein,'workers',team(s).length,'lost',s.stats.lost)
    if(!s.hunt||!s.recruit)continue
    const clue=huntHTML(s)
    if(!observed&&clue.includes('another hatch possible')){
      console.log(stamp(s),clue.match(/Patch [^<]*/)?.[0])
      if(seen)writeFileSync(seen,snapshot(d))
      observed=true
    }
    if(clue.includes('One insect reported')){
      console.log(stamp(s),clue.match(/One insect reported[^<]*/)?.[0])
      return snapshot(d)
    }
  }
  assert.fail('The summer ended without an observed report')
}

function play(raw,choice){
  const d=restore(raw),{s}=d
  const onset=huntHTML(s).match(/(Patch |One insect reported at #)(\d+)/)
  assert.ok(onset,'Use a local observation or gate report')
  const id=Number(onset[2])-1,f=s.foods[id]
  if(onset[1]==='Patch '){
    assert.ok(['once','retreat'].includes(choice),'Inspect the witness or call her back')
    const holder=team(s).find(a=>carriedReport(s,a)?.includes('possible hatch'))
    assert.ok(holder)
    command(s,{type:'switch',id:holder.id})
  }
  // The two orders use visible map numbers and the original estimate.
  // Neither depends on which fruit, if any, attracted these insects.
  const request=choice.match(/^fruit-(\d+)(?:-leave-(\d+))?(-walk)?(?:-(gate|post))?$/)
  const target=request&&s.foods[Number(request[1])-1]
  const me=request?.[3]&&s.ants.find(a=>a.id===s.player)
  const start=d.realm.time
  let fruit
  if(request){
    assert.ok(target?.seen&&target.kind==='sugar'&&!(target.alarm>s.time))
    fruit={patch:target.id+1,start:target.amount,goal:Number(request[2]||0),picked:[0,0]}
    command(s,{type:'assign',id:target.id})
    assert.equal(s.focus,target.id)
    if(me){
      const key=hatchOrders(s,me,key=>key).match(/inspectFruit:[0-9:.]+/)?.[0]
      assert.ok(key,'Use a known fruit within reach of the reported patch')
      command(s,{type:'checkPrey',key})
      assert.equal(me.task,'move')
      assert.deepEqual(me.target,{x:target.x,y:target.y})
    }
  }
  const due=request||choice.startsWith('due-')?s.recruit.reports[id].restUntil:s.time
  const {delivered,fed,lost}=s.stats,red=s.rival.stats.delivered
  let sent=false,hatched=0,peak=0
  const picked=[0,0],stored=[0,0],events=[]
  const atFruit=a=>!a.inside&&dist(a,target)<180
  while(!s.over&&s.tick<5100*30){
    // On a whole second, a sister at the fruit can see what remains.
    // Restore balance once. Other ants can still finish a trip or return.
    if(me&&!fruit.look&&atFruit(me))fruit.look={at:stamp(s),left:target.amount}
    if(!sent&&fruit?.goal&&!fruit.release&&s.time<due&&s.tick%30===0&&
       s.focus===target.id&&(me?atFruit(me):team(s).some(atFruit))&&target.amount<=fruit.goal){
      fruit.release={at:stamp(s),left:target.amount}
      if(me){
        assert.equal(me.load,null)
        fruit.release.cue=windfall.hint(s,me,d.realm)
        assert.match(hatchOrders(s,me,key=>key),new RegExp(target.amount+' left here'))
      }
      command(s,{type:'assign',id:-1})
      if(me)command(s,{type:'auto'})
    }
    // Wait for an announced raid, then try one response on that warning.
    if(fruit&&!fruit.raid&&s.tick%30===0){
      const raid=raidFor(d.realm)
      if(raid){
        const a=s.ants.find(v=>v.id===s.player)
        fruit.raid={at:stamp(s),cue:windfall.hint(s,a,d.realm)}
        if(request[4]==='gate')fruit.raid.response=groupOrder(s,'gate',raid)
        if(request[4]==='post')fruit.raid.response=order(d.realm,'defend',d.realm.active)
      }
    }
    if(!sent&&s.time>=due){
      const a=s.ants.find(v=>v.id===s.player)
      if(fruit){
        fruit.left=target.amount
        assert.equal(fruit.start,fruit.left+fruit.picked[0]+fruit.picked[1])
      }
      switch(request?'focus':choice.replace(/^due-/,'')){
        case 'rest':break
        case 'harvest':huntOrder(s,'harvest');break
        case 'retreat':command(s,{type:'retreat'});break
        case 'focus':command(s,{type:'assign',id});break
        case 'once':command(s,{type:'food',id});break
        case 'repeat':command(s,{type:'repeat',id});break
        case 'check':{
          const key=hatchOrders(s,a,key=>key).match(/checkPrey:[0-9:.]+/)?.[0]
          assert.ok(key,'The selected worker must have a current offer')
          command(s,{type:'checkPrey',key})
          assert.equal(a.source,id)
          break
        }
        default:assert.fail('Unknown branch '+choice)
      }
      events.push([stamp(s),choice,a.number])
      sent=true
    }
    // Count physical pickups and deposits after the orders have been
    // selected. A successful deposit clears the worker's source.
    const old=f.amount,sugar=s.sugar
    const notes=s.ants.map(a=>[a,a.load,a.career.delivered,a.source])
    tick(d)
    if(s.sugar<sugar-1)events.push([stamp(s),'sugar',s.sugar-sugar])
    peak=Math.max(peak,team(s).filter(a=>a.task==='forage'&&a.source===id).length)
    if(f.amount>old){hatched+=f.amount-old;events.push([stamp(s),'hatch',f.amount-old])}
    for(const [a,was,n,source] of notes){
      const who=(a.rival?'Red ':'')+a.number
      if(!sent&&fruit&&!was&&a.load&&a.source===target.id){
        fruit.picked[+a.rival]++
        events.push([stamp(s),who,'fruit',target.amount])
      }
      if(!was&&a.load&&a.source===id){
        picked[+a.rival]++
        events.push([stamp(s),who,'picked'])
      }
      if(was&&!a.load&&source===id){
        const home=a.career.delivered>n
        if(home)stored[+a.rival]++
        events.push([stamp(s),who,home?'stored':'lost'])
      }
    }
  }
  assert.ok(sent)
  assert.equal(f.amount+picked[0]+picked[1],1+hatched)
  console.log(JSON.stringify({choice,until:stamp(s),hatched,picked,stored,peak,left:f.amount,fruit,
    home:d.realm.log.filter(e=>e.time>start&&e.id===d.realm.active).map(e=>[Math.round(e.time),e.text]),
    stores:[s.sugar,s.protein],loads:s.stats.delivered-delivered,fed:s.stats.fed-fed,lost:s.stats.lost-lost,
    red:s.rival.stats.delivered-red,events}))
}

const raw=from?readFileSync(from):earn()
if(save)writeFileSync(save,raw)
for(const choice of positionals)play(raw,choice)
