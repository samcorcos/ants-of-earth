// node tests/arrival-place.js DIR [wait,7,9,7-call,9-call,9-dig] [seconds]
// Other routes: 7-rose,9-rose,7-plum,9-plum,7-dig,9-dig
// Start from the late free invitation branch saved by arrival-growth.js.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {restore,run,snapshot} from './cultivar-run.js'
import {order,site,visit,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {unlocks} from '../src/unlocks.js'
import {freeSpaces,readiness} from '../src/migration.js'
import {expeditionHTML} from '../src/expedition.js'
import {eggWindow} from '../src/brood.js'
import {ordersHTML} from '../src/orders.js'
import {inspectorHTML} from '../src/roles.js'
import {helpResponder} from '../src/staffing.js'
import {workerSeconds} from '../src/economy.js'
import {sugarHTML} from '../src/sugar.js'

const [,,dir,plans='wait,7,9,7-call,9-call,9-dig',seconds='140']=process.argv
const raw=readFileSync(join(dir,'grown-shade-later-3.json'))
const at=s=>Math.round(s.time*10)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.brood.length,s.stats.fed,s.stats.delivered]
const button=(key,label)=>'<button data-act="'+key+'">'+label+'</button>'
const atlas=w=>expeditionHTML(w,'home','','',false,unlocks(site(w).sim,w))
const local=(s,k)=>s.ants.find(a=>!a.rival&&a.number===k)
const arrival=s=>s.ants.find(a=>!a.rival&&a.origin==='Rose Garden')
const reception=new Map()

function test(plan){
  const w=restore(raw),rose=site(w),home=site(w,'home'),s=rose.sim,h=home.sim
  const wait=plan==='wait',num=wait?9:Number(plan.split('-')[0])
  const dig=plan.endsWith('-dig')
  const both=plan.endsWith('-rose'),fruit=plan.endsWith('-plum')
  const a=local(s,num),large=num===9,c=a.career,paid=c.delivered
  const keep=local(s,large?7:9),nBefore=keep.career.delivered
  const end=s.tick+Math.round(30*Number(seconds))
  const before=s.sugar,pre=stock(h),seen=atlas(w)
  const r={plan,initial:[stock(s),pre],due:eggWindow(h).tip,upkeep:[[],[]]}
  assert.equal(s.tick,500*30+1)
  assert.equal(freeSpaces(h),1)
  assert.equal(eggWindow(h).free,1)
  assert.equal(readiness(rose,home,1),'')
  assert.ok(seen.includes('Move 1 reserves the last place now. '+r.due))
  for(const k of [7,9])assert.ok(seen.includes('data-act="chooseMigrant:home:'+local(s,k).id+'"'))
  const offer=seen.split('data-act="chooseMigrant:home:'+a.id+'"')[1].split('</button>')[0]
  r.offer=offer.replace(/<[^>]+>/g,' ').replace(/^[^>]*>/,'')
  assert.ok(r.offer.includes('Send #'+num+' · '+(large?'solo beetle lifts':'general')))
  assert.ok(r.offer.includes(large?'+26% sugar there':'+4% sugar there'))
  assert.equal(c.frame.size,Number(large))
  assert.ok(c.brood==='local'&&c.nurses.length)
  const key=()=>order(w,'chooseMigrant','home',a.id)
  if(!wait){
    r.sent=key()
    assert.match(r.sent,/leaves Rose Garden for Oak Hollow/)
    assert.equal(h.incoming,1)
    assert.equal(freeSpaces(h),0)
    assert.equal(s.sugar,before-1)
    assert.equal(eggWindow(h).free,0)
    assert.equal(eggWindow(s).free,0)
    assert.equal(s.outgoing,1)
    if(both){
      const f=s.foods[2]
      assert.ok(f.seen&&f.heavy&&f.amount>=2&&!keep.load&&keep.auto)
      command(s,{type:'switch',id:keep.id})
      const row=ordersHTML(s,button,undefined,w).split('data-site="2"')[1].split('data-site="')[0]
      assert.ok(row.includes('data-act="go:2"'))
      r.keep={number:keep.number,start:keep.task,inside:keep.inside,x:keep.x,y:keep.y,
        cue:row.split('class="detail"')[1].split('</span>')[0].split('>').at(-1)}
      assert.ok(r.keep.cue.includes(large?' · Pair':' · Solo'))
      command(s,{type:'food',id:f.id})
    }
    if(dig){
      assert.ok(visit(w,'home'))
      const idle=local(h,8)
      assert.ok(idle.inside&&idle.task==='idle'&&!idle.load)
      command(h,{type:'switch',id:idle.id})
      command(h,{type:'dig',queue:true})
      assert.ok(eggWindow(h).working)
      r.dig={number:idle.number,start:at(s)}
    }
  }
  let b
  while(s.tick<end){
    const prev=[s,h].map(n=>({lay:n.lay,energy:n.energy}))
    run(w,1/30)
    assert.ok(rose.sim===s&&home.sim===h&&!s.over&&!h.over)
    for(const [i,q] of [s,h].entries()){
      if(q.lay<prev[i].lay)r[i?'oakEgg':'roseEgg']??=at(s)
      if(q.energy<prev[i].energy-workerSeconds/2)r.upkeep[i].push(at(s))
    }
    if(wait){
      if(!r.oakEgg||r.refusal)continue
      const sugar=s.sugar
      r.refusal=key()
      assert.match(r.refusal,/Reserve 1 space at Oak Hollow/)
      assert.equal(s.sugar,sugar)
      assert.ok(s.ants.includes(a)&&!h.incoming)
      assert.ok(!atlas(w).includes('data-act="chooseMigrant:home:'))
      continue
    }
    if(dig&&!r.dig.open&&h.rooms===3){
      assert.equal(h.player,local(h,8).id)
      assert.ok(sugarHTML(h).includes('digging −1'))
      command(h,{type:'auto'})
      r.dig.open=at(s)
    }
    if(both){
      if(keep.task==='waiting')r.keep.waited??=at(s)
      if(!r.keep.lift&&keep.load){
        assert.equal(keep.source,2)
        const partner=s.ants.find(x=>!x.rival&&x!==keep&&x.pairedAt===s.tick&&x.source===2)
        assert.equal(!!partner,large)
        r.keep.lift={at:at(s),source:keep.source,partner:partner?.number}
      }
      if(keep.career.delivered>nBefore)r.keep.stored??=at(s)
    }
    if(!b&&arrival(h)){
      b=arrival(h)
      assert.ok(b&&!b.inside&&!b.load&&b.health===1)
      assert.equal(b.career.originNumber,num)
      assert.deepEqual(b.career.frame,c.frame)
      assert.equal(b.role,a.role)
      assert.ok(visit(w,'home'))
      const f=h.foods[fruit?8:5]
      assert.ok(f.seen&&f.heavy===!fruit&&f.amount>=2)
      // Before the new worker takes a step, compare the entire receiving
      // nest except for her. Earlier work at Rose cannot alter this start.
      const others={...h,ants:h.ants.filter(x=>x!==b)}
      if(reception.has(dig))assert.deepEqual(others,reception.get(dig))
      else reception.set(dig,structuredClone(others))
      r.arrived={time:at(s),oak:at(h),number:b.number,sugar:h.sugar,protein:h.protein,
        source:f.name,remaining:f.amount}
      const record=inspectorHTML(h,b,button,()=>'')
      assert.ok(record.includes('Arrived from Rose Garden · originally Worker '+num))
      assert.ok(record.includes(large?'can lift beetles alone':'Needs help with beetles'))
      command(h,{type:'switch',id:b.id})
      const row=ordersHTML(h,button,undefined,w).split('data-site="'+f.id+'"')[1].split('data-site="')[0]
      assert.ok(row.includes('data-act="go:'+f.id+'"'))
      if(fruit)assert.ok(row.includes('data-act="repeat:'+f.id+'"'))
      else assert.ok(row.includes(large?' · Solo':' · Pair'))
      r.cue=row.split('class="detail"')[1].split('</span>')[0].split('>').at(-1)
      command(h,{type:fruit?'repeat':'food',id:f.id})
      if(plan.endsWith('-call')){
        const helper=helpResponder(h,b)
        command(h,{type:'help'})
        r.call={at:at(s),helper:helper?.number,reply:h.message}
      }
    }
    if(b){
      if(b.task==='waiting')r.waited??=at(s)
      if(!r.lift&&b.load){
        assert.equal(b.source,fruit?8:5)
        const partner=!fruit&&h.ants.find(x=>!x.rival&&x!==b&&x.pairedAt===h.tick&&x.source===5)
        if(!large&&!fruit)assert.ok(partner)
        r.lift={at:at(s),helper:partner?.number}
      }
      if(b.career.delivered>paid)r.stored??=at(s)
    }
  }
  r.final=[stock(s),stock(h)]
  r.last=at(s)
  if(Number(seconds)>=19&&wait)assert.ok(r.refusal)
  if(Number(seconds)>=41&&!wait)assert.ok(b)
  if(Number(seconds)>=41&&dig)assert.ok(r.dig.open&&r.oakEgg)
  if(Number(seconds)>=41&&both)assert.ok(r.keep.stored&&r.keep.stored<r.arrived.time)
  if(Number(seconds)>=80&&!wait&&!fruit){
    assert.ok(r.stored&&r.stored<=580)
    assert.equal(r.lift.helper==null,large)
    assert.ok(r.roseEgg>=r.arrived.time)
    if(!dig)assert.ok(!r.oakEgg||r.oakEgg>580)
  }
  if(b)r.fieldHere=(b.career.fieldSeconds||0)-(c.fieldSeconds||0)
  if(b)r.loads=b.career.delivered-paid
  if(Number(seconds)>=120&&fruit)assert.ok(r.loads>=1&&r.stored)
  const again=restore(snapshot(w,'place-'+plan,dir))
  assert.deepEqual([stock(site(again,'garden').sim),stock(site(again,'home').sim)],r.final)
  console.log(JSON.stringify(r))
  return r
}
const results=Object.fromEntries(plans.split(',').map(plan=>[plan,test(plan)]))
if(Number(seconds)===140)for(const task of ['rose','plum','dig']){
  const a=results['7-'+task],b=results['9-'+task]
  if(!a||!b)continue
  if(task==='rose')assert.ok(a.keep.stored<b.keep.stored&&a.stored>b.stored)
  if(task==='plum')assert.deepEqual([a.stored,a.fieldHere,a.loads],[b.stored,b.fieldHere,b.loads])
  if(task==='dig')assert.ok(a.final[1][1]>b.final[1][1]&&a.final[1][2]<b.final[1][2])
}
