// North up. This is the same 650 × 460 USGS scene, NHD geometry and
// projection as the solo Fair Oaks atlas. The dots mark two public map
// features only. Never place the schematic gates or a private yard here.
import {localRelief} from './landsat.js'
import {americanRiver,lakeNatoma} from './geography.js'
import {spanPoint} from './sunrise-map.js'
import {projected} from './river-plan.js'
import {shore,lakeFrame} from './natoma.js'
import {riverClock} from './frontier-sunrise.js'
import {landmarks} from './frontier-landmarks.js'
import {shoreState} from './frontier-natoma.js'

const [x,y]=shore.reduce((best,p)=>p[0]>best[0]?p:best)
export const anchors={
  1:{pin:[lakeFrame.x+lakeFrame.scale*x,lakeFrame.y+lakeFrame.scale*y],weather:shoreState},
  2:{pin:projected(spanPoint.x,spanPoint.y),weather:({wet,changeIn})=>
    (wet?'High water · falls in ':'Low water · rises in ')+changeIn+'s'}
}

// Set the image once per dialog. Region polls only redraw the offers.
export function valleyImage(dialog){
  dialog.style.setProperty('--f-aerial','url("'+localRelief+'")')
}
const bed='<svg aria-hidden="true" viewBox="0 0 650 460">'+
  '<path d="'+lakeNatoma+'" fill="#336275bb" stroke="#b5eee8" stroke-width="4" fill-rule="evenodd"/>'+
  '<path d="'+americanRiver+'" fill="none" stroke="#78d5da" stroke-width="6" stroke-linecap="round"/>'+
  '<path d="M35 301v12h61v-12" stroke="#fff9e4" stroke-width="4" fill="none"/>'+
  '<text x="108" y="321">1 km</text><text x="31" y="131">↑ N</text></svg>'

// A remote snapshot may contain a border gate but omit the far bank.
// Describe a vacancy only after opening the district with enough stock.
function willowNote(s){
  if(s.region===2&&s.me.stock>=8){
    const open=name=>s.nodes.some(n=>n.region===2&&n.name===name&&!n.owner)
    if(open('Ford'))return 'At Ford, compare your Willow Creek peach trail.'
    if(open('Heron'))return 'Willow Creek · Heron reaches the seed without crossing.'
  }
  return 'The bend from your Willow Creek peach trail.'
}

export function riverLocator(s,button,opening=false,willow=false){
  if(!opening&&![0,1,2].includes(s.region))return ''
  if(!landmarks.every(l=>s.regions.some(r=>r.id===l.region)))return ''
  const season=riverClock(s.tick)
  let pins='',choices=''
  for(const {region,name} of landmarks){
    const {pin:[px,py],weather}=anchors[region]
    const current=region===s.region,num=region+1,label=num+'. '+name
    // The visible part of the scene spans atlas rows 70 through 350.
    pins+='<button data-front="region:'+region+':marker" aria-label="'+label+'" '+
      (current?'disabled aria-current="location" ':'')+
      'style="left:'+px/650*100+'%;top:'+(py-70)/280*100+'%">'+num+'</button>'
    const action=current?'<b>'+label+'</b>':button('region:'+region+(opening?'':':bank'),num+'. Explore '+name)
    const note=opening&&region===2&&willow?'<span data-willow-note>'+willowNote(s)+'</span>':''
    choices+='<div>'+action+' <span>'+weather(season)+'</span>'+note+'</div>'
  }
  return '<aside class="f-basin" aria-label="American River locator">'+
    '<div class="f-basin-map">'+bed+pins+'</div>'+
    '<div class="f-basin-key"><strong>American River · Two mapped features</strong>'+choices+
    '<span>USGS Landsat 8 · 2021. Nests and conditions are simulated.</span></div></aside>'
}
