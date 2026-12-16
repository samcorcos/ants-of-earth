import {riverLocator,valleyImage} from './frontier-locator.js'
import {formerGate} from './frontier-memory.js'
import {recoveryGround} from './frontier-resettle.js'
import {landmark} from './frontier-landmarks.js'
import {atlasTrail,trailhead} from './frontier-paths.js'
import {natomaMap,sunriseMap,firstCrossing} from './frontier-water.js'
import {riverPreview} from './frontier-sunrise.js'
import {neighboringLandings,offerHelp,supplyTerms} from './frontier-aid.js'
import {carrierChoice,carrierKey} from './frontier-carrier.js'
import {showTrial} from './frontier-trial.js'
import {cropSight} from './frontier-sight.js'
import {renderRegion} from './frontier-map.js'
import {land} from './data/atlas-paths.js'
import {point,worldPins} from './frontier-pins.js'
import {watchCard,watchNews} from './frontier-harvest.js'
import {optIn,shifts} from './frontier-practice.js'
import {repeatFor} from './frontier-rotation.js'
import {willowFor} from './frontier-crossing.js'
import {conditions,invitation,landings,firstTrip,cropRace,seedRace} from './frontier-flight.js'
import {compactPanel,identity,crest} from './frontier-compact.js'
import {mentorHTML,nextLesson,firstLesson} from './founding-plan.js'
// This client consumes public snapshots only. Solo saves, geography, and time
// never cross the frontier boundary. The server decides every order.
import {corridorCard} from './frontier-corridor.js'
import {sharedField,sharedKey,workerField,forager,soilReport} from './shared-field.js'
import {raidCue} from './frontier-raid.js'
import {band} from './frontier-assignment.js'
import {lakePreview} from './frontier-natoma.js'
import {orchardView} from './orchard.js'
import {fieldKey,fieldView,neighbors,bedReport} from './frontier-field.js'
import { icon } from './icons.js'

const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')
const button = (action, label, accent = false, disabled = false) =>
  `<button type="button" data-front="${action}" class="${accent?'f-primary':''}" ${disabled?'disabled':''}>${label}</button>`
const card = (title, content) => `<section><small>${title}</small>${content}</section>`
const owner = (s,id) => id === 0 ? 'Wild' : id === s.me.id ? 'Yours' :
  esc(s.players.find(p=>p.id===id)?.name || 'Colony '+id)
const ally = (s,id) => s.deals.some(d=>d.accepted &&
  ((d.from===s.me.id&&d.to===id)||(d.from===id&&d.to===s.me.id)))
const ai = (s,id) => s.players.find(p=>p.id===id)?.ai
const regionOf = n => n?.region??0
const regions = s => s.regions || [{id:0,name:'Fair Oaks'}]
const regionName = (s,n) => esc(regions(s).find(r=>r.id===regionOf(n))?.name)
const crossings = (s,n) => n.links.map(id=>node(s,id)).filter(other=>other&&regionOf(other)!==regionOf(n))
const color =  (s,id) => !id?'#ead5af': id===s.me.id?'#a8ee8a': ally(s,id)?'#76ebf1':ai(s,id)?'#ff9575':'#dfb5ff'
const distance = (a,b) => (regionOf(a)===regionOf(b)?4:ocean(a,b)?184:64) + Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/4)
const node = (s,id) => s.nodes.find(n=>n.id===id)
const holdings = s => s.nodes.filter(n=>n.owner===s.me.id)
const meter = (glyph, count, label) => `<span>${icon(glyph)}${count} <em>${label}</em></span>`

// A schematic public landscape. No private map data or remote imagery.
function terrain(water) {
  let features = ''
  for (let i=0;i<90;i++) {
    const x = (i*387)%810, y = (i*i*13)%480
    features += `<circle cx="${x}" cy="${y}" r="${15+i%31}" fill="#76a863" opacity=".055"/>`
  }
  return `<svg aria-hidden="true" class="f-ground" viewBox="0 0 800 460" preserveAspectRatio="none">
    <path d="M-40 79Q165 34 290 233T595 290T837 85L836 490H-40Z" fill="#4e5932" opacity=".35"/>
    ${features}
    ${water??`<path id="f-creek" fill="none" d="M385 -22Q467 66 408 128T409 265T375 482" stroke="#0c2124" stroke-width="28"/>
    <use href="#f-creek" stroke="#3c6973" stroke-width="18"/>
    <path d="M385 -22Q467 66 408 128T409 265T375 482" stroke="#427480" fill="none" stroke-width="15"/>`}
    <g stroke="#9eb9ac" opacity=".15" fill="none">
      ${Array.from({length:9},(_,i)=>`<ellipse cx="768" cy="463" rx="${90+i*21}" ry="${60+i*21}"/><ellipse cx="41" cy="-24" rx="${60+i*18}" ry="${70+i*13}"/>`).join('')}
    </g>
  </svg>`
}
const landscape = terrain()
const waters={1:terrain(natomaMap),2:terrain(sunriseMap)}
const arrow = '<svg aria-hidden="true" viewBox="0 0 16 16" style="width:15px;height:15px;vertical-align:middle"><path d="M3 13L13 3M4 3H13V12" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>'
const guardsLabel = n => n.guard==null?'guards unseen':n.guard+(n.guard===1?' guard':' guards')
function directory(s,sites){
  if(sites.length<=12)return ''
  return `<details class="f-list"><summary>Browse all ${sites.length} sites</summary>
    <div>${sites.map(n=>button('list:'+n.id,`${esc(n.name)} · ${owner(s,n.owner)} · ${guardsLabel(n)}`)).join('')}</div>
  </details>`
}
function board(s,from,to,region) {
  const nodes=s.nodes.filter(n=>regionOf(n)===region)
  let links = '', sites = ''
  for (const n of nodes) {
    for (const id of n.links) {
      if (id <= n.id) continue
      const b=node(s,id)
      if (!b||regionOf(b)!==region)continue
      const marked = (from===n&&to===b)||(from===b&&to===n)
      links+=`<line x1="${n.x}%" y1="${n.y}%" x2="${b.x}%" y2="${b.y}%"
        stroke="${marked?'#ffe293':'#d9dbbd73'}" stroke-width="${marked?3:1.6}" stroke-dasharray="${marked?'':'4 5'}"/>`
    }
    const chosen=n===to || (n===from&&!to)
    const condition=n.ground?(n.ground.sown?'Seeded':n.ground.pending?'At risk':'Trampled'):''
    const sight=cropSight(s,n,from)
    const title=esc(n.name)+(condition?' · '+condition:'')+' · '+owner(s,n.owner)+' · '+guardsLabel(n)+' · '+n.yield+' yield'+(sight?' · '+esc(sight.detail):'')
    sites+=`<button data-front="site:${n.id}" aria-pressed="${chosen}" aria-label="${title}"
      title="${title}" style="left:${n.x}%;top:${n.y}%;--team:${color(s,n.owner)}"
      class="f-site ${n===from?'f-from':''} ${chosen?'f-picked':''}">
      <span>${n.siegeUntil>s.tick?'!':''}${icon(n.owner?'home':'food')}${n.guard??'?'}${crossings(s,n).length?arrow:''}</span><b>${esc(n.name)}</b><em>${owner(s,n.owner)} · +${n.yield}${condition?(n.ground.sown?' ↑':' ↓'):''}</em>
      ${sight?'<i class="f-sighting">'+esc(sight.label)+'</i>':''}
    </button>`
  }
  let parties=''
  for(const route of s.routes){
    const a=node(s,route.from),b=node(s,route.to)
    if(!a||!b||regionOf(a)!==region||regionOf(b)!==region)continue
    const pct=1-Math.min(1,Math.max(0,(route.arrival-s.tick)/distance(a,b)))
    parties+=`<circle cx="${a.x+(b.x-a.x)*pct}%" cy="${a.y+(b.y-a.y)*pct}%"
      r="6" stroke="#142117" stroke-width="2" fill="${color(s,route.owner)}"/>`
  }
  return `<div class="f-map f-region-${region} ${nodes.length>12?'f-expanded':''}">${waters[region]??landscape}<svg class="f-lines" aria-hidden="true">${links}${parties}</svg>${sites}</div>
    <div class="f-legend"><span>Guards · ? outside sight</span><span>+ yield per harvest</span><span>${arrow} Border trail · red = AI</span></div>${directory(s,nodes)}`
}

function welcome(){
  return `<article class="f-intro"><div class="f-scene">${landscape}${icon('ant')}</div>
    <small>SHARED REGION · MULTIPLAYER</small><h2>Beyond the yard</h2>
    <p>Prove your colony can weather a raid in a private yard. Send a founder to compete with AI and other players for a stretch of fertile ground.</p>
    <p>Time keeps moving while you are away. You may lose frontier sites, but your sanctuary stays safe. This server creates its own colony and saves progress with a browser cookie. Use the same browser and server to return.</p>
    <p>Joining shares a colony name and public actions. Your solo game and home location stay private.</p>
    ${button('join','Start a server colony',true)}</article>`
}

function sanctuary(s,mentor,following){
  const h=s.me.home
  const risk=h.guards<h.red
  const until=h.turn<3 ? 3-h.turn : 6-h.turn
  const task=(action,title,desc,cost)=>button('yard:'+action,
    '<b>'+title+'</b><span>'+desc+'</span>',false,h.sugar<cost)
  return `<article class="f-intro">
    <small>PRIVATE YARD · TURN ${h.turn+1} OF 6</small>
    <h2>Protect the nursery</h2>
    ${!h.turn&&!following?button('trial','Lead a worker through Red’s raid',true)+'<p>Guide a worker and teach a sister, or use the six nursery orders below. Either path earns 20 stock.</p>':''}
    ${mentorHTML(mentor,s,button,following)}
    <p>Finish six turns with at least <b>3 brood</b> and <b>2 guards</b> to send a founder across the creek.</p>
    <div class="f-meters">${meter('sugar',h.sugar,'sugar')}${meter('brood',h.brood+'/3','brood')}${meter('workers',h.guards+'/2','guards')}</div>
    <div class="f-pressure ${risk?'f-danger':''}">${icon('ant')}<span><b>Red raids after turns 3 and 6</b><br>
      ${risk?'Next attack in '+until+' turn'+(until===1?'':'s')+'. Two guards prevent the theft of 2 sugar.':'The entrance is defended. Send nurses to the brood.'}</span></div>
    <div class="f-actions">
      ${task('forage','Forage','Collect 3 sugar',0)}
      ${task('nurse','Nurse','Tend 1 brood for 2 sugar',2)}
      ${task('defend','Defend','Post 1 guard for 1 sugar',1)}
    </div>
    <p>Sugar fuels workers here. Larval food is already stocked. Each order takes one turn. If Red wins, try again.</p>
  </article>`
}

function planScout(s,n){
  const attack=threats(s)[0]
  return attack?.to===n.id && urgentTrail(s,attack,n)?'':scoutButton(n)
}
function scoutButton(n){
  if(!n?.detour)return ''
  const action=n.detour.freight?.run?'Guide the carrier':n.detour.freight?.auto?'View repeat trips':n.detour.rootClosedUntil>n.detour.readyAt&&n.detour.taught&&n.detour.path[1]===4?'Root blocked · Scout Moss':
    n.detour.taught?'View taught trail':n.detour.path.length>1?'Resume scouting':'Lead a worker'
  return button('field:'+n.id,icon('ant')+action,true)
}

// Dispatch and inspection share one authoritative snapshot. Looking at a
// different map never reveals extra workers, supplies or flight paths.
function record(s,id){
  const events=s.evidence?.find(r=>r.id===id)?.events
  const lost=s.players.find(p=>p.id===id)?.seized
  const legacy=lost&&!events?.some(e=>e.kind==='seizure')?'<div class="f-caution">Seized a harvest watch at '+esc(lost.site)+' · '+stamp(lost.tick)+'</div>':''
  if(!events?.length)return legacy
  const verb={seizure:'took the watch pledged to',hoard:'kept a fig and withheld aid from',switch:'changed sponsors and left',diversion:'diverted aid meant for',aid:'reinforced',trade:'traded with',raid:'raided',capture:'took a nest from',
    'repelled raid':'tried to raid','repelled claim':'tried to take a nest from'}
  return legacy+events.map(e=>{
    const age=s.tick-e.tick
    const when=age<60?age+'s':Math.floor(age/60)+'m'
    return '<div class="'+(e.recent||['seizure','diversion','hoard','switch'].includes(e.kind)?'f-caution':'f-brief')+'">'+when+' ago · '+verb[e.kind]+' '+esc(e.other)+
      ' at '+esc(e.site)+' · '+esc(s.regions[e.region].name)+(e.recent?' · within 5m of pact expiry':'')+'</div>'
  }).join('')
}

function scoutReport(s){
  const watch=s.me.watch, pending=s.routes.find(r=>r.owner===s.me.id && r.type==='watch')
  const rival=s.nodes.filter(n=>n.watched)
  let body=rival.map(n=>{
    const d=n.detour
    const closed=d?.rootClosedUntil>s.tick
    const aid=closed&&!d.freight?.auto&&!d.freight?.run&&d.taught&&d.path[1]===4&&d.readyAt<=s.tick&&n.siegeUntil>s.tick&&n.guard<=5&&n.guard>1
    const note=aid?(s.me.stock>=7?' Clearing sends five guards immediately for six more stock.':
      ' Root relief needs another six stock after clearing.'):''
    return '<p class="f-caution">A scout can see traffic at '+esc(n.name)+' and count guards one trail beyond.'+
      (closed?' Root blocked for up to '+(d.rootClosedUntil-s.tick)+'s. Moss stays open.':'')+note+'</p>'+
      button('sweep:'+n.id,'Clear '+esc(n.name)+' · 1 guard + 1 stock',true,n.guard<2||!s.me.stock)
  }).join('')
  for(const r of s.routes)if(r.type==='watch'&&r.owner!==s.me.id&&!r.cut&&!ally(s,r.owner)){
    const nest=node(s,r.to)
    if(nest?.owner===s.me.id&&(nest.detour?.path[1]===4||nest.detour?.freight?.run))
      body+='<p class="f-caution">Scout approaching '+esc(nest.name)+' in '+routeETA(s,r)+'s. A rival on Root can stop relief. Moss stays open.</p>'
  }
  if(pending)body+='<p>Scout heading to '+esc(node(s,pending.to).name)+' · '+routeETA(s,pending)+'s</p>'
  if(watch){
    const center=node(s,watch.to)
    const contacts=center.links.map(id=>node(s,id)).filter(n=>n?.owner&&n.owner!==s.me.id)
    const crossings=s.routes.filter(r=>r.to===watch.to||r.from===watch.to)
    body+='<p><b>'+esc(center.name)+' · '+(watch.until-s.tick)+'s of watch left</b></p>'+
      (contacts.length?'<p>'+contacts.map(n=>esc(n.name)+' · '+guardsLabel(n)).join('<br>')+'</p>':'')+
      (crossings.map(r=>'<div class="f-brief">'+owner(s,r.owner)+' · '+esc(r.type)+' from '+esc(node(s,r.from).name)+
        ' to '+esc(node(s,r.to).name)+' · '+routeETA(s,r)+'s</div>').join('')||'<p>No passing groups yet.</p>')
    if(center.owner && !ally(s,center.owner) && !ai(s,center.owner) && crossings.some(r=>r.to===center.id && ['raid','claim'].includes(r.type)))
      body+='<p>Offer access under Shared trails to send help, or let the rivals fight.</p>'
  }
  return body?card('SCOUTS',body):''
}

function observedTrail(s,n,from) {
  const sight=cropSight(s,n,from)
  const own=n.owner===s.me.id
  const patch=!own&&from?.owner===s.me.id?workerField(s,n.id):null
  const spill=patch?.sites.includes(from.id)&&patch.crops.find(p=>p.until>s.tick)
  const detail=sight?'<p class="f-sighting-detail">'+esc(sight.detail)+'</p>':''
  if(spill)return detail+'<p class="f-caution">Spilled ration on shared ground · '+(spill.until-s.tick)+'s left</p>'+
    button('ground:'+from.id,'Race for 3 stock from '+esc(from.name),true)
  return detail+(sight&&!own?button('ground:'+sight.home.id,'Forage from '+esc(sight.home.name)):'')
}
function workerStatus(s,n){
  const worker=forager(s,n.id)
  const spill=workerField(s,n.id)?.crops.find(p=>p.until>s.tick)
  const race=spill?'<p class="f-caution">Spilled ration at the '+(spill.x<450?'left':'right')+' seed site · '+(spill.until-s.tick)+'s left. Forage now to race a neighbor for 3 stock.</p>':''
  const fruit=worker?.berryUntil?'<p class="f-brief">Salmonberry · '+(worker.berryUntil-s.tick)+'s of freshness. Select a friendly overseas port.</p>':''
  const who=band(worker)
  const notice=who?'<div class="f-brief">'+esc(who)+'</div>':''
  if(!worker?.auto)return race+fruit+notice
  const duty=worker.duty&&s.me.policy==='guard'?'Recall on danger':worker.wait?'Wait beside the crop':
    worker.duty?'Harvest spare trails':'Repeat one trail'
  return race+fruit+notice+'<div class="f-brief">Gate · '+duty+' · '+worker.earned+' stock delivered<br>'+esc(worker.report)+'</div>'
}

function returnTerms(s){
  const g=s.me.returnSite
  if(g?.until>s.tick)return card('TRUCE · '+esc(g.partner)+' · '+elapsed(g.until-s.tick),
    g.seeded?'Seed delivered. Look for aid during a siege. Other rivals can still attack.':
    'Scatter seed at '+esc(node(s,g.site).name)+' before time runs out or your sponsor may reclaim it.')
  const offers=s.me.grants
  if(!offers?.length)return ''
  const line=o=>button('landing:'+o.id+':'+o.region,regionName(s,o)+' · '+esc(o.name)+' · '+o.rivals+' rival trails')
  return card('RECOVERY OFFERS','<p>A large neighbor offers damaged ground. Choose where to rebuild.</p>'+
    '<details class="f-list"><summary>Inspect '+offers.length+' sites</summary><div>'+offers.map(line).join('')+'</div></details>')
}
function landingAdvice(s,selected) {
  const n=s.me.landing
  if(!n) return ''
  const options=[n.expand?'wild neighbor for expansion':'expect contested expansion',
    n.partner?'player next door for a pact':''].filter(Boolean).join(' · ')
  return '<p><b>'+regionName(s,n)+'</b> · '+options+'</p>'+
    (selected===n.id?'':button('landing:'+n.id+':'+n.region,'Inspect '+esc(n.name),true))
}

function scoutOption(s,n){
  if(n.owner)return ''
  const region=s.regions.find(r=>r.id===n.region)
  if(region.wild<=1)return '<p>No other openings in this region. For early defense, teach the relief trail via Pebbles → Root → Stores.</p>'
  return button('scouted','Scout '+esc(region.name)+' and settle · 8 stock',false,s.me.stock<8)+
    '<p>Let scouts choose a wild site in this region. They avoid approaching claims when possible. If all are threatened, they still settle.</p>'
}

function advanceRelief(s,n) {
  if(!s.me.recovering || n.owner)return ''
  return '<p>Spend one relief team now to start with 12 guards and one team left. Guards need food immediately. A regular landing keeps both teams and two minutes of provisions.</p>'+
    (s.me.policy==='guard'?button('rally','Land with relief · 20 stock',false,s.me.stock<20):
      '<p>Switch to Guard for advance relief.</p>')
}

function elapsed(seconds){
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
}
const stamp=tick=>'Day '+(1+Math.floor(tick/86400))+' · '+elapsed(tick%86400)
function privateHistory(s){
  const pages=Object.values(s.me.milestones??{}).sort((a,b)=>b.tick-a.tick)
  return '<article class="f-book"><div class="f-split"><h2>Colony record</h2>'+button('history','Back to the map')+'</div>'+
    '<p>Private · '+stamp(s.tick)+' world time. Latest events by kind survive the rolling reports.</p>'+
    pages.map(e=>card(stamp(e.tick),'<p>'+esc(e.text)+'</p>'+formerGate(s,e,esc,button)+
      (e.site?button('landing:'+e.site+':'+e.region,'Visit '+regionName(s,e)):''))).join('')+'</article>'
}

function nurseShift(s,n) {
  const shift=s.me.duty
  if(shift)return '<p><b>Nurses at '+esc(node(s,shift.to)?.name)+'</b> · '+elapsed(shift.until-s.tick)+' left. '+
    2*shift.calls+' reserve guards called for '+(12+5*shift.calls)+' total stock. Expansion, raids and Harvest paused.</p>'+
    button('duty:stop:'+shift.to,'Stand down')+'<p class="f-brief">Next call · '+stamp(s.me.dutyReady)+'</p>'
  if(s.me.policy!=='guard'||!n)return ''
  if(s.me.dutyReady>s.tick)return '<p>Nurses rest until '+stamp(s.me.dutyReady)+'.</p>'
  const wait=Math.max(0,n.readyAt-s.tick)
  return '<p><b>Nurse shift · '+esc(n.name)+'</b> · 8 hours, once per world day. Pauses expansion, raids and Harvest. Under siege below 9 guards, spend 5 stock per harvest to call 2 reserve guards while leaving 12 in store.</p>'+
    button('duty:start:'+n.id,wait?'Nest matures in '+wait+'s':'Call nurses · 12 stock',false,wait>0||s.me.stock<12)
}

function plans(s,from,to){
  const own=holdings(s)
  const picked=to||from
  const labor = s.me.stock
  if(!picked)return card('FOUND A COLONY','<h2>Choose a wild site</h2><p>High yield supports growth. Look for a second source along a connected trail before settling.</p>'+landingAdvice(s))
  let advice='Send another wave before recovery.'
  if(picked.owner===s.me.id||ally(s,picked.owner))advice='Send supply to defend.'
  if(picked.detour)advice=picked.detour.taught?'A relief trail is marked.':'Lead a worker to open a relief trail.'
  const siege=picked.siegeUntil>s.tick
    ? '<p class="f-caution">Under siege. Guard growth paused for '+(picked.siegeUntil-s.tick)+'s. '+advice+'</p>'
    : ''
  const offer=!own.length&&s.me.grants?.find(o=>o.id===picked.id)
  const gates=crossings(s,picked).map(n=>button('cross:'+n.id,arrow+regionName(s,n)+' · '+esc(n.name)+' · '+distance(n,picked)+'s')).join('')
  const orchard=picked.orchard&&node(s,picked.orchard.peer)?.orchard
    ?button('orchardView',icon('food')+'Orchard crossing · '+esc(picked.orchard.crop)):''
  const heading = `<h2>${esc(picked.name)}</h2><div class="f-brief">${owner(s,picked.owner)} · ${guardsLabel(picked)} · +${picked.yield} stock</div>`+
    (picked.truce?'<p class="f-brief">Truce with '+esc(picked.truce.partner)+' · '+elapsed(picked.truce.until-s.tick)+'</p>':'')+
    lakePreview(picked)+riverPreview(picked,s.tick)+(picked.footing?'<p class="f-brief">'+conditions(picked)+'</p>':'')+
    (soilReport(picked,s.tick)?'<p class="f-brief">'+soilReport(picked,s.tick)+'</p>':'')+
    (picked.food?'<div class="f-brief">Next harvest · '+picked.food.gross+' income · '+picked.food.demand+' stock to feed guards</div>':'')+
    (picked.guard==null?'<p>Guards unseen. Settle next door, make a pact or watch a nearby junction.</p>':'')+
    (picked.owner&&picked.owner!==s.me.id?record(s,picked.owner):'')+
    (s.players.find(p=>p.id===picked.owner)?.raider?
      '<p class="f-brief">This rival raids isolated nests. Linking a second nest can draw a takeover attempt.</p>':'')+
    bedReport(s,picked,esc)+(picked===from?aphidAdvice(s,from):'')+siege+observedTrail(s,picked,from)+(picked.owner===s.me.id && workerField(s,picked.id)?
      button('ground:'+picked.id,icon('food')+'Forage as a worker',true)+workerStatus(s,picked):'')+planScout(s,picked)+orchard+(offer?'':gates)
  if(!own.length){
    const g=offer
    const ground=g&&recoveryGround(s,picked)
    if(g)return card('REBUILD FOR '+esc(g.partner),heading+
      (ground?'<p class="f-brief">'+esc(ground)+'</p>':'')+
      '<p>Pay 8 stock to found and 12 to '+esc(g.partner)+'. Start with five guards. One transfer per 24h.</p>'+
      '<p>Lead a worker. Carry home a seed with scattering on in 5 minutes. Earn a 24h truce from founding and up to three relief teams if available. Neither side can attack the other. Other rivals can attack at any time.</p>'+
      '<p class="f-caution">Miss the deadline and your sponsor may take the nest back.</p>'+
      button('resettle:'+g.id+':'+g.host+'-'+g.tenure,'Rebuild '+esc(picked.name)+' · 20 stock',true,labor<20)+gates)
    const canFound = !picked.owner && labor>=8
    const msg=picked.owner?'Only wild sites can take a new founder.':labor<8?'Your sanctuary adds 1 stock every 15 seconds.':'Found here with five guards. Rival players and AI can take this site.'
    return card('FOUND A COLONY',heading+'<p>'+msg+'</p>'+button('found','Settle here · 8 stock',true,!canFound)+scoutOption(s,picked)+advanceRelief(s,picked)+landingAdvice(s,picked.id))
  }
  if(!from||!to){
    const aid=!threats(s).length&&offerHelp(s,from,{distance,button,esc})
    return card('DEPARTURE',heading+(aid||crowdAdvice(s,from)||'<p>Choose a linked destination to expand, raid or send help. Leave at least one guard behind.</p>'))
  }
  const adjacent=from.links.includes(to.id)
  const friendly=to.owner===s.me.id||ally(s,to.owner)
  const change=to.owner===s.me.id?button('source','Depart from here'):''
  const leg=adjacent?`${distance(from,to)}s from ${esc(from.name)}`:'No trail from '+esc(from.name)
  const order=(type,label,n)=>button(type,label+' · '+n+' stock',true,from.guard<=n||labor<n||s.me.duty&&['claim','raid'].includes(type))
  let orders=''
  if(adjacent){
    if(!to.owner && (s.wild??s.nodes.filter(n=>!n.owner).length)===1){
      orders='<p>The last wild site is reserved for new founders. Select a rival nest to contest instead.</p>'
    }else if(friendly){
      if(regionOf(from)!==regionOf(to)){
        const value=ocean(from,to)?8:4
        const gain=to.owner===s.me.id?2*value+' stock for your colony':value+' stock each'
        const forecast=arrivalSeason(s,to,distance(from,to))
        const bonus=ocean(from,to)?' Each end calls 1 extra reserve guard per site each harvest for 90s. Arrival season · '+esc(forecast)+'.':''
        const treaty=s.deals.find(d=>d.accepted&&(d.from===to.owner||d.to===to.owner))
        const expires=treaty && treaty.expires<=s.tick+distance(from,to)
        orders='<p>Send 3 guards for '+gain+' if both ends remain friendly and unchanged on arrival.'+bonus+'</p>'+
          (expires?'<p class="f-caution">Your pact expires before arrival. Renew access in time or lose the shipment.</p>':'')+order('trade','Trade',3)
        const berry=forager(s,from.id)?.berryUntil
        if(berry) {
          const time=berry-s.tick-distance(from,to)
          orders+=time>0?'<p>Include fruit for up to 3 extra guards at arrival. Send within '+time+'s. Losing either port ruins the shipment.</p>'+
            order('trade:berry','Trade with fruit',3):'<p class="f-caution">Fruit would spoil on this crossing. Trade without it or eat at home.</p>'
        }
      }
      if(to.ground && !to.ground.sown){
        const busy=s.routes.some(r=>r.type==='reseed'&&r.owner===s.me.id&&r.to===to.id)
        orders+=busy?'<p>A seed party is already on its way.</p>':from.ground?'<p>Send seeds from healthy ground.</p>':
          '<p>Send 5 guards to scatter seeds. Here, rain restores one layer of forage. The trip fails if access or ownership changes or another party scatters first.</p>'+order('reseed','Send seed party',5)
      }
      const terms=supplyTerms(s,from,to,distance(from,to))
      orders+='<p>Send 5 guards to reinforce this nest, up to 12.'+(terms?' '+terms:'')+'</p>'+order('supply','Supply',5)
    }else if(s.me.returnSite?.host===to.owner&&s.me.returnSite.until>s.tick){
      orders='<p>Your recovery truce prevents attacks on this sponsor.</p>'
    }else if(s.me.harvest?.signed!=null&&s.me.harvest.people.includes(to.owner)){
      orders='<p>Stand down from your harvest watch before attacking another member.</p>'
    }else{
      orders='<p>'+claimsPreview(s,from,to)+' Send 5 guards. Outnumber defenders to capture, or remove 5 and halt growth for 75s.</p>'+waveCost(s,from,to)+order('claim','Claim',5)
      if(cropSight(s,to,from)?.waiting)orders+='<p class="f-brief">A raid may draw her away before pickup if she follows Guard. She could stay put.</p>'
      if(to.owner)orders+='<p>Send 3 guards. Raid for up to 5 stock against fewer than 4 defenders, or remove 2 guards and pause their growth for 75s.</p>'+order('raid','Raid',3)
    }
    if(!friendly&&!s.me.watch&&!s.routes.some(r=>r.owner===s.me.id&&r.type==='watch')){
      orders+='<p>Send 1 guard to watch traffic and guards for 75s. A hostile scout blocks Root relief and sap until cleared. Moss stays open.</p>'+
        order('watch','Send a scout',1)
    }
    if(from.guard<=5||labor<5)orders+='<p class="f-caution">Leave one guard behind. Harvest every 15 seconds. Sieges pause guard growth.</p>'
  }else orders='<p>Reach this site from a neighboring colony first.</p>'
  return card(leg,heading+orders+change+button('reset','Back to '+esc(from.name)))
}

function pantry(s){
  const f=s.me.food
  if(!f)return ''
  const change=(f.net>0?'+':'')+f.net
  const forecast='Next harvest · '+change+' stock → '+f.nextStock
  const warning=f.shortage?' Reserves low. Large nests send spare guards to forage.':''
  const cost='Income '+f.gross+' · feeding guards costs '+f.paid+' stock.'+
    (f.nursing?' Nurse shift costs '+f.nursing+' stock.':'')+
    (s.me.pledge?' '+s.me.pledge+' stock reserved for relief.':'')
  return '<p class="'+(f.shortage?'f-caution':'f-brief')+'"><strong>'+forecast+'</strong><br>'+cost+warning+'</p>'
}

function outpost(s){
  if(!('outpost' in s.me))return ''
  const active=!!s.me.outpost
  return card('OUTPOSTS · '+(active?'AUTOMATIC':'MANUAL'),
    '<p>With one nest, send a founder to a wild neighbor. With several, reinforce a threatened nest. Never attack.</p>'+
    '<p class="f-report">'+esc(s.me.outpostReport)+'</p>'+
    button('outpost:'+(active?'off':'on'),active?'Stop automatic trips':'Allow automatic trips',!active)+
    '<div class="f-brief">Each trip costs 5 guards and 5 stock. Keep at least 5 guards at home and 12 stock in reserve. A second nest ends last-site rallies.'+
    (active?' Trips already underway will finish.':'')+'</div>')
}

function diplomacy(s){
  const people = s.players.filter(p=>!p.ai && p.id!==s.me.id)
  const rows = people.map(p=>{
    const deal=s.deals.find(d=>(d.from===p.id&&d.to===s.me.id)||(d.to===p.id&&d.from===s.me.id))
    const label=!deal?button('offer:'+p.id,'Offer access'):
      !deal.accepted&&deal.to===s.me.id?button('accept:'+p.id,'Accept',true):
      (deal.accepted?'Allied':'Pending')+' · '+Math.max(0,deal.expires-s.tick)+'s'
    const titles=charters(s).filter(c=>p.earned?.includes(c.species)).map(c=>esc(c.title))
    return `<div class="f-split"><b>${crest(p)} ${esc(p.name)}${titles.length?'<small>'+titles.join(' · ')+'</small>':''}</b>${label}</div>${record(s,p.id)}`
  }).join('')
  return card('SHARED TRAILS', '<p>Five minutes of mutual access. Send reinforcements, trade across borders, share movements and suspend attacks. Link two treaty neighbors to relay five guards. Recent encounters show the last two hostile acts and two deliveries.</p>'+
    (rows||'<p>Open this server in a separate browser profile and qualify another colony to negotiate.</p>'))
}

const ocean = (a,b) => regionOf(a)!==regionOf(b) && Math.max(regionOf(a),regionOf(b))>=4
const routeETA = (s,r) => Math.max(0,r.arrival-s.tick)
const territory = (s,r) => r.owned??s.nodes.filter(n=>n.owner===s.me.id&&regionOf(n)===r.id).length
const season = r => r.changeIn ? esc(r.season)+' · '+r.changeIn+'s' : 'Mild'
function regionButton(s,r,active){
  const own=territory(s,r)
  const wild=r.wild??s.nodes.filter(n=>!n.owner&&regionOf(n)===r.id).length
  const news=r.incoming?'<b class="f-attack">'+r.incoming+' incoming</b>':own+' yours · '+wild+' wild'
  return button('region:'+r.id,esc(r.name)+'<span>'+news+'</span>',active)
}
function atlas(s,current,selected){
  const all=regions(s)
  let paths='',pins='',cards=''
  const labels=worldPins(all)
  for(const [i,r] of all.entries()){
    const [x,y]=point(r)
    const own=territory(s,r)
    const focus=r===current
    const table=r.incoming?'f-alert':own?'f-owned':''
    const tag='data-front="region:'+r.id+'" class="'+table+(focus?' f-current':'')+'"'
    pins+='<button '+tag+' aria-label="'+esc(r.name)+'" title="'+esc(r.name)+'" style="'+labels.styles[i]+'">'+(r.id+1)+'</button>'
    for(const id of r.links??[]){
      const to=all.find(item=>item.id===id)
      if(!to||id<r.id||(all.length>16&&!focus&&id!==current.id))continue
      const [ex,ey]=point(to)
      const stroke=focus||id===current.id?'#ffe080':'#d8ecde90'
      const dx=ex-x>450?-900:ex-x< -450?900:0
      for(const wrap of dx?[0,-dx]:[0]){
        paths+='<path stroke="'+stroke+'" stroke-width="2.5" stroke-dasharray="6 5" d="M'+(x+wrap)+' '+y+'L'+(ex+wrap+dx)+' '+ey+'"/>'
      }
    }
    cards+='<button '+tag+'><strong>'+(r.id+1)+'. '+esc(r.name)+'</strong><span>'+season(r)+' · '+(r.wild??0)+' wild</span><span>'+
      (r.incoming?'Under attack · '+r.incoming:own+' yours · '+(r.hostiles??0)+' hostile')+'</span></button>'
  }
  return `<div class="f-atlas${all.length>16?' f-crowded':''}"><div>
    <div class="f-split"><h2>Crossing oceans</h2>${button('atlas','Return to '+esc(current.name))}</div>
    <div class="f-world"><svg aria-hidden="true" viewBox="0 0 900 450">
      <path fill="#47694a" stroke="#93b87f" d="${land}"/>${paths}${labels.lines}</svg>${pins}</div>
    ${atlasTrail(s,selected,threats(s),esc,button)}
    <p>Lead a worker from any nest. Find Lake Natoma in Folsom Lake (2) and Sunrise crossing in American River (3). ${all.length>16?'Dashed routes connect your selected region.':'Follow dashed routes to other ports.'} Protect both sites through the entire crossing to earn stock and 90 seconds of extra guards. A treaty can expire mid-voyage.</p>
    <div class="f-brief">Gold marks your view, green your holdings and red an attack. Bloom gives +1 stock per site each harvest. Fine lines point to approximate regions on Natural Earth. Sites and voyages are fictional.</div>
  </div><div class="f-index">${cards}</div></div>`
}

function threats(s){
  return s.routes.filter(r=>!r.outpost&&node(s,r.to)?.owner===s.me.id&&r.owner!==s.me.id&&
      !ally(s,r.owner)&&['raid','claim'].includes(r.type)).sort((a,b)=>a.arrival-b.arrival)
}
function travel(s,region,from,to){
  const voyages=s.routes.filter(r=>r.owner===s.me.id&&regionOf(node(s,r.from))!==regionOf(node(s,r.to)))
  const manifests=voyages.slice(0,3).map(r=>{
    const to=node(s,r.to)
    const eta=routeETA(s,r)
    return '<div class="f-sailing"><span>'+esc(r.type)+' · '+esc(to.name)+'</span><strong>'+eta+'s</strong></div>'
  }).join('')
  if(manifests)return card('CROSSINGS IN PROGRESS',manifests)
  if(!from||to||regionOf(from)===region)return ''
  const links=regions(s).find(r=>r.id===region).links||[]
  return '<section class="f-border"><small>GETTING HERE</small><p>Select a border trail from a linked region. Each crossing risks the guards you leave at home.</p>'+
    links.map(id=>button('via:'+id,arrow+esc(regions(s).find(r=>r.id===id).name))).join('')+'</section>'
}
// Rank only visible rivals. A player has to inspect the site and explicitly
// order each wave. An ally or a human neighbor is never a suggested target.
export function crowdTarget(s,from){
  if(!from || from.owner!==s.me.id || s.wild!==1 || holdings(s).length!==1 ||
    s.me.duty || from.siegeUntil>s.tick || threats(s).length)return
  return from.links.map(id=>node(s,id)).filter(n=>n && n.region===from.region &&
    n.guard!=null && ai(s,n.owner) && !ally(s,n.owner))
    .sort((a,b)=>b.yield-a.yield || a.guard-b.guard)[0]
}
function aphidAdvice(s,from){
  const option=neighbors(s,from)[0]
  if(!option || threats(s).length)return ''
  const {peer,pact,bid}=option
  const partner=esc(peer.name)
  const mission=bid?.from===from.id||bid?.to===from.id && bid.back?'Worker sent. Check progress in the worker view.':
    bid?.to===from.id&&bid.material==='Moss'&&from.detour.rootClosedUntil>s.tick?partner+' sent Moss. Clear the scout or wait for Root sap.':
    bid?.to===from.id?partner+' sent '+bid.material+'. Send a worker via '+(bid.material==='Root'?'Moss':'Root')+' to help.':
    pact?.accepted&&from.detour.freight?.auto?'Send a worker on the carriers’ return trail.':
    pact?.accepted?'Guide a scout to Stores or teach a carrier’s return. Moss brings shelter and Root brings sap.':
    'Find '+owner(s,peer.owner)+' under Shared trails. A five-minute pact lets you both send workers.'
  return '<p><strong>Share aphids with '+partner+'</strong> · '+mission+'</p>'
}
function crowdAdvice(s,from){
  const target=crowdTarget(s,from)
  if(!target)return ''
  return '<p>The last wild site is reserved for founders. Automatic outposts won’t attack. '+
    esc(target.name)+' yields '+target.yield+' stock and has '+guardsLabel(target)+
    '. A second nest ends last-nest rallies.</p>'+button('alert:'+target.id,'Inspect '+esc(target.name))
}
function waveCost(s,from,to){
  if(s.wild!==1 || to.guard==null || !ai(s,to.owner) || s.me.duty || holdings(s).length!==1)return ''
  const needed=Math.floor(to.guard/5)+1
  const send=Math.max(0,Math.min(needed,Math.floor((from.guard-1)/5),Math.floor(s.me.stock/5)))
  const left=from.guard-5*send
  const cost=send?'Sending '+send+' now costs '+5*send+' stock and leaves '+left+' at home.':'Keep one guard at home.'
  return '<p>Against these guards alone, plan for '+needed+(needed===1?' wave':' waves')+' in total. '+cost+'</p>'
}
function urgentTrail(s,attack,dest){
  const count=threats(s).filter(r=>r.type==='claim' && r.to===dest.id && r.arrival===attack.arrival).length
  if(count<2)return false
  const d=dest.detour
  let tip=''
  if(d?.rootClosedUntil>attack.arrival){
    tip=' Root is blocked. Moss brings 3 guards for 3 stock below five defenders.'
  }else if(d && !d.taught && d.path.length===1 && d.readyAt<=attack.arrival){
    tip=' Teach before arrival. Pebbles → Root → Stores can bring 5 guards for 6 stock. Moss brings 3 for 3. Relief needs a siege and fewer than 5 guards.'
  }
  return '<p>'+count+' claims together.'+tip+'</p>'
}
function dispatches(s,picked){
  const attacks=threats(s),attack=attacks[0]
  if(!attack)return ''
  const dest=node(s,attack.to)
  const cue=raidCue(s,dest,attacks)
  const urgent=urgentTrail(s,attack,dest)
  const support=holdings(s).filter(n=>n.links.includes(dest.id)&&n.guard>5&&distance(n,dest)<routeETA(s,attack))
    .sort((a,b)=>distance(a,dest)-distance(b,dest))[0]
  return '<section class="f-warning"><small>INCOMING '+esc(attack.type.toUpperCase())+' · '+routeETA(s,attack)+'s</small>'+
    '<p>'+owner(s,attack.owner)+' is heading for '+esc(dest.name)+' · '+guardsLabel(dest)+'.</p>'+
    (cue?'<p>'+esc(cue)+'</p>':'')+(urgent||'')+(urgent||dest!==picked?scoutButton(dest):'')+(support?button('rescue:'+support.id+':'+dest.id,'Plan relief from '+esc(support.name),true):
      button('alert:'+dest.id,'View '+esc(dest.name)))+'</section>'
}
function claimsPreview(s,from,to){
  const arrival=s.tick+distance(from,to)
  const h=s.me.harvest
  if(h?.signed!=null&&arrival<h.until&&s.routes.some(r=>r.to===to.id&&r.type==='claim'&&
    r.owner!==s.me.id&&h.people.includes(r.owner)&&r.arrival<=arrival))
    return 'A watch member may get here first. If they take this site, the watch prevents combat. You still spend guards and stock.'
  if(s.routes.some(r=>r.to===to.id&&r.arrival<=arrival))return 'Another group reaches this site first. Its defenses may change.'
  if(!to.owner)return 'No defenders here. Five guards can establish an outpost.'
  const low=Math.floor((arrival-1)/15)-Math.floor(Math.max(s.tick,(to.siegeUntil??0)-1)/15)
  const cycles=Math.max(0,low)
  const min=Math.min(12,to.guard+cycles)
  const max=Math.min(12,to.guard+cycles*3)
  if(min>=5)return 'Expect resistance. One wave can weaken the site for the next.'
  if(max>=5)return 'The next harvest could bring enough defenders to hold off one wave.'
  return 'Likely to fall to one wave unless reinforced.'
}

// A charter gives the same world a different goal. Only server-confirmed
// results enter the record. This screen never reads a solo lineage or save.
const charters = s => s.me.charters??[]
const activeCharter = s => charters(s).find(c=>c.species===s.me.charter)
function charterLabel(s){
  const c=activeCharter(s)
  if(!c)return 'Choose a charter'
  return esc(c.title)+' · '+(c.earnedAt!=null?'Earned':c.count+'/'+c.goal)
}
function emblem(key){
  const designs={
    trail:['#a6deea','M5 35V24Q26 1 47 24V35M5 27Q26 8 47 27M12 18V7M40 18V7M4 39q6-5 12 0t12 0t12 0t10 0'],
    guard:['#ffb888','M26 5Q13 13 7 13Q7 35 26 45Q45 35 45 13Q39 13 26 5ZM14 25Q26 14 38 25Q26 36 14 25ZM26 21a4 4 0 1 0 .1 0'],
    seed:['#f8d275','M26 45V13M24 35Q9 35 8 21Q23 22 24 35ZM28 30Q29 16 43 15Q42 29 28 30ZM26 21Q16 12 26 4Q36 12 26 21Z'],
    fungus:['#d8b5f5','M7 28Q26-8 45 28ZM23 29L18 43H34L29 29M15 27Q18 22 26 21Q34 22 37 27M12 35L5 42M40 35L47 42']
  }
  const [color,path]=designs[key]??designs.trail
  return `<svg class="f-seal" aria-hidden="true" viewBox="0 0 52 52">
    <circle cx="26" cy="26" r="25" stroke="${color}" fill="#0c201d"/>
    <path d="${path}" stroke="${color}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
function arrivalSeason(s,to,eta){
  const r=regions(s).find(p=>p.id===regionOf(to))
  if(!r?.changeIn||eta<r.changeIn)return r?.season
  // Seasonal crossings take less than the 300s between changes.
  return r.season==='Bloom'?'Dry':'Bloom'
}
function counsel(s){
  const c=activeCharter(s)
  if(!c)return 'Select a goal below. You can change it while an expedition is on the move.'
  if(c.earnedAt!=null)return 'Your record at '+esc(c.site)+' survives even if another colony takes it. Choose a different goal to earn another title.'
  const mine=holdings(s)
  if(!mine.length)return 'Your nursery is safe. Choose a wild site near a border to reopen distant trade or settle beside a rival to challenge their advance.'
  if(c.species==='guard'){
    return threats(s).length?'An attack is coming. Send guards before the expedition reaches you.':'Watch the trails for a raid or claim. Keep your sites staffed. Guard recruits twice as quickly as Harvest.'
  }
  const pairs=mine.flatMap(a=>a.links.map(id=>[a,node(s,id)])).filter(([,b])=>b)
  const allied=([,b])=>ally(s,b.owner)
  const overseas=([a,b])=>ocean(a,b)
  const gateway=([a,b])=>a.region!==b.region
  const yours=([,b])=>b.owner===s.me.id
  const reinforced=([,b])=>b.guard===12
  const bloom=([a,b])=>arrivalSeason(s,b,distance(a,b))==='Bloom'
  let pair,advice
  if(c.species==='fungus'){
    pair=pairs.find(p=>allied(p)&&!reinforced(p))
    advice=pair?'Send five guards. If the nest fills before arrival, you will need to try again.':'Negotiate a pact with a player on an adjacent site. Look for a nest that just sent a party away.'
  }else if(c.species==='seed'){
    const options=pairs.filter(p=>overseas(p)&&(allied(p)||yours(p)))
    pair=options.find(bloom)??options[0]??pairs.find(overseas)
    advice=!pair?'Gain a foothold on a long crossing, like the one between Folsom Lake and Vancouver Island.':
      !options.length?'Capture the far port or negotiate with its owner. A voyage needs friendly ports at both ends.':
      bloom(pair)?'A trade sent now should arrive in Bloom. Protect both ports until then.':'A trade sent now would arrive in Dry. Check the season before committing guards.'
  }else{
    pair=pairs.find(p=>gateway(p)&&yours(p))??pairs.find(gateway)
    advice=!pair?'Take a border site marked with an arrow. You need nests on both ends.':
      yours(pair)?'Trade between these nests. Keep both ends until arrival.':'Establish your own nest across this border before trading.'
  }
  if(!pair)return advice
  const [a,b]=pair
  return advice+button('rescue:'+a.id+':'+b.id,'Plan · '+esc(a.name)+' to '+esc(b.name))
}
function lineageBook(s,current){
  const cards=charters(s).map(c=>{
    const active=c.species===s.me.charter
    const done=c.earnedAt!=null
    const progress=done?'Earned at '+esc(c.site):c.count+' / '+c.goal+' completed'
    return `<section class="${active?'f-selected':''}">
      ${emblem(c.species)}<h2>${esc(c.title)}</h2>
      <span>${progress}</span><p>${esc(c.hint)}</p>
      ${button('charter:'+c.species,active?'Active goal':'Choose goal',active,active)}
    </section>`
  }).join('')
  const honors=(s.honors??[]).map(h=>'<li><strong>'+esc(h.name)+'</strong> · '+esc(h.title)+' at '+esc(h.site)+'</li>').join('')
  return `<article class="f-book">
    <div class="f-split"><h2>Lineage charters</h2>${button('book','Return to '+esc(current.name))}</div>
    <p>Work toward one public title at a time. The active goal counts when a party arrives. Changing goals preserves progress. Titles give no combat bonus.</p>
    ${identity(s,button)}
    <div class="f-goals">${cards}</div>
    <div class="f-pages">
      ${card('YOUR NEXT MOVE',counsel(s))}
      ${watchNews(s,{card,esc,stamp})}
      ${card('HONORS · '+esc(current.name),'<ul>'+(honors||'<li>No titles earned here yet.</li>')+'</ul>')}
    </div>
  </article>`
}

function shared(s,from,to,region,global,role) {
  const current=regions(s).find(r=>r.id===region)
  if(global==='book')return lineageBook(s,current)
  if(global==='history')return privateHistory(s)
  if(global)return atlas(s,current,to?.owner===s.me.id?to:from)
  const all=regions(s)
  const nearby=[...new Set([current.id,...(current.links??[]),...all.filter(r=>r.incoming||r.owned).map(r=>r.id),...all.map(r=>r.id)])]
  const tabs=button('atlas',icon('map')+'World · '+all.length)+nearby.slice(0,3).map(id=>regionButton(s,all.find(r=>r.id===id),id===current.id)).join('')
  const weather=current.changeIn ? ' · '+season(current)+(current.season==='Bloom'?' (+1 stock/site)':''):''
  const bonus=current.bonusUntil>s.tick?' · Trade +1 guard/site for '+(current.bonusUntil-s.tick)+'s':''
  const departure=from && regionOf(from)!==region ?
    button('return','Return to '+esc(from.name)+' · '+guardsLabel(from)) : ''

  const nearbyPact=neighboringLandings(s,region,to?.id,{distance,owner,button,esc})
  const watch=watchCard(s,from,{card,button,node,esc,ally,elapsed,forager})
  const relief=corridorCard(s,from,to,{card,button,node,owner,esc,distance,ally,regionName})
  const own = holdings(s)
  const guards=s.me.policy==='guard'
  const party=s.routes.map(r=>`<li><b>${owner(s,r.owner)} · ${esc(r.berryUntil?'fruit trade':r.type)}</b> to ${regionName(s,node(s,r.to))} · ${esc(node(s,r.to)?.name)} · ${Math.max(0,r.arrival-s.tick)}s</li>`).join('')
  const reports=[...new Set([...(s.me.chronicle??[]),...s.log])]
  const log=reports.map(line=>'<li>'+esc(line)+'</li>').join('')
  return `<nav class="f-regions">${tabs}</nav><div class="f-grid"><div>
    <div class="f-split"><div><h2>${esc(current.name)}</h2><div class="f-brief">${esc(current.climate)}${weather}${bonus}</div></div>
      <div class="f-meters">${charters(s).length?button('book',charterLabel(s)):''}${meter('home',own.length,own.length===1?'site':'sites')}${meter('sugar',s.me.stock,'stock')}</div>
    </div>
    ${current.id===4?'<p class="f-brief">Ridge and Verge share a salmonberry shore. Runoff blocks the western shortcut in Bloom. Hold a port to lead a worker.</p>':''}
    ${board(s,from,to,region)}
    ${riverLocator(s,button)}
    <div class="f-logs">
      ${card('ON THE MOVE','<ul>'+(party||'<li>No groups in sight</li>')+'</ul>')}
      ${card('COLONY HISTORY · LATEST FIRST',(s.me.milestones?button('history','Private record'):'')+'<ul>'+(log||'<li>No reports yet</li>')+'</ul>')}
    </div>
  </div><div>
    ${!own.length&&s.me.milestones?.defeat?card('SAFE IN THE NURSERY','<p>'+esc(s.me.milestones.defeat.text)+' Your brood survived.</p>'+button('history','Review the loss')+nearbyPact):''}
    ${returnTerms(s)}
    ${s.me.harvest?watch:''}
    ${s.me.corridor?relief:''}${scoutReport(s)}${dispatches(s,to||from)}${departure}${travel(s,region,from,to)}${from&&!to&&regionOf(from)!==region?'':plans(s,from,to)}
    ${compactPanel(s,from,to,{card,button,node,esc,record,distance})}
    ${s.me.harvest?'':watch}
    ${s.me.corridor?'':relief}
    ${card('STANDING ORDERS',`
      <div class="f-options">${button('policy:guard','Guard',guards,guards)}${button('policy:harvest','Harvest',!guards,!guards||!!s.me.duty)}</div>
      <p>${guards?'Each site calls 2 reserve guards and brings in its yield.':'Each site calls 1 reserve guard and brings in twice its yield.'} Your sanctuary adds 1 stock.</p>
      ${guards?'<p>Last site only · After maturity (2 min or advance relief) and a full garrison, a repelled attack leaving fewer than 5 guards spends 12 stock to restore all 12 and lift the siege. <strong>Relief teams left · '+(s.me.relief??2)+'/2</strong></p>':''}
      ${pantry(s)}
      ${shifts(s,role,esc,button)}
      ${nurseShift(s,to?.owner===s.me.id?to:from)}
      <div class="f-brief">Next harvest in ${15-(s.tick%15)}s · up to 12 guards per site and 80 stock.</div>`)}
    ${outpost(s)}
    ${diplomacy(s)}
  </div></div>`
}

// Only monitor a world that the player opened in this page. No requests
// during ordinary solo play or after the authenticated session changes.
let stopMonitor, jump
export function disconnectFrontier(){
  stopMonitor?.()
  stopMonitor=null
  jump=null
}
function monitor(id){
  const panel=document.createElement('aside')
  panel.id='frontierAlarm'
  panel.hidden=true
  panel.className='glass'
  panel.innerHTML='<button data-act="frontier"></button><button aria-label="Dismiss this warning">×</button>'
  document.body.append(panel)
  let timer,stopped=false,ctrl,alert,ignored
  stopMonitor=()=>{
    stopped=true
    clearTimeout(timer)
    ctrl?.abort()
    panel.remove()
  }
  panel.firstChild.onclick=()=>{jump=alert}
  panel.lastChild.onclick=()=>{ignored=alert.key;panel.hidden=true}
  async function poll(){
    if(stopped)return
    if(document.hidden){
      panel.hidden=true
      timer=setTimeout(poll,2000)
      return
    }
    ctrl=new AbortController()
    const timeout=setTimeout(()=>ctrl.abort(),8000)
    let wait=2000
    try{
      const res=await fetch('/api/state',{headers:{'X-Ants-Region':'home'},
        signal:ctrl.signal,credentials:'same-origin',cache:'no-store',redirect:'error'})
      if(stopped)return
      if(res.status===401)return stopMonitor()
      if(!res.ok)throw Error()
      const s=await res.json()
      if(stopped)return
      if(s.me.id!==id)return stopMonitor()
      const arrivals=threats(s)
      const r=arrivals[0]
      const key=r&&[r.owner,r.to,r.arrival].join('-')
      panel.hidden=!r||key===ignored
      if(panel.hidden)return
      const site=node(s,r.to)
      const worker=forager(s,r.to)
      alert={key,id:r.to,region:site.region,worker:!!worker}
      const action=worker?.away&&!worker.returning?'Lead worker':worker?'View worker':'Defend'
      const waves=arrivals.filter(a=>a.to===r.to && a.arrival===r.arrival).length
      const danger=waves>1?waves+' waves':r.type
      panel.firstChild.textContent='Frontier · '+site.name+' · '+danger+' in '+routeETA(s,r)+'s · '+action+' →'
    }catch{
      panel.hidden=true
      wait=8000
    }finally{
      clearTimeout(timeout)
      if(!stopped)timer=setTimeout(poll,wait)
    }
  }
  poll()
}

export function openFrontier(onClose,mentor=null,flight=null) {
  const renderedShifts=new WeakMap()
  // A live defense alert already belongs to a connected session.
  if(jump)flight=null
  let choosing=!!flight, manual=false
  let lesson=null
  if(document.querySelector('#frontier'))return
  const popup=document.createElement('dialog')
  popup.id='frontier'
  valleyImage(popup)
  popup.setAttribute('aria-labelledby','f-heading')
  popup.innerHTML=`<div class="f-top">${icon('ant')}<div>
    <small id="f-heading">SHARED FRONTIER · SITE-LEVEL EXPERIMENT</small><span id="f-who">Private yard</span>
    </div><div id="f-connection">Connecting…</div>${button('leave',flight?'Back to yard':'Back to solo')}</div>
    <div class="f-notice" role="status"></div><main></main>`
  document.body.append(popup)
  popup.showModal()
  let lastReply=0, nextCorrection=0
  let s=null, origin=null, target=null, busy=false, done=false, timer=0, pending=null
  let region=null, queued=null, global=false, switching=false
  let abortOpening
  let fieldId=null, field=null, practice=''
  if(jump){
    origin=jump.id
    region=jump.region
    if(jump.worker){fieldId=jump.id;global='forage'}
    jump=null
  }
  const content=popup.querySelector('main')
  const status=popup.querySelector('#f-connection')
  const notice=popup.querySelector('.f-notice')
  function close(){
    if(done)return
    done=true
    abortOpening?.()
    clearTimeout(timer)
    window.removeEventListener('keydown',escape,true)
    popup.close()
    popup.remove()
    if(s?.me.qualified)monitor(s.me.id)
    onClose?.()
  }
  // Some actions remove the button that had focus. Escape must still close
  // just the outer dialog, never resume the solo simulation beneath it.
  function escape(e){
    if(e.key!=='Escape')return
    e.preventDefault()
    e.stopPropagation()
    if(global==='forage'&&field?.aim?.key('escape'))return
    if(global){global=false;field=null;render();return}
    close()
  }
  window.addEventListener('keydown',escape,true)
  popup.addEventListener('cancel',e=>{e.preventDefault();close()})
  popup.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
    if(global==='forage' && !e.target.matches('[data-plan],[data-rotation]') && sharedKey(field,e.key)) e.preventDefault()
    if(global!=='field')return
    const d=node(s,fieldId)?.detour
    const step=field?.live?carrierKey(d?.freight?.run,e.key):fieldKey(d,e.key)
    if(step!=null){
      e.preventDefault()
      content.querySelector('[data-front="scout:'+step+'"]')?.click()
    }
  })
  popup.addEventListener('keyup',e=>e.stopPropagation())

  function render(){
    popup.querySelector('#f-who').textContent=s?.me?.name || 'Private yard'
    const focus=document.activeElement?.dataset.front
    const scroll=[...content.querySelectorAll('ul,.f-list div,.f-index')].map(el=>el.scrollTop)
    const expanded=content.querySelector('details')?.open
    if(global==='trial'&&(s?.me.qualified||s?.me.home.turn||!s)){global=false;practice=''}
    if(!s)content.innerHTML=flight?invitation(flight,landscape+icon('ant'),button):welcome()
    else if(flight && lesson!==null)content.innerHTML='<article class="f-intro"><h2>Preparing the flight</h2><p>'+(lesson?s.me.home.turn+' of 6 nursery orders confirmed.':'Checking six nursery actions and the charter.')+'</p></article>'
    else if(choosing && s.me.qualified && !s.me.recovering && !holdings(s).length)
      renderRegion(content,landings(s,esc,button,flight?.role,!!willowFor(flight)))
    else if(global==='trial')showTrial(content,s.me.id,practice)
    else if(!s.me.qualified)content.innerHTML=sanctuary(s,mentor,lesson!==null)
    else{
      const owned=holdings(s)
      if(!owned.some(n=>n.id===origin))origin=owned[0]?.id??null
      if(origin===target)target=null
      if(region===null)region=s.region??regionOf(node(s,origin))
      if(global==='forage'){
        field=sharedField(content,s,fieldId,field,esc,sendForage,flight?.habit,willowFor(flight),repeatFor(flight))
        if(field){
          const below=field.canvas.parentElement
          if(!below.querySelector('[data-shifts]'))field.canvas.insertAdjacentHTML('afterend','<div class="f-options" data-shifts></div>')
          // A poll can land between press and release. Keep unchanged
          // controls attached, but replace them when the pact or job changes.
          const panel=below.querySelector('[data-shifts]')
          const choices=shifts(s,flight?.role,esc,button,fieldId)
          if(renderedShifts.get(panel)!==choices){
            panel.innerHTML=choices
            renderedShifts.set(panel,choices)
          }
        }
        if(flight && field){
          const info=content.querySelector('.ff-layout')
          if(!content.querySelector('.ff-goal'))info.insertAdjacentHTML('beforebegin','<p class="ff-goal"></p>')
          content.querySelector('.ff-goal').textContent=s.me.job?.job==='roads' && s.me.job.from===fieldId?
            'Reserve shift · Finish the current trip, then hold at 24 stock. Seed scattering and packed cargo take priority.':
            firstCrossing(field,node(s,fieldId))??seedRace(field)??
            firstTrip(forager(s,fieldId),field.f,node(s,fieldId).guard,s.tick,cropRace(s,field.f),field.activeSpare)
        }else if(field){
          const race=seedRace(field)
          if(race)content.querySelector('.sf-report').append(' '+race)
        }
      }
      else if(global==='field'){
        field=fieldView(content,s,node(s,fieldId),field,esc,distance)
        if(field){
          const patch=workerField(s,fieldId)
          const spill=patch?.crops.find(p=>p.until>s.tick)
          const go=content.querySelector('[data-front^="ground:"]')
          if(patch?.cover||spill){
            const race=cropRace(s,patch)
            const action=spill?'Race for 3 stock · '+(spill.until-s.tick)+'s':'Forage as a worker'+(race?' · '+race:'')
            if(go)go.textContent=action
            else content.querySelector('[data-front="fieldBack"]').insertAdjacentHTML('beforebegin',button('ground:'+fieldId,action))
          }else go?.remove()
        }
      }
      else if(global==='orchard')field=orchardView(content,s,field,esc,owner)
      else renderRegion(content,shared(s,node(s,origin),node(s,target),region,global,flight?.role))
    }
    const list=content.querySelector('details')
    if(list && expanded)list.open=true
    content.querySelectorAll('ul,.f-list div,.f-index').forEach((el,i)=>{el.scrollTop=scroll[i]??0})
    if(focus)Array.from(content.querySelectorAll('button')).find(b=>b.dataset.front===focus)?.focus({preventScroll:true})
    if(!popup.contains(document.activeElement))popup.focus({preventScroll:true})
  }

  function sendForage(command){
    if(done||global!=='forage'||pending||busy==='posting'||queued)return
    const order={type:'forage',to:fieldId,key:s?.me.orderKey,...command}
    if(order.type==='forage'&&field?.f?.id)order.ground=field.f.id
    if(busy)queued=order
    else update(order)
  }

  function unavailable(slow=false){
    if(slow){
      content.innerHTML=`<article class="f-intro">
        <h2>The frontier is taking longer than expected</h2>
        <p>The server may still be playing out your absence. Check again in a moment or return to your yard.</p>
        ${button(manual?'manual':flight?'join':'refresh',manual?'Retry connection':flight?'Retry connection and nursery orders':'Check again')}</article>`
      return
    }
    content.innerHTML=`<article class="f-intro">
      <small>LOCAL MULTIPLAYER</small><h2>Start the shared server</h2>
      ${flight?'<p>Your yard is safe and paused. Return to your yard to keep playing. A different address or browser has its own local saves.</p>':''}
      <p>Solo play works on its own. For shared play, install Node.js 24 and open a terminal in the extracted game folder. Run this command.</p>
      <code>node server/index.js</code>
      <p>Working from the source repository? Run these two commands instead.</p>
      <code>npm ci<br>npm start</code>
      <p>Use the address printed by that server. Stop any solo launcher on the same port first.</p>
      ${location.protocol==='file:'?'':button(manual?'manual':flight?'join':'refresh',manual?'Retry connection':flight?'Retry connection and nursery orders':'Check again')}</article>`
  }
  async function update(request=null){
    if(done||busy)return
    stopMonitor?.()
    stopMonitor=null
    clearTimeout(timer)
    busy=request?'posting':'polling'
    const ctrl=new AbortController()
    // Never retry a pending join. A separate, request-scoped progress
    // read can extend the deadline only when replay actually advances.
    const recovered=status.textContent==='Disconnected'||!!pending
    const opening=!s
    if(opening)abortOpening=()=>ctrl.abort()
    const ticket=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
    const deadline=performance.now()+180000
    let finished=false,last=-1
    let timeout=setTimeout(()=>ctrl.abort(),opening?30000:8000)
    // Probe once after a long absence. Browser time only schedules this
    // read. A recent view keeps ordinary worker clicks on the old cadence.
    const pause=opening?8000:3000
    let early=opening||recovered||Date.now()-lastReply>=600000
    let slow=setTimeout(progress,early?400:pause)
    async function progress(){
      if(done||finished||ctrl.signal.aborted)return
      if(opening&&last<0&&!early){
        status.textContent='Still connecting…'
        notice.textContent='The server may be catching up on your absence. You can wait here or return to your yard.'
      }
      try{
        const res=await fetch('/api/progress',{headers:{'X-Ants-Request':ticket},
          credentials:'same-origin',cache:'no-store',redirect:'error',signal:ctrl.signal})
        if(!res.ok)return
        const {percent}=await res.json()
        if(done||finished||ctrl.signal.aborted)return
        if(Number.isInteger(percent)&&percent>=0&&percent<=100&&percent>last){
          if(opening&&last<0)notice.textContent='Playing out the time away. Your request is waiting for the shared world.'
          last=percent
          status.textContent='Catching up · '+percent+'%'
          clearTimeout(timeout)
          timeout=setTimeout(()=>ctrl.abort(),Math.max(0,Math.min(30000,deadline-performance.now())))
        }
      }catch{/* The original request still owns connection recovery. */}
      finally{
        // A progress read can overtake a delayed POST. Only retry the
        // read, and only inside the original request's bounded deadline.
        const wait=early&&last<0?pause-400:1500
        early=false
        if(!done&&!finished&&!ctrl.signal.aborted)slow=setTimeout(progress,wait)
      }
    }
    let timedOut=false
    const join=request?.type==='join'
    let refresh=false
    try{
      if(!['http:','https:'].includes(location.protocol))throw Error()
      if(request)status.textContent='Sending…'
      if(switching)status.textContent='Traveling…'
      const scope=region??'home'
      const response=await fetch('/api/'+(join?'join':request?'order':'state'),{
        method:request?'POST':'GET', credentials:'same-origin',cache:'no-store',redirect:'error',
        headers:{'X-Ants-Request':ticket,'X-Ants-Region':String(scope),...(request?{'Content-Type':'application/json'}:{})},
        body:request?JSON.stringify(join?{}:request):undefined,signal:ctrl.signal
      })
      if(done)return
      timedOut=response.status===408
      if(timedOut||response.status===404||response.status===405||response.status===501)throw Error()
      const snapshot=await response.json()
      if(done)return
      if(response.status===401){
        lesson=null
        status.textContent='Ready'
        notice.textContent=s?'Your server session expired. Join again to continue.':''
        pending=null
        region=null
        global=switching=false
        s=null
        render()
        return
      }
      if(!response.ok){
        if(response.status>=500)throw Error()
        pending=null
        lesson=null
        refresh=snapshot.code==='stale_order'||request?.type==='found'
        // A worker can pick up food or a scout can leave between views.
        // Bring the next read forward once per worker poll interval. Keep
        // the refusal visible and never resend the rejected order.
        if(response.status===409&&!snapshot.code&&
          (request?.type==='sweep'||request?.type==='forage'&&['move','switch','after'].includes(request.action))){
          const now=performance.now()
          if(now>=nextCorrection){
            refresh=true
            nextCorrection=now+750
          }
        }
        notice.textContent=snapshot.error||'Order declined. Check your stores.'
        status.textContent='Connected'
        if(flight && s)render()
        return
      }
      if(!snapshot.me)throw Error()
      if(!request && switching && region!==scope)return
      if(switching && region===scope)switching=false
      const prior=s
      s=snapshot
      lastReply=Date.now()
      status.textContent='Connected'
      pending=null
      if(!prior||request||recovered){
        if(s.me.qualified && !prior?.me.qualified && !holdings(s).length) notice.textContent='Sanctuary safe. Choose a wild site to settle.'
        else if(join&&holdings(s).length)notice.textContent=''
        else if(request?.type==='yard'||join)notice.textContent=s.me.report||''
        else if(request?.type==='duty')notice.textContent=request.action==='start'?'Nurses mobilized.':'Nurses stood down.'
        else if(request?.type==='found'&&request.scouted&&holdings(s).length)notice.textContent='Scouts settled '+holdings(s)[0].name+'. Check for incoming claims before sending a worker.'
        else if(request?.type==='found'&&request.rally)notice.textContent='Landed with 12 guards. One relief team remains.'
        else if(request?.type==='practice')notice.textContent=s.me.job?'Shift started. Switching replaces it.':'Shift stopped. Trips already underway will finish.'
        else if(request?.type==='tend')notice.textContent='Worker sent. Spent 1 guard and 5 stock.'
        else if(request?.type==='found')notice.textContent='Nest established. Connect a second site or protect your foothold.'
        else if(['scout','teach','recall','orchard','forage','rear','carrier'].includes(request?.type))notice.textContent=''
        else if(request?.type==='compact'&&request.action==='keep')notice.textContent='You will keep the fig if it reaches your nest.'
        else if(request?.type==='harvestWatch')notice.textContent=s.me.harvest?.signed!=null?'Harvest watch active.':s.me.harvest?'Waiting for three signatures.':'Watch closed.'
        else if(request?.type==='corridor'||request?.type==='compact')notice.textContent=s.me.chronicle[0]||''
        else if(request?.type==='outpost')notice.textContent=s.me.outpost?'Automatic outpost trips enabled.':'Automatic outpost trips stopped.'
        else if(request?.type==='charter')notice.textContent='Charter selected · '+activeCharter(s)?.title
        else if(request)notice.textContent='Order received · '+request.type
        else notice.textContent=''
      }else if(holdings(prior).length&&!holdings(s).length){
        notice.textContent='Your last foothold fell. The sanctuary is safe. Settle another wild site.'
      }
      if(!request && s.me.qualified && s.me.chronicle?.length &&
          s.me.chronicle[0]!==prior?.me.chronicle?.[0] && holdings(s).length){
        notice.textContent=s.me.chronicle[0]
      }
      const earned=activeCharter(s)
      if(prior && earned?.earnedAt!=null && !charters(prior).some(c=>c.species===earned.species && c.earnedAt!=null)){
        notice.textContent='Title earned · '+earned.title+' at '+earned.site+' · Recorded in local honors'
      }
      if(request?.type==='resettle'&&node(s,request.to)?.owner===s.me.id){
        origin=fieldId=request.to
        target=field=null
        global='forage'
        popup.scrollTop=0
        notice.textContent='Truce for five minutes. Switch on scattering and fetch a seed.'
      }
      if(s.me.qualified&&(request?.type==='found'||request?.type==='claim'))target=null
      if(join && flight && !manual && !s.me.qualified){
        queued=s.me.home.turn?nextLesson(flight,s.me,s.me.home.turn):firstLesson(flight,s.me)
        if(queued)lesson=s.me.home.turn
        else notice.textContent='Different nursery orders are in progress. Finish them here.'
      }else if(lesson!==null&&request){
        const next=request.type==='lesson'?null:nextLesson(flight||mentor,s.me,++lesson)
        if(next)queued=next
        else{
          if(!s.me.qualified)notice.textContent='Nursery orders changed. Finish the remaining turns here.'
          lesson=null
        }
      }
      if(choosing && s.me.qualified && (holdings(s).length||s.me.recovering)){
        choosing=false
        popup.scrollTop=0
        const nest=holdings(s).find(n=>{
          const f=workerField(s,n.id)
          return f&&(!f.cover||landmark(n)||forager(s,n.id))
        })
        const first=nest||(request?.type==='found' && node(s,request.to))
        if(first && (join||request?.type==='found') && !threats(s).length){
          origin=fieldId=first.id
          global=nest?'forage':'field'
        }
      }
      if(request||!prior||s.me.qualified||prior.me.qualified||s.me.home.turn!==prior.me.home.turn)render()
    }catch{
      if(done)return
      status.textContent='Disconnected'
      if(!s){
        notice.textContent=''
        unavailable(timedOut||ctrl.signal.aborted)
      }else{
        pending=request
        notice.textContent='Connection lost. Reconnecting automatically…'
      }
    }finally{
      finished=true
      if(opening)abortOpening=null
      clearTimeout(timeout)
      clearTimeout(slow)
      busy=false
      if(queued){
        const next=queued
        queued=null
        if(s&&!done)update(next)
      }else if(s&&!done)timer=setTimeout(()=>update(pending),refresh || switching && status.textContent!=='Disconnected'?0:(global==='forage'||global==='field'&&field?.d?.freight?.run)&&!pending?750:2000)
    }
  }
  popup.addEventListener('click',e=>{
    const key=e.target.closest('[data-front]')?.dataset.front
    if(!key)return
    const [type,arg,extra]=key.replace(/^via:/,'region:').split(':')
    if(type==='leave')return close()
    if(type==='refresh')return update()
    if(type==='manual' && flight && !s && !busy){
      manual=true
      choosing=false
      return update({type:'join'})
    }
    if(type==='browse'){
      choosing=false
      region=s.region
      if(arg)target=Number(arg)
      popup.scrollTop=0
      return render()
    }
    if(type==='trailhead'){
      const n=trailhead(s,Number(arg),Number(extra))
      if(!n)return
      origin=fieldId=n.id
      target=field=null
      region=n.region
      global='forage'
      popup.scrollTop=0
      if(s.region===region)return render()
      switching=true
      if(!busy)update(pending)
      return
    }
    if(type==='ground'){
      global='forage'
      fieldId=Number(arg)
      field=null
      popup.scrollTop=0
      render()
      if(!busy)update(pending)
      return
    }
    if(type==='field'||type==='fieldBack'||type==='orchardView'){
      fieldId=type==='field'?Number(arg):null
      field=null
      global=type==='field'?'field':type==='orchardView'?'orchard':false
      popup.scrollTop=0
      return render()
    }
    if(type==='atlas'||type==='book'||type==='history'){
      global=global?false:type
      popup.scrollTop=0
      return render()
    }
    if(type==='landing'){
      if(global!=='history' && holdings(s).length)return
      global=false
      target=Number(arg)
      region=Number(extra)
      popup.scrollTop=0
      if(s.region===region)return render()
      switching=true
      if(!busy)update(pending)
      return
    }
    if(type==='region'||type==='cross'||type==='return'||type==='alert'||type==='rescue'||type==='reset'){
      const gate=node(s,target??origin)
      if(type==='cross' && gate?.owner===s.me.id)origin=gate.id
      if(type==='rescue')origin=Number(arg)
      target=type==='rescue'?Number(extra):['cross','alert'].includes(type)&&Number(arg)!==origin?Number(arg):null
      region=type==='region'?Number(arg):regionOf(node(s,target??origin))
      if(type==='region'){
        const local=holdings(s).find(n=>regionOf(n)===region)
        if(local)origin=local.id
      }
      global=false
      popup.scrollTop=0
      if(s.region===region)return render()
      switching=true
      if(!busy)update(pending)
      return
    }
    if(type==='list'){
      content.querySelector('details').open=false
      target=Number(arg)===origin?null:Number(arg)
      render()
      content.querySelector('[data-front="site:'+arg+'"]')?.focus()
      return
    }
    if(type==='site'||type==='source'){
      if(type==='source')origin=target
      target=type==='site'&&Number(arg)!==origin?Number(arg):null
      return render()
    }
    if(busy==='posting'||pending||queued||lesson!==null){
      notice.textContent='Waiting for the server. Try again when connected.'
      return
    }
    if(type==='switchTrip'&&field){
      field.live=!field.live
      return render()
    }
    if(type==='trial'||type==='nursery'||type==='stride'){
      if(!s||s.me.qualified||s.me.home.turn)return
      global=type==='nursery'?false:'trial'
      practice=type==='stride'?practice+arg:''
      if(type!=='stride')popup.scrollTop=0
      return render()
    }
    if(type==='mentor'){
      const first=firstLesson(mentor,s?.me)
      if(first){
        lesson=0
        if(busy)queued=first
        else update(first)
      }
      return
    }
    const order={type,key:s?.me.orderKey}
    if(['scout','teach','recall'].includes(type)){
      order.to=fieldId
      if(type==='scout')order.step=Number(arg)
    }
    if(type==='carrier')Object.assign(order,{to:fieldId,action:arg,road:extra})
    if(type==='scout'&&field?.live){
      const run=field.d.freight?.run
      const road=carrierChoice(run,Number(arg))
      if(!road)return
      Object.assign(order,{type:'carrier',action:run?'return':'leave',road})
      delete order.step
    }
    if(type==='practice'){
      const choice=optIn(s.me,arg)
      if(!choice)return
      Object.assign(order,choice)
    }
    if(type==='tend')Object.assign(order,{from:fieldId,to:Number(arg),partner:Number(extra)})
    if(type==='crest')order.mark=arg
    if(type==='compact'){
      const [id,n,who]=extra.split('-').map(Number)
      order.action=arg
      if(arg==='offer'||arg==='bond')Object.assign(order,{from:id,to:n,picker:who})
      else if(arg==='send')Object.assign(order,{id,replace:n})
      else order.id=id
    }
    if(type==='harvestWatch'){
      order.action=arg
      if(arg==='offer'){
        const [from,via,to,left,right]=extra.split('-').map(Number)
        Object.assign(order,{from,via,to,left,right})
      }else order.id=Number(extra)
    }
    if(type==='corridor'){
      order.action=arg
      if(arg==='offer'){
        const [from,via,to]=extra.split('-').map(Number)
        Object.assign(order,{from,via,to,donor:node(s,from).owner,recipient:node(s,to).owner})
      }else order.id=Number(extra)
    }
    if(type==='trade'&&arg==='berry')order.cargo='berry'
    if(type==='yardRun')order.path=practice
    if(type==='yard')order.action=arg
    if(type==='policy')order.policy=arg
    if(type==='outpost')order.enabled=arg==='on'
    if(type==='orchard')Object.assign(order,{to:Number(arg),mode:extra})
    if(type==='charter')order.species=arg
    if(type==='offer'||type==='accept')order.to=Number(arg)
    if(type==='settle')Object.assign(order,{type:'found',to:Number(arg)})
    if(type==='resettle'){
      const [host,tenure]=extra.split('-').map(Number)
      Object.assign(order,{to:Number(arg),host,tenure})
    }
    if(type==='found')order.to=target
    if(type==='scouted')Object.assign(order,{type:'found',to:target,scouted:true})
    if(type==='rally')Object.assign(order,{type:'found',to:target,rally:true})
    if(type==='duty')Object.assign(order,{action:arg,to:Number(extra)})
    if(type==='sweep')order.to=Number(arg)
    if(['claim','supply','raid','trade','watch','reseed'].includes(type))Object.assign(order,{from:origin,to:target})
    // A background refresh must not swallow an order clicked mid-request.
    if(busy)queued=order
    else update(order)
  })
  if(!flight)update()
  else if(location.protocol==='file:'){
    status.textContent='Offline'
    unavailable()
  }else{
    status.textContent='Yard paused'
    render()
  }
}
