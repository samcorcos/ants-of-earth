// Earn first-ready.json via tests/release-opportunity.js DIR --ready.
// Compare the free sire with four equally priced choices, then restore each first alarm.
// node tests/sire-post.js DIR [free,scout,light,strong,many] [wait,post,gate,repeat,watch,late]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,launch,workers} from '../src/campaign.js'
import {unlocks} from '../src/unlocks.js'
import {expeditionHTML} from '../src/expedition.js'
import {distressQueue,respond} from '../src/distress.js'
import {raidFor,timeLeft} from '../src/raids.js'
import {groupHTML,groupOrder} from '../src/groups.js'
import {chooseSire} from '../src/mate-choice.js'
import {searchHTML,searchOrder} from '../src/search.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [dir,sires='free,scout,light,strong,many',commands='wait,post,gate']=process.argv.slice(2).filter(x=>!x.startsWith('--'))
const read=key=>readFileSync(join(dir,key+'.json'))
const at=s=>Math.round(s.tick/3)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.brood.length,s.stats.fed,s.stats.delivered,s.stats.lost]
const adults=s=>s.ants.filter(a=>!a.rival&&!a.visiting)
const crew=s=>adults(s).map(a=>[a.number,a.career.frame?.size,a.career.solo||0])
const tick=w=>run(w,1/30)
const food=(s,a)=>a.source>=0?s.foods[a.source].name+' '+(a.source+1):''
const alert=w=>distressQueue(w,true).find(b=>b.kind==='raid'&&b.id==='home'&&!b.stranded)
const atlas=w=>expeditionHTML(w,'house','','',false,unlocks(site(w).sim,w))
const alarm=sire=>'post-'+sire+'-alarm'

function prepare(sire){
  const w=restore(read('first-ready')),s=site(w).sim,house=site(w,'house')
  if(sire!=='free'){
    assert.ok(atlas(w).includes('data-act="mates:'+sire+'"'))
    assert.match(chooseSire(s,sire,2),/funded/)
  }
  assert.ok(atlas(w).includes('data-act="found:0"'))
  assert.match(launch(w,'house',0),/Queen in flight/)
  assert.deepEqual([s.sugar,s.protein],[1,sire==='free'?5:3])
  const r={sire,departed:stock(s),receipts:[]}
  const last=new Map(),trace=[]
  while(w.tick<2200*30){
    tick(w)
    if(w.time<980)for(const a of adults(s)){
      const key=[a.task,a.source,a.load,a.job,a.role].join('/')
      const prior=last.get(a)
      if(prior?.key===key)continue
      if(prior){
        trace.push([w.tick,a.number,a.task,a.load,food(s,a),a.job,a.role,s.sugar,s.protein])
        if(a.career.delivered>prior.count&&w.time>650&&w.time<=692)
          r.receipts.push([at(w),a.number,prior.food,prior.load])
      }
      last.set(a,{key,food:food(s,a),load:a.load,count:a.career.delivered})
    }
    if(w.tick===700*30)r.recovery=stock(s)
    const h=house.sim
    if(h&&!r.landing){
      assert.ok(visit(w,'house'))
      r.landing=[at(w),h.lineage.family.choice,h.ants[0].career.frame]
      if(sire==='scout'){
        assert.ok(searchHTML(h).includes('search:classic'))
        assert.match(searchOrder(h,'classic'),/Roam/)
      }
      assert.ok(visit(w,'home'))
    }
    if(!r.release&&h?.rooms&&workers(h)>=4&&w.tick>=1150*30){
      assert.ok(visit(w,'house'))
      assert.ok(searchHTML(h).includes('search:fan'))
      assert.match(searchOrder(h,'fan'),/Fan out/)
      assert.ok(atlas(w).includes('data-act="branch:house"'))
      assert.match(order(w,'releaseHere','house'),/own lineage/)
      r.release=[at(w),stock(s),stock(h)]
    }
    if(w.tick===1542*30)r.pantry=[stock(h),crew(h)]
    if(!raidFor(w,'home'))continue
    const first=alert(w)
    if(!first)continue
    assert.equal(w.active,'home')
    r.red=w.log.filter(e=>e.text.includes('Red settled')).map(e=>[Math.round(e.time),e.text])
    r.alarm=[at(w),first.timing,first.status,stock(s)]
    r.volunteers=groupHTML(s,raidFor(w)).split('</section>')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
    return {r,trace,raw:snapshot(w,alarm(sire),dir)}
  }
  assert.fail('No warning for '+sire)
}

function post(w,home,r){
  const s=home.sim,before=s.sugar
  if(before<4||home.defense||!alert(w)?.actions.includes('data-act="post:home"'))return
  assert.match(respond(w,'post','home'),/posted a defense/)
  assert.equal(s.sugar,before-4)
  assert.equal(home.defense,1)
  // A stale second click must be harmless.
  assert.match(respond(w,'post','home'),/already guarded/)
  assert.equal(s.sugar,before-4)
  r.actions.push([at(w),'posted',s.sugar])
}

function replay(sire,mode,raw){
  assert.ok(['wait','post','gate','watch','repeat','late'].includes(mode))
  const w=restore(raw),home=site(w),s=home.sim,target=site(w,'creek'),garden=site(w,'garden')
  assert.ok(alert(w))
  const r={sire,mode,t:at(w),actions:[],notices:[],losses:[],low:s.sugar}
  let wave,previous=adults(s)
  while(w.tick<2200*30){
    const raid=raidFor(w,'home')
    if(raid&&raid!==wave){
      const notice=alert(w)
      if(notice){
        wave=raid
        const first=r.notices.length===0
        r.notices.push([at(w),notice.status,stock(s)])
        if(mode==='repeat'||mode==='post'&&first)post(w,home,r)
        if(first&&['gate','watch'].includes(mode)){
          const html=groupHTML(s,raid),before=s.sugar
          assert.ok(html.includes('Hold threatened entrance'))
          const chosen=groupOrder(s,'gate',raid)
          assert.equal(s.sugar,before)
          assert.match(chosen,/assigned/)
          const ids=s.group.members.map(m=>s.ants.find(a=>a.id===m.id).number)
          for(const id of ids)assert.ok(html.includes('Worker '+String(id).padStart(2,'0')))
          r.actions.push([at(w),chosen,ids])
          if(mode==='watch'){
            assert.ok(groupHTML(s,raid).includes('group:watch-2'))
            r.actions.push([at(w),groupOrder(s,'watch-2',raid)])
          }
        }
      }
    }
    if(mode==='late'&&raid&&timeLeft(raid)===1)post(w,home,r)
    tick(w)
    assert.ok(!s.over)
    r.low=Math.min(r.low,s.sugar)
    for(const a of previous)if(!s.ants.includes(a))
      r.losses.push([at(w),a.number,a.task,a.reason,s.sugar,s.events.findLast(e=>e.text.startsWith('Worker lost'))?.text])
    previous=adults(s)
    if(!r.atRisk&&s.hungry>0)r.atRisk=at(w)
    if(!r.first&&wave&&!w.trips.includes(wave))
      r.first=[at(w),stock(s),home.defense,garden.redNest?.ants.length,garden.stores]
    if(w.tick===1727*30)r.rose=[garden.redNest?.ants.length,garden.stores,garden.redNest?.rival.flight?.name]
    if(!r.creek&&target.sim)r.creek=[Math.round(target.born),target.owner,target.sim.lineage.search||'classic']
  }
  r.results=w.log.filter(e=>/Red took|scattered Red|Guards repelled Red/.test(e.text)).map(e=>[Math.round(e.time),e.text])
  r.race=w.log.filter(e=>/Willow Creek/.test(e.text)).map(e=>[Math.round(e.time),e.text])
  r.territory=target.owner
  r.end=[stock(s),home.defense,stock(site(w,'house').sim),target.sim&&stock(target.sim)]
  console.log(JSON.stringify(r))
}

const saved={}
let paid
for(const sire of sires.split(',')){
  if(process.argv.includes('--prepared'))saved[sire]={raw:read(alarm(sire))}
  else {
    const entry=saved[sire]=prepare(sire)
    if(sire!=='free'){
      if(saved.free){
        const index=saved.free.trace.findIndex((q,i)=>q.slice(0,7).join('/')!==entry.trace[i]?.slice(0,7).join('/'))
        entry.r.diverge=[saved.free.trace[index],entry.trace[index]]
      }
      if(paid){
        assert.deepEqual(entry.trace,paid.trace)
        assert.deepEqual(entry.r.alarm,paid.r.alarm)
      }
      paid=entry
    }
    console.log(JSON.stringify(entry.r))
  }
}
if(!process.argv.includes('--prepare'))for(const [sire,{raw}] of Object.entries(saved))
  for(const mode of commands.split(','))replay(sire,mode,raw)
