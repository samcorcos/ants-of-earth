// A seed indexes one 6 × 4 window of an offline public scene.
// No addresses or browser geolocation. See research/earth.md.
import {coverData} from './cover-data.js'
const start=1800000000,cols=54,rows=57
const reflectance=[5,15,25,35,44,50,55,60,65,70,75,80,85,89]
let packed
export const isWindow=seed=>Number.isInteger(seed)&&seed>=start&&seed<start+cols*rows
export const windowName=seed=>'Fair Oaks · '+(seed-start+1)
export function windowAnchor(seed,x=1150,y=1200){
  return [(seed-start)%cols*12+1+(x-1150)/40,Math.floor((seed-start)/cols)*8+3+(y-1200)/40]
}
// One cell covers exactly two pixels in each direction on the local Atlas.
// Undefined marks a possible water cell in the original summer scene.
export function sample(i,j){
  packed??=atob(coverData)
  const k=i+j*325,b=packed.charCodeAt(k>>1)
  return reflectance[k%2?b&15:b>>4]
}
let lastSeed,cache
export function windowGrid(seed){
  if(!isWindow(seed))return null
  if(lastSeed!==seed){
    lastSeed=seed
    const [x,y]=windowAnchor(seed)
    cache=Array.from({length:4},(_,j)=>Array.from({length:6},(_,i)=>sample((x-1)/2+i,(y-3)/2+j)))
  }
  return cache
}
let sites
export function windows(){
  if(sites)return sites
  sites=[]
  for(let seed=start;seed<start+cols*rows;seed++){
    const [x,y]=windowAnchor(seed)
    // Leave the map controls and the three existing colony pins clear.
    if(x<68||x>580||y<85||y>318||x>=432&&y>265)continue
    if(Math.hypot(x-161.25,y-228)<58)continue
    if(Math.abs(x-161.25)<122&&y<209&&y>105)continue
    const cells=windowGrid(seed).flat()
    if(cells.includes(undefined))continue
    sites.push({seed,x,y,shade:cells.filter(n=>n>=53).length})
  }
  return sites
}
export function nearWindow(x,y){
  let d=Infinity,chosen
  for(const p of windows()){
    const next=(p.x-x)**2+(p.y-y)**2
    if(next<d){d=next;chosen=p}
  }
  return chosen
}
