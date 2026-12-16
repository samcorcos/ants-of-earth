import {yardRun} from '../server/yard-run.js'
import {icon} from './icons.js'

const places={n:'Nest',a:'Fern',b:'Root',f:'Fig',p:'Plum'}
const position={n:[14,50],a:[45,24],b:[45,76],f:[84,24],p:[84,76],red:[68,50]}
const xy=(point,offset=0)=>{
  const [x,y]=position[point]
  return 'left:'+x+'%;top:'+y+'%;margin-left:'+offset+'px'
}
// A steady, private backdrop. No remote tiles or solo landmarks.
function floor(){
  const grit=Array.from({length:168},(_,k)=>{
    const x=(k*839+14*k*k)%803,y=(k*61+k*k)%397
    return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(1+k%4)+'" ry="'+(1+k%3)+'" fill="'+(k%3?'#f8d192':'#281b0e')+'"/>'
  }).join('')
  const fern=Array.from({length:12},(_,i)=>[1,-1].map(sign=>
    '<path transform="translate('+(i*16)+' 0) scale('+(1-i*.05)+' '+(sign*(1-i*.05))+')" d="M0 0Q5 -38 58 -42Q49 -3 0 0" fill="'+(i%2?'#739040':'#8b9e49')+'" stroke="#516637"/>'
  ).join('')).join('')
  return `<svg viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <radialGradient id="ft-peel" cx=".3" cy=".3" r=".7"><stop stop-color="#ffca79"/><stop offset="1" stop-color="#ac4932"/></radialGradient>
      <radialGradient id="ft-purple" cx=".3" cy=".3" r=".7"><stop stop-color="#e297aa"/><stop offset="1" stop-color="#6c3548"/></radialGradient>
    </defs>
    <g opacity=".24">${grit}</g>
    <g transform="translate(-12,0) rotate(22)">${fern}<path d="M0 0H205" stroke="#a2b05b" stroke-width="3"/></g>
    <g transform="translate(277,-35) rotate(32) scale(.88)">${fern}<path d="M0 0H205" stroke="#a2b05b" stroke-width="3"/></g>
    <g fill="none" stroke-linecap="round">
      <path d="M-10 410Q124 334 224 368T418 342Q516 286 527 174" stroke="#342019" stroke-width="28"/>
      <path d="M-10 402Q124 326 224 360T418 334Q516 278 527 174" stroke="#845735" stroke-width="19"/>
      <path d="M-10 398Q124 322 224 356T418 330Q516 274 527 174M260 359Q291 353 315 301T335 216" stroke="#ab754c" stroke-width="6"/>
    </g>
    <ellipse cx="112" cy="200" rx="53" ry="33" fill="#9b7544"/>
    <ellipse cx="112" cy="200" rx="43" ry="26" fill="#28180f"/>
    <path d="M712 68Q724 48 746 56Q726 74 745 91C780 157 659 159 707 91Q716 84 712 68" fill="url(#ft-peel)"/>
    <ellipse cx="719" cy="309" rx="51" ry="46" fill="url(#ft-purple)"/>
    <path d="M719 269Q730 235 758 230" stroke="#47291b" stroke-width="6" fill="none"/>
    <path d="M730 253Q749 277 811 249Q781 222 730 253" fill="#879745"/>
  </svg>`
}
function map(){
  return `<article class="ft-run">
    <small>PRIVATE YARD · PRACTICE CROSSING</small>
    <h2>One trail, two workers</h2>
    <p>Bring home <b>7 sugar</b> including your sister's delivery. One reserve drop covers the rest of the nursery.</p>
    <div class="ft-columns"><div>
      <div class="ft-board">
        ${floor()}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M84 24H45L14 50L45 76H84" fill="none" stroke="#19171077" stroke-width="5"/>
          <path d="M84 24H45L14 50L45 76H84" fill="none" stroke="#d8be97" stroke-width=".6" stroke-dasharray="1 1"/>
          <path class="ft-trail" stroke="#c6ff8a" stroke-width="1" fill="none"/>
          <path class="ft-attack" stroke="#ff997c" stroke-width=".7" stroke-dasharray="1 1"/>
        </svg>
        ${Object.keys(places).map(key=>`<button data-front="stride:${key}" style="${xy(key)}"></button>`).join('')}
        ${['lead','sister','red'].map(name=>`<span class="ft-${name}">${icon('ant')}<b></b></span>`).join('')}
      </div>
      <div class="ft-key"><b>You</b> · <b>Sister</b> · <b>Red</b> · Each click takes one step.</div>
    </div><aside>
      <strong class="ft-store"></strong>
      <h3 class="ft-task"></h3>
      <p class="ft-next" role="status"></p>
      <p class="ft-warning"></p>
      <button class="f-primary" data-front="stride:t">Teach this trail</button>
      <button class="f-primary" data-front="yardRun">Send run for verification</button>
      <button data-front="trial">Start over</button>
      <button data-front="nursery">Back to nursery</button>
      <p class="f-brief">Only completed runs you submit go to the server. Closing this practice map discards the run.</p>
    </aside></div>
  </article>`
}

export function showTrial(content,id,path){
  const run=yardRun(id,path)
  if(!content.querySelector('.ft-board'))content.innerHTML=map()
  const el=selector=>content.querySelector(selector)
  const {at,sister,route,value,red,step,load,carry,sugar,choices,won}=run
  const lane=route?.[0],crop=route?.[1]
  for(const [key,name] of Object.entries(places)){
    const b=el('[data-front="stride:'+key+'"]')
    b.disabled=!choices.includes(key)
    b.textContent=key===at&&sister&&!load&&choices.includes(key)?(key==='n'?'Guard nest':'Hold · +1'):
      name+(value[key]?(sister&&key===crop?' · Sister':' +'+value[key]):'')
  }
  function ant(kind,point,amount,offset){
    const a=el('.ft-'+kind)
    a.hidden=!point
    if(point)a.style.cssText=xy(point,offset)
    a.querySelector('b').textContent=amount?'+'+amount:''
  }
  ant('lead',at,load,-14)
  ant('sister',sister,carry,14)
  ant('red',step===2?red:'red',0,step===2?39:0)
  el('.ft-trail').setAttribute('d',route?'M14 50L'+position[lane].join(' ')+(path.length>1?'L'+position[crop].join(' '):''):'')
  el('.ft-attack').setAttribute('d',sister&&step<2?'M68 50L'+position[red].join(' '):'')
  el('.ft-store').textContent=sugar+' / 7 sugar home'+(sister?' · Step '+step+' of 4':'')
  el('[data-front="stride:t"]').hidden=choices!=='t'
  el('[data-front="yardRun"]').hidden=!won
  el('[data-front="trial"]').disabled=!path
  let title,text,alert=''
  if(!sister){
    title=!path?'Pick a path':load?'Walk your load home':sugar?'Your sister is ready':'Collect the fruit'
    text=!path?'Click Fern or Root, then the fruit beyond it. Your sister will repeat the path you choose.':
      load?'Click '+places[choices]+' to carry '+load+' sugar toward the nest.':
      sugar?'Teach her the route you walked. As she repeats it, choose where to send your own worker.':
      'Click '+places[crop]+' for '+value[crop]+' sugar.'
    if(sugar)alert='Red is heading for '+places[red]+'.'
  }else if(step<4){
    title=step<2?'Where will you meet Red?':'Get the sugar home'
    text=step<2?'Click a stop to move, or stay on it to guard. Holding at Fern or Root gathers one drop. Your sister takes the green trail.':
      carry?'Your sister carries '+carry+'. '+(at==='n'?'Guard the nest until she arrives.':at==='p'||at==='f'?'Retrace your path to the nest.':'Click Nest to bring your load home.'):
      'Your sister lost her load. Start over and meet Red at '+places[red]+'.'
    alert=step<2?'Red reaches '+places[red]+' in '+(2-step)+(step?' step. ':' steps. ')+(red==='n'?'An empty gate costs up to 4 sugar.':'Meet her there or she takes your sister’s load.'):
      run.blocked?'You turned Red away.':'Red took '+run.lost+' sugar.'
  }else{
    title=won?'The nursery can thrive':'Try a different crossing'
    text=won?'Your sister brought in '+run.delivered+' sugar. The server will replay your steps before granting 20 starting stock.':
      !run.delivered?'Red intercepted your sister. Guard '+places[red]+' on step 2.':
      'Your sister delivered '+run.delivered+' sugar. Try the richer fruit or bring a drop back from the stem.'
    alert=run.lost?'Red carried off '+run.lost+' sugar.':'You blocked the raid.'
  }
  el('.ft-task').textContent=title
  el('.ft-next').textContent=text
  el('.ft-warning').textContent=alert
}
