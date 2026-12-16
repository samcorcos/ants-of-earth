// These two districts have public hydrography. Keep a uniform crop in
// the 800 × 460 illustration. Its nodes and strategic links stay schematic.
import {lakeNatoma} from './geography.js'
import {river} from './locality.js'
import {deck,turn} from '../server/sunrise.js'
import {atRiver,seedForecast} from './frontier-sunrise.js'
import {atLake,seedTimes} from './frontier-natoma.js'

const marker=(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="#ffd165" stroke="#432918" stroke-width="4"/>`

// North up. The game has already bundled the CC0 NHD lake polygon.
// Its point (563, 158.5) becomes the tip below and east of Cove.
export const natomaMap=`<g data-water="natoma">
  <defs><linearGradient id="natoma-edge" gradientUnits="userSpaceOnUse" x1="320" x2="472">
    <stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/>
  </linearGradient><mask id="natoma-crop"><rect width="800" height="460" fill="url(#natoma-edge)"/></mask></defs>
  <g mask="url(#natoma-crop)">
    <path transform="translate(575 158) scale(35) translate(-563 -158.5)" d="${lakeNatoma}" fill-rule="evenodd" fill="#326978" stroke="#91aaa1" stroke-width=".18" stroke-linejoin="round"/>
  </g>
  ${marker(575,158)}
</g>`

// Project the public course, then the safe crossing from the closer
// worker map. One field unit spans five Willow Creek units.
const line=river.map(([x,y])=>(608+.24*(x-2339)).toFixed(1)+','+(193+.24*(y-1112)).toFixed(1)).join(' ')
const mapY=p=>(193+1.2*(p.y-150)).toFixed(1)
export const sunriseMap=`<g data-water="sunrise" stroke-linejoin="round" fill="none">
  <polyline points="${line}" stroke="#102e30" stroke-width="26"/>
  <polyline points="${line}" stroke="#45909a" stroke-width="17"/>
  <path d="M608 ${mapY(deck[0])}V${mapY(deck[1])}" stroke="#684022" stroke-width="12"/>
  <path d="M608 ${mapY(deck[0])}V${mapY(deck[1])}" stroke="#eec371" stroke-width="6"/>
  ${marker(608,mapY(turn))}
</g>`

// Generic first-delivery advice recommends the seed shortcut even when
// a load would be swept or the seed has just been taken.
export function firstCrossing({f,i,tick},n){
  const a=f.workers[i]
  if(a?.returning&&a.load&&a.leg?.blocked&&atRiver(f))
    return 'The return is blocked. She will come home empty. Only a successful delivery teaches a new path.'
  if(a?.away||a?.auto||a?.route?.length)return
  const ford=i===1&&atRiver(f)
  if(!ford&&!(i===0&&atLake(f)))return
  if(n.guard<=1)return 'One guard must stay. Wait for help before foraging.'
  const cache=f.crops[ford?2:1]
  if(cache.until)return 'A ration is loose at the seed site. Check the return path before racing for it.'
  if(cache.ready>tick)return 'The seed is gone. Wait for it to return or preview a path to the fallen fruit.'
  if(ford)return seedForecast(f,tick,n.family?.bias)[0].lost?
    'First delivery · High water will take the seed. Walk to the gold ledge, then take the east cache.':
    'First delivery · The seed shortcut clears now. Teach the gold ledge to protect later trips through high water.'
  const [cut,bend]=seedTimes(f,n.family?.bias)
  return bend<cut?'First delivery · Mud slows a loaded worker. Walk to the gold point, then take the west seed.':
    'First delivery · The direct seed trip is quick now. The gold point skirts mud when the shore softens.'
}
