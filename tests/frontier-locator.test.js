import {test} from 'node:test'
import assert from 'node:assert/strict'
import {americanRiver,lakeNatoma} from '../src/geography.js'
import {localRelief} from '../src/landsat.js'
import {bridgePoint} from '../src/sunrise-data.js'
import {anchors,riverLocator} from '../src/frontier-locator.js'
import {riverClock} from '../src/frontier-sunrise.js'
import {soft,turn as point} from '../server/natoma.js'
import {turn as ledge} from '../server/sunrise.js'
import {habitat,spot} from '../server/habitat.js'
import {apply,advance,createRegion,register,snapshot} from '../server/region.js'
import {firstLesson} from '../src/founding-plan.js'
import {options} from '../src/frontier-flight.js'
import {workerField} from '../src/shared-field.js'

const coords=path=>[...path.matchAll(/([-.0-9]+) ([-.0-9]+)/g)].map(m=>[+m[1],+m[2]])

test('the two locator dots use the same public shoreline and centerline as the solo aerial',()=>{
  const scene=Buffer.from(localRelief.split(',')[1],'base64')
  assert.equal(scene.toString('ascii',8,16),'WEBPVP8 ')
  assert.deepEqual([scene.readUInt16LE(26),scene.readUInt16LE(28)],[650,460])
  assert.deepEqual(anchors[1].pin,coords(lakeNatoma)[425])
  const [x,y]=anchors[2].pin
  assert.equal(x,52+.095*bridgePoint[0])
  assert.ok(y<114+.095*bridgePoint[1])
  const at=[]
  for(const line of americanRiver.split('M')){
    const points=coords(line)
    for(let i=1;i<points.length;i++){
      const [u,v]=points[i-1],[p,q]=points[i]
      if(Math.min(u,p)<=x&&Math.max(u,p)>x)at.push(v+(x-u)*(q-v)/(p-u))
    }
  }
  assert.equal(at.length,1)
  assert.ok(Math.abs(at[0]-y)<.1)
})

test('map phase and time to the next change match both public grounds through each boundary',()=>{
  for(const seed of [42,2654435761]){
    const w=createRegion(seed)
    const ground=id=>habitat(spot(w,w.nodes[id-1]).local.code)
    const lake=ground(15),river=ground(28)
    const muddy=t=>soft(lake.moist(t),lake.change(t))
    for(let t=0;t<240;t++){
      const phase=riverClock(t)
      assert.deepEqual(phase,{wet:river.moist(t),changeIn:river.change(t)})
      let left=1
      while(left<=120&&muddy(t+left)===muddy(t))left++
      assert.equal(anchors[1].weather(phase),(muddy(t)?'Soft mud · firms in ':'Firm ground · softens in ')+left+'s')
      assert.equal(anchors[2].weather(phase),(river.moist(t)?'High water · falls in ':'Low water · rises in ')+river.change(t)+'s')
    }
  }
})

test('a regional locator makes no offer about a distant nest, guard or private starting point',()=>{
  const button=(id,label)=>'['+id+' '+label+']'
  const s={region:0,regions:[0,1,2,3,4].map(id=>({id})),tick:59}
  for(const key of ['nodes','me','grounds','players','location','seed'])Object.defineProperty(s,key,{get(){throw Error(key)}})
  const local=riverLocator(s,button)
  assert.match(local,/region:1:bank 2\. Explore Lake Natoma.*Firm ground · softens in 1s/)
  assert.match(local,/region:2:bank 3\. Explore Sunrise crossing.*Low water · rises in 1s/)
  assert.doesNotMatch(local,/guards|settle:|occupied|wild/)
  s.region=2
  assert.doesNotMatch(riverLocator(s,button),/Explore Sunrise crossing/)
  s.region=4
  assert.equal(riverLocator(s,button),'')
  assert.match(riverLocator(s,button,true),/region:1 2\. Explore Lake Natoma/)
})

function landing(t,id,turn){
  const w=createRegion(42)
  const go=when=>advance(w,when-w.tick)
  go(t)
  const p=register(w)
  apply(w,p,firstLesson({species:'trail'},{...p,orderKey:'test'}))
  const map=riverLocator(snapshot(w,p,0),(action,label)=>label,true)
  assert.match(map,t===0?/Soft mud · firms in 30s.*Low water · rises in 60s/:/Firm ground · softens in 9s.*Low water · rises in 9s/)
  const view=()=>snapshot(w,p,w.nodes[id-1].region)
  assert.ok(options(view()).some(({n})=>n.id===id))
  apply(w,p,{type:'found',to:id})
  const field=()=>workerField(view(),id),i=field().sites.indexOf(id)
  const ant=()=>field().workers[i]
  const order=(action,{x,y}={})=>apply(w,p,{type:'forage',action,to:id,ground:field().id,x,y})
  const walk=pos=>{order('move',pos);go(ant().leg.end)}
  if(turn)walk(turn)
  walk(field().crops[1+i%2])
  const pickup=w.tick
  while(ant().leg)go(ant().leg.end)
  const arrival=[pickup,w.tick,ant().earned]
  if(!arrival[2])assert.match(ant().report,/Sunrise flood took the load/)
  if(ant().route.length)order('teach')
  go(t+120)
  const rear=()=>apply(w,p,{type:'rear',to:id,source:'mixed'})
  if(arrival[2])rear()
  else assert.throws(rear,/automatic delivery or a trade/)
  return arrival
}

test('the same forecast and order give two different choices on opposite banks',()=>{
  // Seconds at the seed, at home and stock returned on the first trip.
  assert.deepEqual(landing(0,15),[6,20,1])
  assert.deepEqual(landing(0,15,point),[5,12,1])
  assert.deepEqual(landing(0,28),[4,10,1])
  assert.deepEqual(landing(0,28,ledge),[6,13,1])
  assert.deepEqual(landing(51,15),[55,61,1])
  assert.deepEqual(landing(51,15,point),[56,63,1])
  assert.deepEqual(landing(51,28),[55,61,0])
  assert.deepEqual(landing(51,28,ledge),[57,64,1])
})
