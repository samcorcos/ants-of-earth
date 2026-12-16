// The markers are public river vertices, never players' or households'
// coordinates. Each vertex's rounded latitude in microdegrees is its seed.
import {isWindow,windowName} from './cover.js'
import {parkMap} from './mechanics/park.view.js'
import {parkSeed} from './park.js'
import {shore,lakeSeed} from './natoma.js'
import {river} from './locality.js'
import {riverStarts} from './river-plan.js'
import {corridors} from './greenways.js'

const bends={
  bend:'A peach east of the nest holds enough sugar for several return trips. Learn the route before the pavement warms.',
  hook:'Start with two sugar in storage. The peach to the west holds just two loads. Scout for another supply before it runs out.',
  reach:'The rival nest sits closer to the pavement. A rich peach lies at the crossing. Bring company or find a quieter trail.'
}

const sites=[
  ...riverStarts.map(p=>({...p,detail:bends[p.id]})),
  {id:'park',name:'Fair Oaks Park',mode:'park',seed:parkSeed,
   detail:'A belt of summer growth curls around an opening. Try the longer green rim in sun and cut straight across under clouds. Click the peach to compare.'},
  {id:'natoma',name:'Lake Natoma',mode:'natoma',seed:lakeSeed}
]

export function placeStart(id){
  if(id==='selected')id=globalThis.document?.querySelector('.place-picker input:checked')?.value
  const p=id==='random'?sites[Math.floor(Math.random()*sites.length)]:sites.find(s=>s.id===id)
  return p?{seed:p.seed,mode:p.mode}:null
}

export function placeDescription(mode){
  return {lean:'A lean summer',crossing:'At the crossing',natoma:'The receding shore',park:'The sunny clearing'}[mode]||'Beneath the oak'
}

export function placeName(seed){
  return isWindow(seed)?windowName(seed):sites.find(s=>s.seed===seed)?.name
}

// North up. River is already in the creek board's local projection.
// Ground color, terraces and stipple are decorative, with no parcel data.
function relief(){
  const course='M'+river.map(([x,y])=>x+' '+y).join('L')
  let random=473
  const next=()=>((random=Math.imul(random,1664525)+1013904223)>>>0)/4294967296
  let flecks=''
  for(const [x,y] of river){
    for(let i=0;i<11;i++){
      const angle=next()*Math.PI*2,d=80+next()*285
      flecks+='M'+Math.round(x+d*Math.cos(angle))+' '+Math.round(y+d*Math.sin(angle))+'l'+Math.round(next()*19)+' -4'
    }
  }
  const stroke=(w,c)=>'<path d="'+course+'" stroke-width="'+w+'" stroke="'+c+'"/>'
  return `<svg viewBox="70 480 3220 1780" role="img" aria-label="American River near Fair Oaks. The current runs from Upper Reach around South Hook to West Bend.">
    <defs>
      <linearGradient id="placeLand" x2=".85" y2="1"><stop stop-color="#355242"/><stop offset=".56" stop-color="#ac9e61"/><stop offset="1" stop-color="#c5a162"/></linearGradient>
      <pattern id="placeSpeck" width="137" height="93" patternUnits="userSpaceOnUse"><path d="M11 38l14 -5M79 54h3M114 14l-7 1M18 88h9M46 13h2" stroke="#fcf2b42b" stroke-width="6" stroke-linecap="round"/></pattern>
    </defs>
    <rect width="3400" height="2400" fill="url(#placeLand)"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${[1770,1580,1490,1230,1120,850,710].map(w=>stroke(w,'#e8d9913d')+stroke(w-11,'#2a533616')).join('')}
      ${stroke(620,'#3b523632')+stroke(490,'#32533665')+stroke(320,'#274a3a80')}
      <path d="${flecks}" stroke="#c0c77570" stroke-width="17"/>
      ${stroke(168,'#193b38')+stroke(134,'#cabf80')+stroke(108,'#508e8a')+stroke(84,'#78c1b6')+stroke(53,'#58a8a6')}
    </g>
    <rect width="3400" height="2400" fill="url(#placeSpeck)"/>
    <g fill="#fff5d0" font-size="90" letter-spacing="8">
      <text x="215" y="700" font-family="Georgia,serif" font-size="135">Fair Oaks</text>
      <text x="220" y="856">CALIFORNIA</text>
      <text x="3030" y="2035">N</text>
      <path d="M3067 1730l-68 197 68-47 68 47Z"/>
      <text transform="translate(2110 1660) rotate(-32)" font-family="Georgia,serif" font-size="119" fill="#2b3e2c" letter-spacing="2">American River</text>
    </g>
    <g fill="#202e20"><rect x="2230" y="2110" width="640" height="14"/><text x="2550" y="2070" font-size="92" text-anchor="middle">1 km</text></g>
  </svg>`
}

function bankAdvice(site){
  if(site.vertex==null)return ''
  const far=corridors(site.seed,'garden')?.short.bridge?'Rose Garden':
    corridors(site.seed,'house')?.short.bridge?'Pantry Lane':''
  return far?' From this modeled bank, sisters cross at Sunrise to reach '+far+'.':''
}

function lakeAdvice(species){
  const tip={
    seed:'Harvesters get grain only from dry patches. Skirt the east tip to reach fruit north of home.',
    fungus:'Damp air speeds up your fungus and its mold. Keep a second nurse ready for a deep bed.',
    guard:'An escort slows in the mud too. Take the east tip to keep your escorts moving.'
  }
  return 'Three loads of peach to the east. '+(tip[species]||'Mud slows loaded ants. Scout north, then draw a longer but faster trail around the east tip.')
}

export function placeHTML(species='trail'){
  return `<div class="place-picker" role="radiogroup" aria-label="Fair Oaks starting site">
    ${sites.map((p,i)=>`<input type="radio" name="place" tabindex="0" value="${p.id}" id="place-${p.id}" aria-label="${p.name}" ${i===0?'checked':''}>`).join('')}
    <div class="place-map">
      ${relief()}
      ${sites.filter(p=>p.vertex!=null).map(({vertex,id,name})=>{
        const [x,y]=river[vertex]
        return `<label for="place-${id}" style="left:${(x-70)/32.2}%;top:${(y-480)/17.8}%"><b>${name}</b></label>`
      }).join('')}
    </div>
    <label class="lake-pin park-pin" for="place-park">
      ${parkMap()}
      <span><b>Fair Oaks Park</b><br>North of the river · summer shade</span>
    </label>
    <label class="lake-pin" for="place-natoma">
      <svg viewBox="0 0 3200 2200" aria-label="North up. A trail curves around two wet banks.">
        <rect width="3200" height="2200" fill="#99965a"/>
        <path d="M${shore.join('L')}Z" fill="#417875" stroke="#96e9da" stroke-width="72"/>
        <path d="M1150 1200L1875 800L1300 440" stroke="#ffeaab" stroke-width="90" stroke-dasharray="155 60" fill="none"/>
        <circle cx="1150" cy="1200" r="215" fill="#ffde8b" stroke="#10211a" stroke-width="80"/>
      </svg>
      <span><b>Lake Natoma</b><br>Upstream · sticky mudflat</span>
    </label>
    ${sites.map(p=>`<section class="place-${p.id}">
      <p>${p.detail||lakeAdvice(species)}${bankAdvice(p)}</p>
    </section>`).join('')}
    <div class="row">
      <button class="primary" data-act="settleHere:selected">${sites.map(p=>`<span class="place-${p.id}">Start at ${p.name}</span>`).join('')}</button>
      <button data-act="settleHere:random">Random site</button>
      <button data-act="chooseLand">Choose on satellite map</button>
    </div>
    <p class="place-foot">Pick a pin to preview your solo start. Starting replaces this save. NHD waterways and USGS Landsat 8 greenness from June 2021. Shade, soil and trails are imagined.</p>
  </div>`
}
