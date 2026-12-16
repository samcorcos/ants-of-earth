// After tests/release-opportunity.js DIR --ready.
// node tests/search-flight.js DIR [garden|house] [--early]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,launch,workers} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {unlocks} from '../src/unlocks.js'
import {chooseSire,preview} from '../src/mate-choice.js'
import {searchHTML,searchOrder} from '../src/search.js'
import {restore,run,snapshot} from './cultivar-run.js'

const [,,dir,id='garden',option]=process.argv
const paired=option!=='--early'
const raw=readFileSync(join(dir,'first-ready.json'))
const save=(w,plan,stage)=>snapshot(w,'search-'+id+'-'+plan+'-'+stage,dir)
const tick=w=>run(w,1/30)
const at=s=>Math.round(s.tick/3)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.brood.length,s.stats.fed,s.stats.delivered,s.stats.lost,s.foods.filter(f=>f.seen).length]
const adult=(s,num)=>s.ants.find(a=>!a.rival&&!a.visiting&&a.number===num)
const has=(html,key)=>html.includes('data-act="'+key+'"')
const atlas=(w,name)=>expeditionHTML(w,name,'','',false,unlocks(site(w).sim,w))
const shape=s=>[s.groundSeed,s.lineage.genes,s.lineage.family.queen,s.lineage.family.sires,adult(s,1).career.frame]
const search=s=>s.lineage.search||'classic'
const label=s=>search(s)==='fan'?'Fan out':'Roam'

function founding(paid){
  const w=restore(raw),h=site(w).sim,n=site(w,id),creek=site(w,'creek')
  const plan=(paired?'':'early-')+(paid?'paid':'free'),mate=id==='garden'?1:0
  const r={plan,depart:at(w),stock:stock(h),attempts:[]}
  assert.ok(has(atlas(w,id),'mates:scout'))
  assert.deepEqual(preview(h,'single'),preview(h,'scout'))
  if(paid)assert.match(chooseSire(h,'scout',2),/Fan out.*funded/)
  assert.ok(has(atlas(w,id),'found:'+mate))
  assert.match(launch(w,id,mate),/Queen in flight/)
  r.left=[h.sugar,h.protein]
  assert.deepEqual(r.left,paid?[1,3]:[1,5])
  let prior
  while(!creek.sim&&w.tick<1950*30){
    tick(w)
    const s=n.sim
    if(!s)continue
    assert.ok(!s.over&&!h.over)
    const first=adult(s,1)
    if(!r.queen){
      r.queen=shape(s)
      assert.equal(search(s),paid?'fan':'classic')
      if(paired){
        save(w,plan,'land')
        assert.ok(visit(w,id))
        assert.equal(has(searchHTML(s),'search:classic'),paid)
        if(paid)assert.match(searchOrder(s,'classic'),/Roam/)
        assert.ok(visit(w,'home'))
      }
    }
    if(first?.career.finds)r.find??=at(s)
    if(s.rooms)r.room??=at(w)
    // Use the same release clock within each route. On the Pantry route
    // the fourth worker actually arrived later than the proposed 1150.
    if(r.room&&!r.release&&(!paired||w.tick>=1150*30&&workers(s)>=4)){
      save(w,plan,'choice')
      assert.ok(visit(w,id))
      if(paired){
        assert.ok(has(searchHTML(s),'search:fan'))
        assert.match(searchOrder(s,'fan'),/Fan out/)
      }
      assert.ok(has(atlas(w,id),'branch:'+id))
      assert.match(order(w,'releaseHere',id),/own lineage/)
      r.release=[at(w),stock(s),s.searchPolicy||'inherit']
    }
    if(n.intent&&n.intent!==prior){
      assert.equal(n.intent.to,'creek')
      const text=atlas(w,id)
      if(paired){
        assert.ok(text.includes('Her workers would inherit '+label(s)))
        assert.equal(text.includes('Fan out stays at this nest'),!paid)
      }
      save(w,plan,'notice')
      r.attempts.push([at(w),stock(s)])
      prior=n.intent
    }else if(prior&&!n.intent){
      if(w.trips.some(t=>t.kind==='kin'&&t.from===id&&t.to==='creek'))r.launch=[at(w),stock(s)]
      prior=null
    }
  }
  assert.equal(creek.owner,'kin')
  assert.equal(creek.parent,id)
  assert.equal(search(creek.sim),search(n.sim))
  assert.equal(creek.sim.searchPolicy,undefined)
  r.creek=[at(w),shape(creek.sim)]
  console.log(JSON.stringify({id,...r}))
  return {r,child:save(w,plan,'child')}
}

function watch(raw,plan){
  const w=restore(raw),home=site(w),c=site(w,'creek'),s=c.sim,forest=site(w,'forest')
  const back=target=>{
    assert.ok(has(atlas(w,target),'backBranch:'+target))
    assert.match(order(w,'steward',target),/Following/)
  }
  // Make the same two free changes of stewardship in all three runs.
  const first=adult(s,1),r={id,plan,born:at(w),style:label(s)}
  back('creek')
  if(plan==='override'){
    assert.ok(has(searchHTML(s),'search:classic'))
    assert.match(searchOrder(s,'classic'),/Roam/)
  }
  back('home')
  assert.equal(c.owner,'kin')
  assert.equal(w.active,'home')
  while(w.tick<2740*30){
    tick(w)
    assert.ok(!s.over&&!home.sim.over)
    if(!r.first){
      if(first.task==='scout')r.sweep??=[at(s),first.reason]
      if(first.load)r.pick??=[at(s),s.foods[first.source].name,first.source+1]
      if(first.career.delivered)r.first=[at(s),first.career.delivered,stock(s)]
    }
    if(!r.flood&&s.ecology.success)r.flood=[at(s),stock(s)]
    if(!r.four&&workers(s)>=4){
      const a=adult(s,4)
      r.four=[at(s),a.career.nurses?.at(-1)?.number,a.career.frame.size]
    }
    if(adult(s,4)?.career.delivered)r.fourLoad??=at(s)
    if(w.tick===2200*30){
      const losses=w.log.filter(e=>/^Red took \d+ sugar from Oak Hollow/.test(e.text))
      r.oakStolen=losses.map(e=>[Math.round(e.time),Number(e.text.split(' ')[2])])
      r.stock=[stock(home.sim),stock(site(w,id).sim),stock(s)]
    }
    if(!r.fly&&w.trips.some(t=>t.kind==='kin'&&t.to==='forest'&&t.from===c.id))
      r.fly=[at(w),stock(s),s.searchPolicy||'inherit']
    if(s.tick===900*30)r.nineHundred=stock(s)
    if(forest.sim){
      const f=forest.sim,b=adult(f,1)
      if(!r.forest){
        assert.equal(forest.parent,'creek')
        assert.equal(f.lineage.generation,3)
        assert.equal(search(f),plan==='free'?'classic':'fan')
        assert.equal(f.searchPolicy,undefined)
        r.forest=[at(w),label(f),shape(f)]
      }
      if(b?.task==='scout')r.nextSweep??=[at(f),b.reason]
      if(b?.career.delivered)r.nextLoad??=at(f)
      if(f.tick===100*30)r.forestStock=stock(f)
    }
  }
  assert.ok(r.first&&r.four&&r.fly&&r.forest)
  const again=restore(save(w,plan,'end'))
  assert.deepEqual(stock(site(again,'creek').sim),stock(s))
  console.log(JSON.stringify(r))
  return r
}
const free=founding(false),paid=founding(true)
assert.deepEqual(free.r.queen,paid.r.queen)
assert.deepEqual(free.r.creek[1],paid.r.creek[1])
if(paired){
  for(const key of ['release','attempts','launch','creek'])assert.deepEqual(free.r[key],paid.r[key])
  const a=watch(free.child,'free'),b=watch(paid.child,'paid'),control=watch(paid.child,'override')
  for(const key of ['sweep','pick','first','flood'])assert.deepEqual(a[key],control[key])
  assert.deepEqual(a.stock[1],b.stock[1])
  assert.deepEqual(a.forest[2],b.forest[2])
  assert.deepEqual(b.forest[2],control.forest[2])
  const winner=id==='garden'?b:a,other=id==='garden'?a:b
  assert.ok(winner.first[0]<other.first[0])
  assert.ok(winner.four[0]<other.four[0])
  assert.ok(winner.fly[0]<other.fly[0])
}
