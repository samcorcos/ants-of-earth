import {preparePark} from './park.js'
import {terrainRule} from './mechanics/index.js'
// Same yard, different falls of fruit and prey. The index is the patch ID
// from terrain.js. Keep the species, camera landmarks and physics unchanged.
// Each entry holds x, y and the number of loads at that location.
const lean = [
  [760,1340,2], [810,880,3], [1290,1530,8],
  [220,1040,4], [1730,820,12], [2130,1370,18],
  [2830,1080,16], [2440,580,5], [1550,1890,32],
  [580,380,12], [1790,240,35], [260,2020,9],
  [2140,1870,34], [2980,390,18], [2100,420,5],
  [970,240,4], [2590,1890,12], [1820,1070,15]
]

const crossing = [
  [1490,1130,5], [810,880,3], [1400,1470,6],
  [350,1240,8], [1890,780,9], [2060,1410,18],
  [1900,1110,38], [2080,910,1], [1580,1880,13],
  [510,380,12], [1630,180,19], [270,1930,8],
  [2020,1860,35], [2920,1220,11], [2020,400,8],
  [970,210,4], [2660,1880,9], [2120,640,21]
]

export function configureScenario(s,mode){
  if(mode==='park')return preparePark(s)
  const terrain=terrainRule(mode)
  if(terrain)return terrain.prepare(s)
  s.mode=mode==='lean'||mode==='crossing'?mode:'oak'
  if(s.mode==='oak') return
  if(s.mode==='lean') s.sugar=2
  else Object.assign(s.rival,{x:2350,y:865})

  const patches=s.mode==='lean'?lean:crossing
  patches.forEach(([x,y,max],id)=>{
    Object.assign(s.foods[id],{x,y,amount:max,max})
  })
}
