import test from 'node:test'
import assert from 'node:assert/strict'
import {noiseRows,soilPixels} from '../src/soil.js'

// Previous point sampler, kept here as a reference for the seeded ground.
function sample(width,height,scale,rand){
  const stride=Math.ceil(width/scale)+2
  const map=Float32Array.from({length:stride*(Math.ceil(height/scale)+2)},rand)
  return (x,y)=>{
    x/=scale
    y/=scale
    const i=(x|0)+(y|0)*stride
    let a=x-(x|0),b=y-(y|0)
    a*=a*(3-2*a)
    b*=b*(3-2*b)
    return (map[i]*(1-a)+map[i+1]*a)*(1-b)+(map[i+stride]*(1-a)+map[i+stride+1]*a)*b
  }
}
const stream=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)|0)>>>0)/4294967296

test('a scanline can be revisited from the canopy, or advanced by a non-unit step',()=>{
  for(const scale of [7,31,40,130,240]){
    const direct=sample(352,524,scale,stream(712)),field=noiseRows(352,524,scale,stream(712))
    for(const y of [0,6,7,8,14,28,34,240,481,523,0,4,8,12]){
      const row=field(y)
      for(let x=0;x<row.length;x++)assert.equal(row[x],direct(x,y))
    }
  }
})

test('the soil stays byte-identical and subsequent details use the original random stream',()=>{
  const width=323,height=254
  const a=stream(42),b=stream(42)
  const macro=sample(width,height,240,a),micro=sample(width,height,40,a),fine=sample(width,height,7,a)
  const expected=new Uint8ClampedArray(width*height*4)
  let p=0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const l=45*macro(x,y)+27*micro(x,y)+17*fine(x,y)+(a()-.5)*20
    expected[p++]=111+l
    expected[p++]=65+l
    expected[p++]=35+l*.8
    expected[p++]=255
  }
  const actual=new Uint8ClampedArray(expected.length)
  const grain=soilPixels(actual,width,height,b)
  assert.deepEqual(actual,expected)
  assert.equal(a(),b())
  assert.equal(grain(4)[132],fine(132,4))
})
