// Audit procedural promise and spacing without running a game.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createGame} from '../src/sim.js'
import {dist} from '../src/terrain.js'

const count=Number(process.argv[2]??1024)
assert.ok(Number.isInteger(count)&&count>0&&count<=100000)
const key=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,16)
for(const mode of ['oak','lean','crossing']){
  const distinct={food:new Set(),entry:new Set(),rocks:new Set(),rival:new Set(),supplies:new Set(),rivalDistance:new Set()}
  let closest=Infinity,clearance=Infinity
  for(let i=0;i<count;i++){
    const seed=(42+7919*i)%100000
    const s=createGame(seed,mode),patches=s.foods,sites=[s.home,s.rival,...patches]
    distinct.food.add(key(patches.map(f=>[f.x,f.y])))
    distinct.entry.add(key(patches.slice(0,3)))
    distinct.rocks.add(key(s.obstacles))
    distinct.rival.add(key([s.rival.x,s.rival.y]))
    distinct.supplies.add(key(patches.map(f=>f.amount)))
    distinct.rivalDistance.add(Math.round(dist(s.rival,patches[6])))
    assert.ok(patches.slice(0,3).every(f=>dist(s.home,f)<530),mode+' '+seed+' opening out of range')
    for(const p of sites){
      for(const q of sites)if(p!==q)closest=Math.min(closest,dist(p,q))
      for(const o of s.obstacles)clearance=Math.min(clearance,dist(o,p)-o.r)
    }
    assert.ok(closest>=180&&clearance>=80,mode+' '+seed+' closest '+closest+', clearance '+clearance)
  }
  console.log(JSON.stringify({mode,count,distinct:Object.fromEntries(Object.entries(distinct).map(([k,v])=>[k,v.size])),
    minSpacing:Math.floor(closest),minClearance:Math.floor(clearance)}))
}
