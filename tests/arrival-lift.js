// node tests/arrival-lift.js DIR [alone,call,auto] [seconds]
// Continue from the two three-egg Canopy histories saved by arrival-growth.js.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,workers} from '../src/campaign.js'
import {inspectorHTML} from '../src/roles.js'
import {ordersHTML} from '../src/orders.js'
import {command} from '../src/sim.js'
import {helpResponder} from '../src/staffing.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [,,dir,plans='alone,call,auto',seconds='80']=process.argv
const at=s=>Math.round(s.time*10)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.stats.delivered,s.stats.lost]
const button=(key,label)=>'<button data-act="'+key+'">'+label+'</button>'
const read=plan=>restore(readFileSync(join(dir,'grown-shade-'+plan+'-3.json')))
function starting(w){
  const s=site(w).sim,a=s.ants.find(a=>!a.rival&&a.number===9),f=s.foods[2]
  assert.ok(a.inside&&a.auto&&!a.load&&a.task==='idle'&&a.role==='general')
  assert.ok(f.seen&&f.heavy&&f.amount>=2)
  return [s.seed,s.tick,s.heat,s.sugar,s.rooms,workers(s),a.id,a.number,a.health,a.ux,a.uy,f.x,f.y]
}
assert.deepEqual(starting(read('later')),starting(read('light-both')))

function play(plan,action){
  const w=read(plan),n=site(w),s=n.sim
  const a=s.ants.find(a=>!a.rival&&a.number===9),f=s.foods[2]
  const single=plan==='later'
  const c=a.career,old=c.delivered,end=s.tick+30*Number(seconds)
  const r={plan,action,start:stock(s),frame:c.frame,firstLoads:old,beetle:f.amount}
  assert.equal(c.frame.size,single?1:0)
  const panel=inspectorHTML(s,a,button,()=>'')
  assert.ok(panel.includes('data-act="take:'+a.id+'"'))
  assert.ok(panel.includes(single?'can lift beetles alone':'Needs help with beetles'))
  if(action!=='auto'){
    command(s,{type:'switch',id:a.id})
    assert.equal(s.player,a.id)
    const orders=ordersHTML(s,button,undefined,w)
    const siteRow=orders.split('data-site="2"')[1].split('data-site="')[0]
    assert.ok(siteRow.includes('data-act="go:2"'))
    assert.ok(siteRow.includes(single?' · Solo':' · Pair'))
    r.cue=siteRow.split('class="detail"')[1].split('</span>')[0].split('>').at(-1)
    command(s,{type:'food',id:f.id})
  }
  while(s.tick<end){
    run(w,1/30)
    assert.ok(n.sim===s&&!s.over&&s.ants.includes(a))
    if(a.task==='forage'&&a.source===f.id){
      r.out??=at(s)
      if(action==='call'&&!r.call){
        const b=helpResponder(s,a)
        command(s,{type:'help'})
        r.call={at:at(s),number:b?.number,response:s.message}
      }
    }
    if(a.task==='waiting')r.wait??=at(s)
    if(a.load&&!r.pick){
      const partner=s.ants.find(b=>!b.rival&&b!==a&&b.source===a.source&&b.pairedAt===s.tick)
      r.pick={at:at(s),source:a.source,kind:a.load,partner:partner?.number}
      if(action!=='auto'){
        assert.equal(a.source,f.id)
        assert.equal(a.load,'protein')
        if(!single)assert.ok(partner)
      }
    }
    if(c.delivered>old)r.stored??=at(s)
    if(s.tick===530*30+1)r.by530=stock(s)
    if(s.tick===550*30+1)r.by550=stock(s)
  }
  r.last=stock(s)
  r.loads=c.delivered-old
  r.beetleLeft=f.amount
  if(action!=='auto'&&Number(seconds)>=30){
    assert.ok(r.pick&&r.stored&&r.stored<=530)
    assert.equal(r.pick.partner==null,single)
    if(action==='call'){
      assert.ok(r.call?.number)
      if(!single)assert.notEqual(r.pick.partner,r.call.number)
    }
  }
  const again=site(restore(snapshot(w,'lift-'+plan+'-'+action,dir))).sim
  assert.deepEqual(stock(again),r.last)
  console.log(JSON.stringify(r))
}
for(const action of plans.split(','))for(const plan of ['later','light-both'])play(plan,action)
