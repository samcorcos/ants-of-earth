import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {redNearCache,relayOffer,satelliteHTML} from '../src/satellite.js'

function offer(){
  const s=createGame(42)
  campaign(s)
  s.ants=s.ants.filter(a=>!a.rival)
  worker(s)
  worker(s)
  const f=s.foods[3],p={x:520,y:1180}
  Object.assign(f,{seen:true,taught:true,amount:6,x:470,y:1160})
  command(s,{type:'trail',id:f.id,points:[p]})
  const a=worker(s,true)
  Object.assign(a,{x:p.x,y:p.y+190,visible:true,moving:true,angle:-Math.PI/2})
  return {s,a,p,f,cue:()=>relayOffer(s,f).sites[1].warning}
}

test('an approaching worker is reported from visible movement alone',()=>{
  const {s,a,p,f,cue}=offer()
  assert.equal(cue(),'Red heading toward cache')
  // The same pose must give the same forecast regardless of Red's plans.
  Object.assign(a,{target:{x:320,y:1850},path:[{x:270,y:1640}],source:6,task:'scout'})
  assert.equal(cue(),'Red heading toward cache')
  const orders=()=>satelliteHTML(s,(key,label)=>'['+key+']'+label)
  for(const field of ['target','path','source'])
    Object.defineProperty(a,field,{enumerable:false,get(){assert.fail('read hidden '+field)}})
  assert.match(orders(),/satellite:3-at-1.*Red heading toward cache/)
  a.visible=false
  assert.equal(cue(),'')
  assert.doesNotMatch(orders(),/Red heading toward cache/)
  assert.deepEqual(redNearCache(s,p,f),{distance:Infinity,approaching:false})
  a.visible=true
  for(const change of [{visiting:true},{inside:true},{load:'sugar'},{moving:false},
    {angle:Math.PI/2},{y:p.y+211},{x:p.x+41}]){
    const previous={...a}
    Object.assign(a,change)
    assert.equal(cue(),'')
    for(const key of Object.keys(change))a[key]=previous[key]
  }
  s.web={...p,source:f.id,ready:0,ends:s.time+30}
  assert.equal(cue(),'Red heading toward cache')
  Object.assign(s.ants[0],p)
  assert.equal(cue(),'Web at cache')
  a.y=p.y+39
  assert.equal(cue(),'Red at cache')
})

test('do not extrapolate through the known fruit to a turn on the far side',()=>{
  const {s,a,p,f,cue}=offer()
  a.y=p.y+170
  Object.assign(f,{x:p.x,y:p.y+70})
  assert.equal(cue(),'')
  f.y=p.y+20
  assert.equal(cue(),'Red heading toward cache')
  a.y=p.y+90
  assert.equal(cue(),'Red near cache')
  assert.equal(redNearCache(s,p,f).distance,90)
})

test('a projected crossing never hides the heat cost of a marked route',()=>{
  const {s,a,f,cue}=offer()
  s.heat=1
  Object.assign(f,{x:2300,y:1700})
  a.visible=false
  assert.equal(cue(),'Hot crossing')
  a.visible=true
  assert.equal(cue(),'Red heading toward cache · Hot crossing')
})
