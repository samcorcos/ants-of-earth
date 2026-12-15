import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,command,step,worker} from '../src/sim.js'
import {campaign,launch} from '../src/campaign.js'
import {createLineage,inherit,lineageHTML,lineageOrder} from '../src/lineage.js'
import {hatchFrame,strong,frameCost} from '../src/descent.js'

function found(investment,seed=1){
  const s=createGame(seed)
  const mother=createLineage()
  mother.investment=investment
  s.lineage=inherit(mother,'garden','mixed',seed)
  hatchFrame(s,s.ants[0])
  return s
}
function run(s,t){
  for(let i=0;i<t*30;i++)step(s)
}
const loci=f=>[...f.queen,...f.sires].reduce((v,h)=>v|(h^f.queen[0]),0)

test('reserve once, change sire preferences, keep reservation on refusal and spend on launch',()=>{
  const s=createGame(),w=campaign(s)
  s.protein=4
  s.sugar=20
  lineageOrder(s,'mate-light')
  assert.equal(s.protein,4)
  assert.doesNotMatch(lineageHTML(s),/mate-light/)
  for(let i=0;i<5;i++)worker(s)
  assert.match(lineageHTML(s),/mate-light/)
  lineageOrder(s,'mate-light')
  lineageOrder(s,'mate-many')
  assert.equal(s.protein,2)
  launch(w,'garden',99)
  assert.equal(s.lineage.investment,'many')
  launch(w,'garden',0)
  assert.equal(s.protein,0)
  assert.equal(s.lineage.investment,undefined)
  assert.equal(w.trips[0].lineage.family.sires.length,3)
  assert.ok(s.ants.every(a=>!a.career.frame))
})

test('founder bottleneck removes segregating variants and isolation prevents their recovery',()=>{
  let lost=0,ordinary=0,diverse=0
  for(let seed=1;seed<=128;seed++){
    const l=found(null,seed).lineage
    const m=found('many',seed).lineage
    assert.deepEqual(l.family.queen,m.family.queen)
    assert.equal(l.family.sires.length,1)
    ordinary+=loci(l.family)===15
    diverse+=loci(m.family)===15
    lost+=loci(l.family)!==15
    l.corridor=false
    l.investment='many'
    const child=inherit(l,'house','sun',seed*2)
    assert.ok(l.family.sires.includes(child.family.queen[1]))
    assert.equal(loci(child.family)&~loci(l.family),0)
    assert.deepEqual(child.history[0].family,l.family)
  }
  assert.ok(lost>64)
  assert.ok(diverse>ordinary)
})

test('offspring share a haploid father yet vary within a family, including after save',()=>{
  const s=found(null,15)
  const saved=JSON.parse(JSON.stringify(s))
  const sisters=[]
  for(let i=0;i<16;i++){
    const a=worker(s)
    assert.deepEqual(a.career.frame,worker(saved).career.frame)
    sisters.push(a.career.frame.genes)
  }
  assert.equal(new Set(sisters.map(pair=>pair[1])).size,1)
  assert.ok(new Set(sisters.map(pair=>pair[0])).size>1)
  assert.match(lineageHTML(s),/variable loci/)
  assert.ok(s.ants.filter(a=>a.rival).every(a=>!a.career.frame))
})

test('a lean family wins a supply interruption while a large sister wins the lone beetle race',()=>{
  const lean=found('light'),large=found('strong')
  assert.equal(frameCost(lean.ants),-.22)
  assert.equal(frameCost(large.ants),.22)
  assert.ok(strong(large.ants[0]))
  for(const s of [lean,large]){
    s.foods[2].seen=true
    command(s,{type:'food',id:2})
    run(s,30)
  }
  assert.equal(lean.ants[0].task,'waiting')
  assert.equal(lean.protein,0)
  assert.equal(large.protein,1)
  run(lean,45)
  run(large,45)
  assert.equal(lean.sugar,large.sugar+1)
})

test('direct extraction of ordinary fruit takes longer with small workers',()=>{
  const times=[]
  for(const s of [found('light'),found('strong')]){
    s.foods[0].seen=true
    command(s,{type:'food',id:0})
    while(!s.stats.delivered&&s.time<60)step(s)
    assert.equal(s.stats.delivered,1)
    times.push(s.time)
  }
  assert.ok(times[0]>times[1]+1)
})

test('selection changes odds without guaranteeing large or small daughters',t=>{
  const outcomes=[]
  for(const choice of [null,'light','strong','many']){
    const counts=[0,0,0]
    let total=0
    for(let seed=1;seed<=1024;seed++){
      const parent=createLineage()
      parent.investment=choice
      const lineage=inherit(parent,'garden','mixed',seed)
      total+=loci(lineage.family).toString(2).replaceAll('0','').length
      for(let number=1;number<=8;number++){
        const a={number,career:{}}
        hatchFrame({seed,lineage},a)
        counts[1+a.career.frame.size]++
      }
    }
    outcomes.push(counts)
    t.diagnostic((choice||'free')+' · small/medium/large '+counts.join('/')+' · average variable loci '+(total/1024).toFixed(2))
  }
  const [free,light,heavy]=outcomes
  assert.ok(light[0]>2*free[0]&&light[1]>0)
  assert.ok(heavy[2]>2*free[2]&&heavy[1]>0)
})

test('large automatic workers can take a beetle order alone',()=>{
  const s=found('strong')
  s.foods[2].seen=true
  s.ants[0].auto=true
  command(s,{type:'assign',id:2})
  assert.doesNotMatch(s.message,/Beetles take two/)
  run(s,40)
  assert.ok(s.stats.delivered>=1)
})

test('a large sister still helps a smaller worker waiting at the same beetle',()=>{
  const s=found('light'),f=s.foods[2]
  f.seen=true
  command(s,{type:'food',id:2})
  run(s,15)
  assert.equal(s.ants[0].task,'waiting')
  const helper=worker(s)
  helper.career.frame=found('strong').ants[0].career.frame
  command(s,{type:'assign',id:2})
  run(s,35)
  assert.ok(s.ants[0].career.delivered)
  assert.ok(helper.career.delivered)
})
