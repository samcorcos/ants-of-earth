// Lake Natoma. Public NHD shoreline in the Fair Oaks projection. See
// research/natoma.md for the crop, permissions and fictional drawdown.
export const lakeFrame={x:556.6,y:155.4,scale:.004}
export const lakeSeed=38642723
import {marshPace} from '../server/natoma.js'
export {shore,muddy,wetEmpty,wetLoaded,marshPace} from '../server/natoma.js'

export function prepareNatoma(s){
  s.mode='natoma'
  // Open the turn around the point. Keep the path easy enough to read
  // that a player can choose a dry detour from the aerial projection.
  s.obstacles=s.obstacles.filter(o=>!(o.x===1490&&o.y===810))
  const fall=(id,x,y,n)=>Object.assign(s.foods[id],{x,y,amount:n,max:n})
  fall(0,1460,1060,3)
  fall(3,945,1475,18)
  fall(10,1300,540,32)
}

export default {
  id:'natoma',mode:'natoma',prepare:prepareNatoma,
  applies:s=>s.mode==='natoma',
  pace:(s,a)=>a.x<1600?marshPace(a.x,a.y,a.load):undefined
}
