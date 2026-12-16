// node tests/after-summer.js [--seed 42 | --save path.json] [--write path.json] [--end 2130]
// Example: --save tests/fixtures/saves/pantry-race-v6.json.gz --end 1680 --play auto,house,house-wait
// Play Oak through the first heat and fork at minute 30, or replay an earned
// checkpoint on its own clock. A waiting queen needs another sugar delivery.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {advance,site,launch,blocked,campaign,workers} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {load,dump} from '../src/save.js'
import {searchOrder} from '../src/search.js'
import {dist} from '../src/terrain.js'

const {values:args}=parseArgs({options:{
  seed:{type:'string',default:'42'},save:{type:'string'},write:{type:'string'},
  end:{type:'string',default:'2130'},trace:{type:'boolean'},play:{type:'string',default:'auto,fan,adapt,garden,house'}
}})
const now=s=>Math.round(s.time*10)/10
const put=(s,type,data={})=>command(s,{type,...data})
function tick(s,w){
  step(s,1/30)
  recordHistory(s)
  advance(w,1/30)
}
function opening(s){
  let stage=0,scout,next=960
  // Same two clicks as playthrough.py. A controller can react the very next
  // tick. It deliberately does not copy the browser's measured input latency.
  function send(a,id){
    const f=s.foods[id]
    assert.ok(f.seen||!a.inside&&dist(a,f)<530,'Food outside scent range')
    put(s,f.seen?'food':'move',{id,x:f.x,y:f.y,scentId:id})
  }
  return ()=>{
    const a=s.ants.find(b=>b.id===s.player)
    if(!a)return
    const at=s.time+1e-6
    switch(stage){
      case 0:send(a,0);break
      case 1:if(!a.inside||!s.stats.delivered)return;put(s,'exit');break
      case 2:if(a.inside)return;send(a,1);break
      case 3:if(!a.inside||s.stats.delivered<2)return;put(s,'dig');break
      case 4:if(!s.rooms)return;put(s,'auto');break
      case 5:if(at<285)return;put(s,'home');break
      case 6:if(!a.inside||a.load)return;put(s,'dig');break
      case 7:if(s.rooms<2)return;put(s,'auto');break
      case 8:if(at<540)return
        scout=s.ants.find(b=>!b.rival&&b.id!==a.id)?.id
        if(scout!=null){put(s,'role',{id:scout,role:'scout'});put(s,'follow',{id:scout})}
        break
      case 9:if(at<940)return
        if(scout!=null)put(s,'role',{id:scout,role:'general'})
        break
      default:{
        if(at<next||next>=1800)return
        next+=30
        if(s.sugar>=45&&s.focus!==-1)put(s,'assign',{id:-1})
        else if(s.sugar<45&&s.focus===-1){
          const f=s.foods.filter(f=>f.kind==='sugar'&&f.amount&&f.seen).sort((a,b)=>b.amount-a.amount)[0]
          if(f)put(s,'assign',{id:f.id})
        }
        return
      }
    }
    if(args.trace)console.log('step',stage,now(s),s.sugar,a.task)
    stage++
  }
}
function restore(raw){
  const {s,realm:w}=load(raw)
  assert.equal(w.active,'home')
  site(w).sim=s
  return {s,w}
}
function earn(){
  if(args.save){
    const bytes=readFileSync(args.save)
    return (args.save.endsWith('.gz')?gunzipSync(bytes):bytes).toString()
  }
  const s=createGame(Number(args.seed),'oak'),w=campaign(s),play=opening(s)
  while(!s.over&&s.time<1800-1e-6){
    play()
    tick(s,w)
    if(args.trace&&s.tick%1800===0)console.log('opening',now(s),s.sugar,s.protein,s.stats.delivered,s.focus,workers(s))
  }
  delete site(w).sim
  return dump({s,realm:w})
}

function branch(raw,policy){
  const {s,w}=restore(raw)
  const [choice,wait]=policy.split('-')
  const sending=['house','garden'].includes(choice)
  assert.ok(['auto','fan','adapt','house','garden','house-wait','garden-wait'].includes(policy),'Unknown policy '+policy)
  const target=site(w,sending?choice:'garden'),ready=()=>!blocked(w,target)
  let canLaunch=ready()?now(s):null,departed,reason
  const fly=()=>{
    reason=blocked(w,target)
    if(reason)return
    launch(w,target.id,0)
    assert.ok(w.trips.some(t=>t.kind==='found'&&t.to===target.id))
    departed=now(s)
  }
  if(sending&&!wait){
    if(!ready())return {policy,unavailable:blocked(w,target)}
    fly()
  }
  if(['fan','adapt'].includes(policy)){
    searchOrder(s,policy)
    assert.equal(s.searchPolicy,policy)
  }
  let low=s.sugar,empty=0,falls=0,prev=s.stats.delivered,first,firstSweet,found,fruit
  const lost=s.stats.lost,start=prev
  while(!s.over&&s.time<Number(args.end)-1e-6){
    const sugar=s.sugar,fall=s.lastFall
    tick(s,w)
    if(fall!==s.lastFall){
      falls++
      fruit??=s.foods.find(f=>Math.abs(f.fell-s.time)<1.1)
    }
    if(fruit?.seen)found??=now(s)
    low=Math.min(low,s.sugar)
    if(!s.sugar)empty++
    if(s.stats.delivered!==prev){
      first??=now(s)
      if(s.sugar>sugar&&firstSweet==null){
        firstSweet=now(s)
        if(sending&&wait){
          fly()
          low=Math.min(low,s.sugar)
        }
      }
      prev=s.stats.delivered
    }
    if(canLaunch==null&&ready())canLaunch=now(s)
    if(args.trace&&s.tick%450===0)console.log(policy,now(s),s.sugar,s.protein,s.stats.delivered,workers(s),
      s.foods.filter(f=>f.kind==='sugar'&&f.amount&&f.seen).map(f=>[f.id+1,f.amount]),
      s.ants.filter(a=>!a.rival).map(a=>a.load||a.task).join(' '))
  }
  return {policy,at:now(s),low,empty:Math.round(empty/30),falls,first,firstSweet,found,deliveries:prev-start,
    sugar:s.sugar,protein:s.protein,lost:s.stats.lost-lost,workers:workers(s),survived:!s.over,
    wonHeat:!!s.history.won,canLaunch,departed,reason:reason||undefined,
    sites:['garden','house'].map(id=>{
      const n=site(w,id),b=n.sim
      return [id,n.owner,...(n.owner==='us'?[workers(b),b.sugar,b.protein,b.stats.delivered]:[])]
    })}
}

const raw=earn(),{s}=restore(raw)
if(args.write)writeFileSync(args.write,raw)
console.log('Oak',s.seed,now(s),'won',!!s.history.won,'sugar',s.sugar,'protein',s.protein,
  'workers',workers(s),'deliveries',s.stats.delivered,'losses',s.stats.lost)
for(const policy of args.play.split(','))console.log(JSON.stringify(branch(raw,policy)))
