// Public anchors and simulated approaches. These suggestions are identical
// for every private yard, regardless of its location, habitat or orders.
import {lakeSite} from '../server/natoma.js'
import {riverSite} from '../server/sunrise.js'
import {lakePreview} from './frontier-natoma.js'
import {riverPreview} from './frontier-sunrise.js'

export const landmarks=[
  {region:1,name:'Lake Natoma',near:'Cove',far:'Granite',water:'muddy point',field:lakeSite},
  {region:2,name:'Sunrise crossing',near:'Ford',far:'Heron',water:'river bend',field:riverSite}
]
export const landmark=n=>landmarks.find(l=>l.field(n)&&(n.name===l.near||n.name===l.far))

export function approach(n,tick){
  return lakePreview(n)||riverPreview(n,tick)||
    (landmark(n)?'<p>Lake Natoma · Reach the west seed from below the muddy point. Race Cove when the shore is soft.</p>':'')
}
export function occupiedBanks(s,button){
  const l=landmarks.find(l=>l.region===s.region)
  if(!l)return ''
  const taken=s.nodes.filter(n=>n.owner&&landmark(n)===l)
  if(!taken.length)return ''
  const both=taken.length===2
  const info=both?l.near+' and '+l.far+' are occupied. Inspect the '+l.water+' and its links before founding nearby.':
    taken[0].name+' is occupied. You can race for the same seed from '+(taken[0].name===l.near?l.far:l.near)+'.'
  return '<p class="f-brief">'+info+' '+button('browse:'+taken[0].id,'Inspect '+taken[0].name)+'</p>'
}
