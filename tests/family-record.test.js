import assert from 'node:assert/strict'
import test from 'node:test'
import {campaign,site} from '../src/campaign.js'
import {command,createGame,step,worker} from '../src/sim.js'
import {queenOrder} from '../src/queens.js'
import {familyHTML,hatchFrame} from '../src/descent.js'
import {inherit,species,lineageOrder} from '../src/lineage.js'
import {relocate,settle} from '../src/migration.js'

const pupa=()=>({stage:'pupa',progress:.99999})
const resident=(s,n)=>s.ants.find(a=>!a.rival&&a.number===n)
const text=s=>familyHTML(s).replace(/<[^>]+>/g,'')
const summary=s=>familyHTML(s).match(/Workers here from this generation’s brood · ([^<]+)/)?.[1]
function replacement(kind){
  const w=campaign(createGame(42),kind),s=site(w).sim
  assert.equal(s.lineage.species,kind)
  Object.assign(s,{sugar:40,protein:10,rooms:4,capacity:16})
  for(let i=0;i<5;i++)worker(s)
  s.stats.fed=10
  assert.match(queenOrder(w,'0'),/generation 1/)
  assert.equal(summary(s),'none')
  return w
}
function emerge(s){
  s.brood.push(pupa())
  s.stats.fed++
  step(s)
  return resident(s,s.issued)
}

for(const {id} of species)test(id+' · a queen change and a projection each start a fresh list of living daughters',()=>{
  const s=site(replacement(id)).sim
  const younger=emerge(s)
  assert.equal(summary(s),'#7')
  const old=s.brood.find(b=>b.natal&&b.stage==='pupa')
  old.progress=.99999
  step(s)
  assert.equal(resident(s,8).career.inherited.generation,0)
  assert.equal(summary(s),'#7')
  assert.match(text(s),/#8 · Earlier family · Gen 0 · No size genes recorded/)
  const before=structuredClone(s)
  assert.match(text(s),/#7 · This family · Gen 1/)
  assert.deepEqual(s,before)
  assert.match(lineageOrder(s,'era'),/Projection/)
  assert.equal(summary(s),'none')
  assert.equal(younger.career.inherited.generation,1)
  const first=emerge(s)
  assert.equal(summary(s),'#9')
  assert.match(familyHTML(s),/Current family · Model Gen 251/)
  first.visiting=true
  assert.equal(summary(s),'none')
  first.visiting=false
  const older=JSON.parse(JSON.stringify(s))
  delete older.lineage.cohort
  assert.equal(summary(older),'none')
  assert.match(text(older),/#9 · Origin unconfirmed/)
})

test('same generation and identical genes do not turn a migrant into a local daughter',()=>{
  const w=replacement('seed'),n=site(w),s=n.sim
  const first=emerge(s)
  const b=site(campaign(createGame(73),'seed'))
  b.id=b.sim.habitat='garden'
  b.name='Rose Garden'
  Object.assign(b.sim,{capacity:16,rooms:4,lineage:structuredClone(s.lineage)})
  const migrant=worker(b.sim)
  migrant.career.frame=structuredClone(first.career.frame)
  worker(b.sim)
  const move=(from,to,a)=>{
    const t=relocate(from,to,1,a.id)
    assert.ok(t)
    assert.match(settle(from,to,{...t,duration:40}),/settled/)
    return resident(to.sim,to.sim.issued)
  }
  move(b,n,migrant)
  assert.match(text(s),/#8 · Migrant from Rose Garden · Gen 1/)
  assert.equal(summary(s),'#7')
  const away=move(n,b,first)
  assert.equal(summary(s),'none')
  const back=move(b,n,away)
  assert.equal(back.career.originNumber,7)
  assert.equal(summary(s),'#9')
  assert.match(text(s),/#9 · Returned · This family · Gen 1/)
  back.career.originNumber=2
  assert.equal(summary(s),'none')
  delete back.career.originNumber
  assert.equal(summary(s),'none')
})

test('a founding adult and a two-meal leafcutter have different provenance and genetic odds',()=>{
  const w=campaign(createGame(109),'fungus'),s=site(w).sim
  s.lineage=inherit(s.lineage,'garden','shade',43)
  s.habitat='garden'
  s.founding={adults:1,emerged:0,local:0,eggs:0,brood:2}
  const f=s.lineage.family
  Object.assign(f,{queen:[0,0],sires:[0],choice:'kin',source:{name:'Oak Hollow'}})
  hatchFrame(s,resident(s,1))
  assert.equal(summary(s),'none')
  Object.assign(s.brood[0],pupa(),{atLanding:true,major:true,nurses:[{number:1},{number:1}]})
  step(s)
  assert.equal(summary(s),'#2')
  const page=familyHTML(s)
  assert.match(page,/New eggs · 100% small · 0% large by inheritance/)
  assert.match(page,/Small residents #1<br>Large residents #2/)
  assert.match(text(s),/#1 · Founding adult · Gen 1/)
  assert.match(text(s),/#2 · This family · Gen 1 · 0000 \/ 0000 · Raised on two meals/)
  assert.match(page,/Queen 0000 \/ 0000 · sire 0000/)
  assert.match(page,/Sire from Oak Hollow/)
  assert.doesNotMatch(page,/undefined/)
})

test('one line can lead to several workers without combining different origins or diets',()=>{
  const s=site(replacement('fungus')).sim
  const a=emerge(s),b=emerge(s),c=emerge(s)
  b.career.frame=structuredClone(a.career.frame)
  c.career.frame={...structuredClone(a.career.frame),raised:true,size:1}
  const rows=familyHTML(s).split('<p class="family-members">').slice(1).map(r=>r.split('</p>')[0])
  assert.equal(rows.length,3)
  assert.equal(rows.filter(r=>r.includes('Earlier family')).length,1)
  const pair=rows.find(r=>r.includes('This family')&&!r.includes('two meals'))
  assert.ok(pair.includes('data-act="inspect:'+a.id+'"'))
  assert.ok(pair.includes('data-act="inspect:'+b.id+'"'))
  assert.ok(!pair.includes('data-act="inspect:'+c.id+'"'))
  assert.notEqual(a.id,a.number)
  for(const worker of [a,b,c]){
    const control='data-act="inspect:'+worker.id+'" aria-label="Inspect Worker '+worker.number+'">#'+worker.number+'</button>'
    assert.equal(rows.filter(r=>r.includes(control)).length,1)
    const before=structuredClone(worker)
    command(s,{type:'follow',id:worker.id})
    assert.equal(s.player,worker.id)
    assert.deepEqual(worker,before)
  }
})
