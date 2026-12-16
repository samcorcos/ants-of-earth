// node tests/return-post.js DIR [keep,5,11,nurse,relay] [seconds]
// Start from the Carrier branch saved by field-turnover.js at 3910.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {restore,run,snapshot} from './cultivar-run.js'
import {order,site,visit,workers} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {ageInfo,cohortHTML} from '../src/cohorts.js'
import {available,freeSpaces,readiness} from '../src/migration.js'
import {expeditionHTML} from '../src/expedition.js'
import {eggWindow} from '../src/brood.js'
import {unlocks} from '../src/unlocks.js'
import {sugarHTML} from '../src/sugar.js'
import {familyHTML} from '../src/descent.js'
import {inspectorHTML} from '../src/roles.js'

const [,,dir,plans='keep,5,11,nurse,relay',seconds='150']=process.argv
const raw=readFileSync(join(dir,'post-carrier.json'))
const at=s=>Math.round(s.time*10)/10
const clock=(s,a)=>{if(a){const {early,late}=ageInfo(s,a);return [early,late]}}
const stock=s=>[workers(s),s.sugar,s.protein,s.brood.length,s.stats.fed,s.stats.delivered,s.ageLosses||0]
const atlas=w=>expeditionHTML(w,'garden','','',false,unlocks(site(w).sim,w))
const find=(s,num)=>s.ants.find(a=>!a.rival&&a.number===num)
const body=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
const note=s=>body(cohortHTML(s))
const button=(key,label)=>'<button data-act="'+key+'">'+label+'</button>'
const rows=(s,q)=>familyHTML(s).split('<p class="family-members">').slice(1)
  .map(p=>p.split('</p>')[0]).find(p=>p.includes('data-act="inspect:'+q.id+'"'))
const offer=(w,a)=>body(atlas(w).split('data-act="chooseMigrant:garden:'+a.id+'"')[1]?.split('</button>')[0]?.replace(/^[^>]*>/,'')||'')

function test(plan){
  const w=restore(raw),oak=site(w),rose=site(w,'garden'),h=oak.sim,s=rose.sim
  const elder=find(h,5),carrier=find(h,11),send=plan==='11'?carrier:plan==='keep'?null:elder
  const deadline=h.tick+Number(seconds)*30
  const r={plan,start:at(h),stock:[stock(h),stock(s)],elder:clock(h,elder),before:note(h)}
  assert.equal(w.active,'home')
  assert.equal(rose.owner,'kin')
  assert.equal(freeSpaces(s),0)
  assert.equal(carrier.career.originNumber,3)
  assert.ok(rows(h,carrier).includes('Migrant from Rose Garden'))
  assert.ok(note(h).includes('Worker 11 covers Carrier'))
  assert.ok(note(h).includes(r.elder.join('–')+'s of life left'))
  assert.ok(atlas(w).includes('data-act="reunite:garden"'))
  if(plan==='nurse')command(h,{type:'role',role:'nurse',id:elder.id})
  r.reunion=order(w,'reunite','garden')
  assert.match(r.reunion,/Reunion party/)
  assert.equal(h.sugar,r.stock[0][1]-12)
  let digger,migrant,next
  while(h.tick<deadline){
    const homeLay=h.lay,roseLay=s.lay
    run(w,1/30)
    assert.ok(!s.over&&!h.over&&rose.sim===s&&oak.sim===h)
    if(h.lay<homeLay)r.oakEgg??=at(h)
    if(s.lay<roseLay)r.roseEgg??=at(h)
    if((!r.sent||send!==elder)&&!h.ants.includes(elder))r.lossAtHome??=at(h)
    if(!digger&&rose.owner==='us'){
      assert.ok(visit(w,'garden'))
      const crew=available(s).sort((a,b)=>Number(b.inside)-Number(a.inside)||
        Math.hypot(a.x-s.home.x,a.y-s.home.y)-Math.hypot(b.x-s.home.x,b.y-s.home.y))
      digger=crew[0]
      assert.ok(digger)
      r.dig={at:at(h),number:digger.number,inside:digger.inside,task:digger.task}
      command(s,{type:'switch',id:digger.id})
      command(s,{type:'dig',queue:true})
      assert.ok(eggWindow(s).working)
    }
    if(digger&&s.rooms===3&&!r.open){
      assert.ok(sugarHTML(s).includes('digging −1'))
      command(s,{type:'auto'})
      assert.ok(visit(w,'home'))
      r.open={at:at(h),elder:clock(h,find(h,5)),ready:readiness(oak,rose,1),
        oldOffer:offer(w,elder),youngOffer:offer(w,carrier),post:note(h)}
      if(plan==='11')snapshot(w,'return-open',dir)
    }
    if(r.open&&send&&!r.sent&&available(h).includes(send)&&!readiness(oak,rose,1)){
      const bill=h.sugar
      r.sent={at:at(h),number:send.number,life:clock(h,send),offer:offer(w,send)}
      assert.ok(r.sent.offer)
      if(send===elder){
        assert.ok(r.sent.life[1]>0&&r.sent.life[1]<40)
        assert.match(r.sent.offer,/left now · may die on arrival/)
        assert.doesNotMatch(r.sent.offer,/Gather seeds/)
      }else snapshot(w,'return-free',dir)
      r.sent.confirm=order(w,'chooseMigrant','garden',send.id)
      assert.match(r.sent.confirm,/leaves Oak Hollow/)
      assert.equal(h.sugar,bill-1)
      r.sent.post=note(h)
      if(send===carrier)assert.match(r.sent.post,/Open posts · Carrier.*next worker starts as Carrier/)
    }
    if(r.sent&&!migrant){
      migrant=s.ants.find(a=>!a.rival&&a.career.originKey===send.career.originKey)
      if(migrant){
        r.arrived={at:at(h),number:migrant.number,life:clock(s,migrant),role:migrant.role,
          family:body(rows(s,migrant)),inspector:body(inspectorHTML(s,migrant,button,()=>'')).slice(0,310)}
        assert.equal(migrant.career.life,send.career.life)
        assert.deepEqual(migrant.career.frame,send.career.frame)
        if(send===carrier){
          assert.equal(migrant.career.originNumber,3)
          assert.match(r.arrived.family,/Returned · This family · Gen 1 · 0011 \/ 1110/)
          assert.match(r.arrived.inspector,/Returned to her birth nest · originally Worker 3/)
          snapshot(w,'return-arrived',dir)
        }else assert.deepEqual(r.arrived.life,[0,0])
        if(plan==='relay'){
          assert.ok(visit(w,'garden'))
          const contest=restore(snapshot(w,'return-expired',dir))
          const camp=site(contest).sim,guest=find(camp,12),bill=camp.sugar
          command(camp,{type:'role',id:guest.id,role:'guard'})
          const party=order(contest,'raid','house')
          assert.match(party,/Workers 10, 7, 1 contesting Pantry Lane · strength 3/)
          assert.equal(camp.sugar,bill-5)
          assert.ok(camp.ants.includes(guest))
          run(contest,.2)
          assert.equal(camp.ageLosses,1)
          assert.ok(!camp.ants.includes(guest))
          assert.equal(camp.outgoing,3)
          r.contest=party
          const before=s.sugar
          assert.ok(!available(s).includes(migrant))
          const reason=order(w,'chooseMigrant','home',migrant.id)
          r.bounce={time:at(h),cost:before-s.sugar,reason,life:clock(s,migrant)}
          assert.equal(r.bounce.cost,0)
          assert.match(reason,/no longer free/)
          assert.ok(s.ants.includes(migrant)&&!h.incoming)
        }
      }
    }
    if(migrant&&!s.ants.includes(migrant))r.lossAtRose??=at(h)
    if(!next&&find(h,17)){
      next=find(h,17)
      r.next={at:at(h),role:next.role,size:next.career.frame.size,nurse:next.career.nurses[0].number}
    }
    if(next?.career.delivered)r.next.delivered??=at(h)
    if(next?.career.fed)r.next.fed??=at(h)
    if(h.tick===4060*30)r.at4060=[stock(h),stock(s)]
  }
  r.last=[stock(h),stock(s)]
  if(next)Object.assign(r.next,{field:next.career.fieldSeconds,loads:next.career.delivered,meals:next.career.fed})
  if(Number(seconds)>=150){
    assert.ok(r.open)
    if(send)assert.ok(r.arrived)
    if(send===elder)assert.ok(r.lossAtRose>=r.arrived.at&&r.lossAtRose-r.arrived.at<=1)
    assert.equal(r.next.role,send===carrier?'carrier':'general')
    assert.equal(r.next.size,1)
    assert.equal(r.next.nurse,2)
  }
  const again=restore(snapshot(w,'return-'+plan,dir))
  assert.deepEqual([stock(site(again,'home').sim),stock(site(again,'garden').sim)],r.last)
  console.log(JSON.stringify(r))
}
for(const plan of plans.split(','))test(plan)
