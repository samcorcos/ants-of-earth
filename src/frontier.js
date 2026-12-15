// This client consumes public snapshots only. Solo saves, geography, and time
// never cross the frontier boundary. The server decides every order.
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
const distance = (a,b) => (regionOf(a)===regionOf(b)?4:64) + Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/4)
const node = (s,id) => s.nodes.find(n=>n.id===id)
const holdings = s => s.nodes.filter(n=>n.owner===s.me.id)
const meter = (glyph, count, label) => `<span>${icon(glyph)}${count} <em>${label}</em></span>`

// A schematic public landscape. No private map data or remote imagery.
function terrain() {
  let features = ''
  for (let i=0;i<90;i++) {
    const x = (i*387)%810, y = (i*i*13)%480
    features += `<circle cx="${x}" cy="${y}" r="${15+i%31}" fill="#76a863" opacity=".055"/>`
  }
  return `<svg aria-hidden="true" class="f-ground" viewBox="0 0 800 460" preserveAspectRatio="none">
    <path d="M-40 79Q165 34 290 233T595 290T837 85L836 490H-40Z" fill="#4e5932" opacity=".35"/>
    ${features}
    <path id="f-creek" fill="none" d="M385 -22Q467 66 408 128T409 265T375 482" stroke="#0c2124" stroke-width="28"/>
    <use href="#f-creek" stroke="#3c6973" stroke-width="18"/>
    <path d="M385 -22Q467 66 408 128T409 265T375 482" stroke="#427480" fill="none" stroke-width="15"/>
    <g stroke="#9eb9ac" opacity=".15" fill="none">
      ${Array.from({length:9},(_,i)=>`<ellipse cx="768" cy="463" rx="${90+i*21}" ry="${60+i*21}"/><ellipse cx="41" cy="-24" rx="${60+i*18}" ry="${70+i*13}"/>`).join('')}
    </g>
  </svg>`
}
const landscape = terrain()
function directory(s,sites){
  if(sites.length<=12)return ''
  return `<details class="f-list"><summary>Browse all ${sites.length} sites</summary>
    <div>${sites.map(n=>button('list:'+n.id,`${esc(n.name)} · ${owner(s,n.owner)} · ${n.guard} guards`)).join('')}</div>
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
    const title=esc(n.name)+' · '+owner(s,n.owner)+' · '+n.guard+' guards · '+n.yield+' yield'
    sites+=`<button data-front="site:${n.id}" aria-pressed="${chosen}" aria-label="${title}"
      title="${title}" style="left:${n.x}%;top:${n.y}%;--team:${color(s,n.owner)}"
      class="f-site ${n===from?'f-from':''} ${chosen?'f-picked':''}">
      <span>${n.siegeUntil>s.tick?'!':''}${icon(n.owner?'home':'food')}${n.guard}${crossings(s,n).length?' ↗':''}</span><b>${esc(n.name)}</b><em>${owner(s,n.owner)} · +${n.yield}</em>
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
  return `<div class="f-map f-region-${region} ${nodes.length>12?'f-expanded':''}">${landscape}<svg class="f-lines" aria-hidden="true">${links}</svg>${sites}
    <svg class="f-lines" aria-hidden="true">${parties}</svg></div>
    <div class="f-legend"><span>Number = guards</span><span>+ yield per harvest</span><span>↗ Border trail · red = AI</span></div>${directory(s,nodes)}`
}

function welcome(){
  return `<article class="f-intro"><div class="f-scene">${landscape}${icon('ant')}</div>
    <small>SHARED REGION · MULTIPLAYER</small><h2>Beyond the yard</h2>
    <p>Prove your colony can weather a raid in a private yard. Send a founder to compete with AI and other players for a stretch of fertile ground.</p>
    <p>Time keeps moving while you are away. You may lose frontier sites, but your sanctuary stays safe. This server creates its own colony and saves progress with a browser cookie. Use the same browser and server to return.</p>
    <p>Joining shares a colony name and public actions. Your solo game and home location stay private.</p>
    ${button('join','Start a server colony',true)}</article>`
}

function sanctuary(s){
  const h=s.me.home
  const risk=h.guards<h.red
  const until=h.turn<3 ? 3-h.turn : 6-h.turn
  const task=(action,title,desc,cost)=>button('yard:'+action,
    '<b>'+title+'</b><span>'+desc+'</span>',false,h.sugar<cost)
  return `<article class="f-intro">
    <small>PRIVATE YARD · TURN ${h.turn+1} OF 6</small>
    <h2>Protect the nursery</h2>
    <p>Finish six turns with at least <b>3 brood</b> and <b>2 guards</b> to send a founder across the creek.</p>
    <div class="f-meters">${meter('sugar',h.sugar,'sugar')}${meter('brood',h.brood+'/3','brood')}${meter('workers',h.guards+'/2','guards')}</div>
    <div class="f-pressure ${risk?'f-danger':''}">${icon('ant')}<span><b>Red raids after turns 3 and 6</b><br>
      ${risk?'Next attack in '+until+' turn'+(until===1?'':'s')+'. Two guards prevent the theft of 2 sugar.':'The entrance is defended. Put spare sugar into brood.'}</span></div>
    <div class="f-actions">
      ${task('forage','Forage','Collect 3 sugar',0)}
      ${task('nurse','Nurse','Raise 1 brood for 2 sugar',2)}
      ${task('defend','Defend','Raise 1 guard for 1 sugar',1)}
    </div>
    <p>Each order spends one turn. The yard waits for you. If Red wins you can try again.</p>
  </article>`
}

function plans(s,from,to){
  const own=holdings(s)
  const picked=to||from
  const labor = s.me.stock
  if(!picked)return card('FOUND A COLONY','<h2>Choose a wild site</h2><p>High yield supports growth. Look for a second source along a connected trail before settling.</p>')
  const siege=picked.siegeUntil>s.tick
    ? '<p class="f-caution">Under siege. Guard growth paused for '+(picked.siegeUntil-s.tick)+'s. '+(picked.owner===s.me.id||ally(s,picked.owner)?'Send supply to defend.':'Send another wave before recovery.')+'</p>'
    : ''
  const gates=crossings(s,picked).map(n=>button('cross:'+n.id,'↗ '+regionName(s,n)+' · '+esc(n.name)+' · '+distance(n,picked)+'s')).join('')
  const heading = `<h2>${esc(picked.name)}</h2><div class="f-brief">${owner(s,picked.owner)} · ${picked.guard} guards · +${picked.yield} stock</div>`+siege+gates
  if(!own.length){
    const canFound = !picked.owner && labor>=8
    const msg=picked.owner?'Only wild sites can take a new founder.':labor<8?'Your sanctuary adds 1 stock every 15 seconds.':'Found here with five guards. Rival players and AI can take this site.'
    return card('FOUND A COLONY',heading+'<p>'+msg+'</p>'+button('found','Settle here · 8 stock',true,!canFound))
  }
  if(!from||!to)return card('DEPARTURE',heading+'<p>Choose a linked destination to expand, raid or send help. Leave at least one guard behind.</p>')
  const adjacent=from.links.includes(to.id)
  const friendly=to.owner===s.me.id||ally(s,to.owner)
  const change=to.owner===s.me.id?button('source','Depart from here'):''
  const leg=adjacent?`${distance(from,to)}s from ${esc(from.name)}`:'No trail from '+esc(from.name)
  const order=(type,label,n)=>button(type,label+' · '+n+' stock',true,from.guard<=n||labor<n)
  let orders=''
  if(adjacent){
    if(!to.owner && s.nodes.filter(n=>!n.owner).length===1){
      orders='<p>The last wild site is reserved for new founders. Select a rival nest to contest instead.</p>'
    }else if(friendly){
      if(regionOf(from)!==regionOf(to)){
        const gain=to.owner===s.me.id?'8 stock for your colony':'4 stock each'
        orders='<p>Send 3 guards across the border for '+gain+' if both sides still hold their sites and share access on arrival.</p>'+order('trade','Trade',3)
      }
      orders+='<p>Send 5 guards to reinforce this nest, up to 12.</p>'+order('supply','Supply',5)
    }else{
      orders='<p>Send 5 guards. To take the site, outnumber its defenders on arrival. A failed claim removes 5 guards and pauses their growth for 75s.</p>'+order('claim','Claim',5)
      if(to.owner)orders+='<p>Send 3 guards. Raid for up to 5 stock against fewer than 4 defenders, or remove 2 guards and pause their growth for 75s.</p>'+order('raid','Raid',3)
    }
    if(from.guard<=5||labor<5)orders+='<p class="f-caution">Leave one guard behind. Harvest every 15 seconds. Sieges pause guard growth.</p>'
  }else orders='<p>Reach this site from a neighboring colony first.</p>'
  return card(leg,heading+orders+change+button('reset','Back to '+esc(from.name)))
}

function diplomacy(s){
  const people = s.players.filter(p=>!p.ai && p.id!==s.me.id)
  const rows = people.map(p=>{
    const deal=s.deals.find(d=>(d.from===p.id&&d.to===s.me.id)||(d.to===p.id&&d.from===s.me.id))
    const label=!deal?button('offer:'+p.id,'Offer access'):
      !deal.accepted&&deal.to===s.me.id?button('accept:'+p.id,'Accept',true):
      (deal.accepted?'Allied':'Pending')+' · '+Math.max(0,deal.expires-s.tick)+'s'
    return `<div class="f-split"><b>${esc(p.name)}</b>${label}</div>`
  }).join('')
  return card('SHARED TRAILS', '<p>Five minutes of mutual access. Send reinforcements, share a harvest bonus and suspend attacks.</p>'+
    (rows||'<p>Open this server in a separate browser profile and qualify another colony to negotiate.</p>'))
}

function shared(s,from,to,region) {
  const current=regions(s).find(r=>r.id===region)
  const tabs=regions(s).map(r=>{
    const sites=s.nodes.filter(n=>regionOf(n)===r.id)
    const count=sites.filter(n=>n.owner===s.me.id).length
    const free=sites.filter(n=>!n.owner).length
    return button('region:'+r.id,esc(r.name)+'<span>'+count+' yours · '+free+' wild</span>',r===current)
  }).join('')
  const departure=from && regionOf(from)!==region ?
    button('return','↩ '+esc(from.name)+' · '+from.guard+' guards') : ''

  const own = holdings(s)
  const guards=s.me.policy==='guard'
  const party=s.routes.map(r=>`<li><b>${owner(s,r.owner)} · ${esc(r.type)}</b> to ${regionName(s,node(s,r.to))} · ${esc(node(s,r.to)?.name)} · ${Math.max(0,r.arrival-s.tick)}s</li>`).join('')
  const log=s.log.map(line=>'<li>'+esc(line)+'</li>').join('')
  return `<nav class="f-regions">${tabs}</nav><div class="f-grid"><div>
    <div class="f-split"><h2>${esc(current.name)}</h2>
      <div class="f-meters">${meter('home',own.length,own.length===1?'site':'sites')}${meter('sugar',s.me.stock,'stock')}</div>
    </div>
    ${board(s,from,to,region)}
    <div class="f-logs">
      ${card('ON THE MOVE','<ul>'+(party||'<li>All trails are quiet</li>')+'</ul>')}
      ${card('FIELD REPORTS','<ul>'+(log||'<li>No reports yet</li>')+'</ul>')}
    </div>
  </div><div>
    ${departure}${plans(s,from,to)}
    ${card('STANDING ORDERS',`
      <div class="f-options">${button('policy:guard','Guard',guards,guards)}${button('policy:harvest','Harvest',!guards,!guards)}</div>
      <p>${guards?'Each site raises 2 guards and brings in its yield.':'Each site raises 1 guard and brings in twice its yield.'} Your sanctuary adds 1 stock.</p>
      <div class="f-brief">Next harvest in ${15-(s.tick%15)}s · up to 12 guards per site and 80 stock.</div>`)}
    ${diplomacy(s)}
  </div></div>`
}

function makeKey(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
}

export function openFrontier(onClose) {
  if(document.querySelector('#frontier'))return
  const popup=document.createElement('dialog')
  popup.id='frontier'
  popup.setAttribute('aria-labelledby','f-heading')
  popup.innerHTML=`<div class="f-top">${icon('ant')}<div>
    <small id="f-heading">SHARED FRONTIER</small><span id="f-who">Private yard</span>
    </div><div id="f-connection">Connecting…</div>${button('leave','Back to solo')}</div>
    <div class="f-notice" role="status"></div><main></main>`
  document.body.append(popup)
  popup.showModal()
  let s=null, origin=null, target=null, busy=false, done=false, timer=0, pending=null
  let region=null, queued=null
  const content=popup.querySelector('main')
  const status=popup.querySelector('#f-connection')
  const notice=popup.querySelector('.f-notice')
  function close(){
    if(done)return
    done=true
    clearTimeout(timer)
    window.removeEventListener('keydown',escape,true)
    popup.close()
    popup.remove()
    onClose?.()
  }
  // Some actions remove the button that had focus. Escape must still close
  // just the outer dialog, never resume the solo simulation beneath it.
  function escape(e){
    if(e.key!=='Escape')return
    e.preventDefault()
    e.stopPropagation()
    close()
  }
  window.addEventListener('keydown',escape,true)
  popup.addEventListener('cancel',e=>{e.preventDefault();close()})
  popup.addEventListener('keydown',e=>e.stopPropagation())
  popup.addEventListener('keyup',e=>e.stopPropagation())

  function render(){
    popup.querySelector('#f-who').textContent=s?.me?.name || 'Private yard'
    const focus=document.activeElement?.dataset.front
    const scroll=[...content.querySelectorAll('ul,.f-list div')].map(el=>el.scrollTop)
    const expanded=content.querySelector('details')?.open
    if(!s)content.innerHTML=welcome()
    else if(!s.me.qualified)content.innerHTML=sanctuary(s)
    else{
      const owned=holdings(s)
      if(!owned.some(n=>n.id===origin))origin=owned[0]?.id??null
      if(origin===target)target=null
      if(region===null)region=regionOf(node(s,origin))
      content.innerHTML=shared(s,node(s,origin),node(s,target),region)
    }
    const list=content.querySelector('details')
    if(list && expanded)list.open=true
    content.querySelectorAll('ul,.f-list div').forEach((el,i)=>{el.scrollTop=scroll[i]??0})
    if(focus)Array.from(content.querySelectorAll('button')).find(b=>b.dataset.front===focus)?.focus({preventScroll:true})
    if(!popup.contains(document.activeElement))popup.focus({preventScroll:true})
  }

  function unavailable(){
    content.innerHTML=`<article class="f-intro">
      <small>LOCAL MULTIPLAYER</small><h2>Start the shared server</h2>
      <p>Solo play works on its own. For shared play, install Node.js 24 and open a terminal in the extracted game folder. Run this command.</p>
      <code>node server/index.js</code>
      <p>Working from the source repository? Run these two commands instead.</p>
      <code>npm ci<br>npm start</code>
      <p>Use the address printed by that server. Stop any solo launcher on the same port first.</p>
      ${button('refresh','Check again')}</article>`
  }
  async function update(request=null){
    if(done||busy)return
    clearTimeout(timer)
    busy=request?'posting':'polling'
    const ctrl=new AbortController()
    const timeout=setTimeout(()=>ctrl.abort(),8000)
    const join=request?.type==='join'
    try{
      if(!['http:','https:'].includes(location.protocol))throw Error()
      if(request)status.textContent='Sending…'
      const response=await fetch('/api/'+(join?'join':request?'order':'state'),{
        method:request?'POST':'GET', credentials:'same-origin',cache:'no-store',redirect:'error',
        headers:request?{'Content-Type':'application/json'}:{},
        body:request?JSON.stringify(join?{}:request):undefined,signal:ctrl.signal
      })
      if(done)return
      if(response.status===404||response.status===405||response.status===501)throw Error()
      const snapshot=await response.json()
      if(done)return
      if(response.status===401){
        status.textContent='Ready'
        notice.textContent=s?'Your server session expired. Join again to continue.':''
        pending=null
        s=null
        render()
        return
      }
      if(!response.ok){
        if(response.status>=500)throw Error()
        pending=null
        notice.textContent=snapshot.error||'Order declined. Check your stores.'
        status.textContent='Connected'
        return
      }
      if(!snapshot.me)throw Error()
      const recovered=status.textContent==='Disconnected'||!!pending
      const prior=s
      s=snapshot
      status.textContent='Connected'
      pending=null
      if(!prior||request||recovered){
        if(s.me.qualified && !prior?.me.qualified && !holdings(s).length) notice.textContent='Sanctuary safe. Choose a wild site to settle.'
        else if(request?.type==='yard'||join)notice.textContent=s.me.report||''
        else if(request?.type==='found')notice.textContent='Nest established. Connect a second site or protect your foothold.'
        else if(request)notice.textContent='Order received · '+request.type
        else notice.textContent=''
      }else if(holdings(prior).length&&!holdings(s).length){
        notice.textContent='Your last foothold fell. The sanctuary is safe. Settle another wild site.'
      }
      if(s.me.qualified&&(request?.type==='found'||request?.type==='claim'))target=null
      if(request||!prior||s.me.qualified||prior.me.qualified||s.me.home.turn!==prior.me.home.turn)render()
    }catch{
      if(done)return
      status.textContent='Disconnected'
      if(!s)unavailable()
      else{
        pending=request
        notice.textContent='Connection lost. Reconnecting automatically…'
      }
    }finally{
      clearTimeout(timeout)
      busy=false
      if(queued){
        const next=queued
        queued=null
        if(s&&!done)update(next)
      }else if(s&&!done)timer=setTimeout(()=>update(pending),2000)
    }
  }
  popup.addEventListener('click',e=>{
    const key=e.target.closest('[data-front]')?.dataset.front
    if(!key)return
    const [type,arg]=key.split(':')
    if(type==='leave')return close()
    if(type==='refresh')return update()
    if(type==='region'||type==='cross'||type==='return'){
      const gate=node(s,target??origin)
      if(type==='cross' && gate?.owner===s.me.id)origin=gate.id
      target=type==='cross'&&Number(arg)!==origin?Number(arg):null
      region=type==='region'?Number(arg):regionOf(node(s,target??origin))
      return render()
    }
    if(type==='list'){
      content.querySelector('details').open=false
      target=Number(arg)===origin?null:Number(arg)
      render()
      content.querySelector('[data-front="site:'+arg+'"]')?.focus()
      return
    }
    if(type==='site'||type==='source'||type==='reset'){
      if(type==='source')origin=target
      if(type==='reset')region=regionOf(node(s,origin))
      target=type==='site'&&Number(arg)!==origin?Number(arg):null
      return render()
    }
    if(busy==='posting'||pending||queued){
      notice.textContent='Waiting for the server. Try again when connected.'
      return
    }
    const order={type,key:makeKey()}
    if(type==='yard')order.action=arg
    if(type==='policy')order.policy=arg
    if(type==='offer'||type==='accept')order.to=Number(arg)
    if(type==='found')order.to=target
    if(['claim','supply','raid','trade'].includes(type))Object.assign(order,{from:origin,to:target})
    // A background refresh must not swallow an order clicked mid-request.
    if(busy)queued=order
    else update(order)
  })
  update()
}
