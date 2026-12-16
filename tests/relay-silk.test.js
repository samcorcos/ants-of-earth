import assert from 'node:assert/strict'
import test from 'node:test'
import {command,createGame,worker,step,canBend} from '../src/sim.js'
import {prepareHabitat} from '../src/ecology.js'
import {point} from '../src/terrain.js'
import {dump,load} from '../src/save.js'
import {satelliteOrder} from '../src/satellite.js'
import {stepWeb,webRisk} from '../src/webs.js'
import {webHint,webHTML} from '../src/mechanics/webs.view.js'

// The two placements in relay-silk.js, isolated from the other foragers.
const marker={x:1240,y:1020}
function setup(before=false){
  const s=createGame(3571893427,'oak',31598)
  prepareHabitat(s,'garden')
  worker(s);worker(s)
  s.foods[17].seen=s.foods[17].taught=true
  s.web={x:1380.32,y:1156.16,source:17,born:0,ready:16,last:0,ends:86,losses:0,clearing:0}
  const mark=()=>command(s,{type:'trail',id:17,points:[marker]})
  if(before)mark()
  satelliteOrder(s,'17')
  assert.ok(s.satellite)
  if(!before)mark()
  assert.ok(!webRisk(s,s.foods[17].planned.path))
  return s
}

test('a safe mark cannot conceal a relay still crossing silk, including on reload',()=>{
  const s=setup(),prior=JSON.stringify(s)
  assert.match(webHint(s)[1],/relay cache is on the silk/i)
  assert.equal(webHint(s)[2],'orders')
  const html=webHTML(s)
  assert.match(html,/satellite:stop">Stop relay/)
  assert.match(html,/old route/)
  assert.doesNotMatch(html,/plan:17/)
  assert.equal(JSON.stringify(s),prior)
  assert.equal(webHTML(load(dump({s})).s),html)
  const safer=setup(true)
  assert.doesNotMatch(webHTML(safer),/relay|satellite:stop/i)
  satelliteOrder(s,'stop')
  satelliteOrder(s,'17')
  assert.deepEqual(s.satellite.cache,safer.satellite.cache)
  assert.equal(webHTML(s),webHTML(safer))
})

test('the affected leg and Stop action reflect a cache still being emptied',()=>{
  const s=setup(),r=s.satellite
  Object.assign(s.web,point(s.home))
  assert.match(webHint(s)[1],/relay porter/)
  r.loads.push({})
  assert.match(webHTML(s),/satellite:stop">Finish cache/)
  satelliteOrder(s,'stop')
  assert.ok(r.closing)
  assert.match(webHint(s)[1],/while the cache empties/)
  assert.doesNotMatch(webHTML(s),/satellite:stop/)
  Object.assign(s.web,point(s.foods[17]))
  Object.assign(s.ants[0],point(s.web))
  assert.doesNotMatch(webHTML(s),/relay picker/)
  const active=setup()
  Object.assign(active.web,point(active.foods[17]))
  Object.assign(active.ants[0],point(active.web))
  assert.match(webHint(active)[1],/relay picker/)
})

test('stopping after pickup leaves the outer worker running toward the original cache',()=>{
  const s=setup(),r=s.satellite,a=s.ants.find(b=>b.id===r.outer)
  s.web.ready=0
  Object.assign(a,point(s.foods[17]),{task:'home',load:'sugar',source:17,job:'deposit',
    path:r.outerPath.slice(0,-1).reverse(),target:point(r.cache)})
  const path=a.path
  assert.equal(canBend(s,a),false)
  assert.match(webHint(s)[1],/Click open silk with an empty sister/)
  assert.match(webHint(s)[1],/Stopping the relay leaves her on this trip/)
  assert.doesNotMatch(webHTML(s),new RegExp('watch:'+a.id+'">Follow'))
  satelliteOrder(s,'stop')
  assert.equal(s.satellite,undefined)
  assert.equal(a.path,path)
  for(let i=0;i<12*30&&a.load;i++)step(s)
  assert.ok(!a.load&&a.reason.includes('Escaped the web'))
  assert.equal(s.lastRelay.lost,0)
  assert.equal(s.spider.lost,1)
})

test('a porter bend protects the in-flight load but interrupts the relay and costs the stack',()=>{
  const s=setup(),r=s.satellite,a=s.ants.find(b=>b.id===r.inner)
  r.loads.push({})
  Object.assign(a,point(r.cache),{task:'home',load:'sugar',source:17,job:'deposit',
    path:r.innerPath.slice(0,-1).reverse(),target:point(s.home)})
  assert.match(webHint(s)[1],/bend ends the relay and loses 1 cached load/i)
  assert.match(webHTML(s),new RegExp('watch:'+a.id+'">Follow'))
  s.web.source=6
  s.foods[6].seen=false
  assert.match(webHint(s)[1],/bend ends the relay/)
  assert.doesNotMatch(webHTML(s),/Peach/)
  command(s,{type:'follow',id:a.id})
  command(s,{type:'bend',...marker})
  step(s)
  assert.equal(s.satellite,undefined)
  assert.equal(s.lastRelay.lost,1)
  assert.equal(a.load,'sugar')
  for(let i=0;i<30*30&&!a.career.delivered;i++)step(s)
  assert.equal(a.career.delivered,1)
})

test('the snag alert identifies the active relay job without advising a route edit',()=>{
  for(const key of ['outer','inner']){
    const s=setup(),r=s.satellite,a=s.ants.find(b=>b.id===r[key])
    s.web.ready=0
    Object.assign(a,point(s.web),{task:'home',load:'sugar',source:17,job:'deposit'})
    if(key==='inner')r.loads.push({})
    stepWeb(s)
    assert.equal(s.satellite,r)
    assert.equal(a.load,null)
    assert.match(s.message,key==='outer'?/Relay picker .+stop the relay/:/Relay porter .+finish the cache/)
    assert.doesNotMatch(s.message,/bend|mark|reroute/i)
  }
})

test('only seen relay fruit and visible silk can produce a warning',()=>{
  const s=setup()
  s.web.source=6
  s.foods[6].seen=false
  assert.match(webHTML(s),/relay cache/i)
  assert.doesNotMatch(webHTML(s),/Peach|plan:6/)
  s.foods[17].seen=false
  Object.defineProperty(s.foods[17],'amount',{get(){assert.fail('unseen fruit')}})
  assert.doesNotMatch(webHTML(s),/relay|Plum|satellite:stop/i)
  for(const a of s.ants)if(!a.rival)a.inside=true
  assert.equal(webHint(s),null)
  assert.equal(webHTML(s),'')
})
