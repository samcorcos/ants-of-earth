import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,createRegion,register} from '../server/region.js'
import {point,worldPins} from '../src/frontier-pins.js'

function positions({styles},mode){
  const read=(style,axis)=>Number(style.match(new RegExp('--'+mode+'-'+axis+':([-.0-9]+)%'))[1])
  return styles.map(style=>[9*read(style,'x'),4.5*read(style,'y')])
}

test('growing world labels stay inside the usable map and keep their touch targets separate',()=>{
  // Exercise every shipped region list. This is a geometry fixture, not
  // a benchmark of supported simultaneous users.
  const w=createRegion(42)
  for(let count=16;count<=48;count++){
    while(w.regions.length<count){
      const p=register(w)
      for(const action of ['forage','defend','defend','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
      apply(w,p,{type:'found',to:w.nodes.find(n=>!n.owner).id})
    }
    const map=worldPins(w.regions)
    for(const [mode,width,size] of [['wide',540,26],['small',350,24],['tiny',280,24]]){
      const pins=positions(map,mode)
      assert.equal(pins.length,count)
      const units=width/900
      for(const [i,[x,y]] of pins.entries()){
        assert.ok(x*units>=size/2&&(900-x)*units>=size/2)
        const pad=mode==='tiny'?18:0
        assert.ok(y*units+pad>=size/2&&(450-y)*units+pad>=size/2)
        for(let j=0;j<i;j++){
          const [u,v]=pins[j]
          assert.ok(Math.hypot(x-u,y-v)*units>=size+1,[mode,count,i+1,j+1].join(' '))
        }
      }
    }
  }
})

test('moving a button leaves the public geographic anchor fixed and polls do not move it',()=>{
  const {regions}=createRegion()
  const pins=worldPins(regions)
  assert.deepEqual(point(regions[2]),[(180-121.39)*2.5,(90-38.59)*2.5])
  for(const r of regions.slice(0,4)){
    const [x,y]=point(r)
    assert.equal(pins.lines.split('M'+x+' '+y+'L').length-1,3)
  }
  const update=regions.map(({id,lat,lon})=>({id,lat,lon,get incoming(){throw Error('private status')}}))
  assert.equal(worldPins(update),pins)
  assert.notDeepEqual(positions(pins,'tiny'),positions(pins,'wide'))
})
