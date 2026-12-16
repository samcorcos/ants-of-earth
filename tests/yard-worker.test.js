import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,soilPixels} from '../src/soil.js'
import {recentGround} from '../src/yard-cache.js'

test('skipping 7 million grain strokes still lands every subsequent detail on the same seed',()=>{
  let seed=-1136479
  for(const count of [0,9,3*418,240,55000*5,3200*2200]){
    const next=advance(seed,count)
    for(let i=0;i<count;i++)seed=(Math.imul(1664525,seed)+1013904223)|0
    assert.equal(next,seed)
  }
})

test('the quarter-size soil sketch and full raster agree on the light field and the next stroke',()=>{
  const width=156,height=88
  function sample(sketch){
    let seed=42
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)|0)>>>0)/4294967296
    const data=new Uint8ClampedArray(width*height*4/(sketch?16:1))
    const fine=soilPixels(data,width,height,random,sketch?n=>{seed=advance(seed,n)}:null)
    return {data,fine,seed}
  }
  const full=sample(false),quick=sample(true)
  assert.equal(quick.seed,full.seed)
  for(let y=0;y<height;y+=4){
    const sampled=quick.fine(y/4),original=full.fine(y)
    for(let x=0;x<width;x+=4){
      assert.equal(sampled[x/4],original[x])
      const i=(y/4*width/4+x/4)*4,j=(y*width+x)*4
      assert.equal(quick.data[i+3],255)
      for(let k=0;k<3;k++)assert.ok(Math.abs(quick.data[i+k]-full.data[j+k])<=10)
    }
  }
})

test('a worker or image is released only when its own ground leaves the cache',()=>{
  const released=[]
  const layer=recentGround(s=>({id:s.seed}),entry=>released.push(entry.id))
  const site=seed=>({seed,home:{x:1150,y:1200},obstacles:[]})
  const first=layer(site(42))
  layer(site(73))
  assert.equal(layer(site(42)),first)
  assert.deepEqual(released,[])
  layer(site(19))
  assert.deepEqual(released,[73])
  assert.equal(layer(site(42)),first)
  layer(site(19))
  layer(site(73))
  assert.deepEqual(released,[73,42])
})
