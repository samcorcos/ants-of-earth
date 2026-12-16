import {harvestTips,nurseryProvision} from './tips.js'
import {bedWorkers} from './garden-labor.js'
import {fungalFood,deepCrop,terraceRate,compostHTML} from './fungus-path.js'
import {growers,cultivate,bedClimate,nurses,mismatch,cultureHTML} from './culture.js'
// A deep bed is a single cut of three leaves. Existing slow crops keep
// their progress. Only fresh, committed leaves are exposed to contamination.
const capacity=s=>1+Math.floor(s.rooms/2)
const label=policy=>policy==='brood'?'brood':'adult'
const fresh=e=>({remaining:3,crops:0,progress:0,mold:0,policy:e.policy,trimmed:false})
export const cropSeconds=habitat=>habitat==='forest'?40:habitat==='desert'?90:60
export function period(s){
  const baseline=cropSeconds(s.mode==='natoma'?'forest':s.habitat)
  const e=s.lineage.economy
  return e.culture&&e.culture===bedClimate(s)?baseline*.5:baseline
}
const strain=habitat=>habitat==='forest'?1.56:habitat==='desert'? .32 : .75

// Resolve the next harvest or outbreak exactly. Forecasts and live play
// use this same routine, including when a worker leaves during a batch.
const speedFor=(s,staff)=>2.5*Math.min(capacity(s),staff>=2?staff-1:staff)/period(s)
function grow(s,b,time,staff){
  const speed=speedFor(s,staff)
  const rate=strain(s.mode==='natoma'?'forest':s.habitat)*(staff>=2? .22 : 1)*terraceRate(s,staff)
  let used=0
  while(time>0&&b.remaining&&b.mold<100){
    const mold=rate*b.remaining
    const ripe=speed?(1-b.progress)/speed:Infinity
    const spoil=(100-b.mold)/mold
    const dt=Math.min(ripe,spoil,time)
    b.mold=Math.min(100,b.mold+mold*dt)
    b.progress+=speed*dt
    used+=dt
    time-=dt
    if(dt===spoil||b.mold>=100-1e-8){b.mold=100;break}
    if(dt===ripe||b.progress>=1-1e-8){
      b.crops++
      b.remaining--
      b.progress=0
    }
  }
  return used
}

function forecast(s,b,staff){
  const clone={...b}
  const duration=grow(s,clone,400,staff)
  return {crops:clone.crops-b.crops,loss:clone.remaining,time:Math.ceil(duration-1e-8)}
}

function tell(s,text,kind='info'){
  s.message=text
  s.events.push({time:s.time,text,kind})
  if(s.events.length>40)s.events.shift()
}

export function deepBed(s,dt,staff){
  const e=s.lineage.economy,b=e.deep
  if(!b)return false
  const previous=b.crops
  grow(s,b,dt,staff)
  const crops=b.crops-previous
  if(crops){
    e.harvest+=crops
    harvestTips(s,b.policy,crops)
    const brood=b.policy==='brood'
    deepCrop(s,b)
    const gain=brood?fungalFood(s,2*crops):3*crops
    if(brood)s.protein+=gain
    else s.sugar+=gain
    e.bonus+=gain
  }
  if(!b.remaining||b.mold>=100){
    const lost=b.remaining+Number(b.trimmed)
    e.lastBed=b.crops+' crops · '+lost+(lost===1?' leaf':' leaves')+' lost'
    tell(s,b.mold>=100?'Mold reached the deep bed · '+e.lastBed:'Deep bed harvested · '+e.lastBed,b.mold>=100?'alarm':'info')
    delete e.deep
  }else if(!b.warned&&b.mold>=55&&forecast(s,b,staff).loss){
    b.warned=true
    tell(s,'Mold in the deep bed · add a Nurse'+(!b.trimmed&&b.remaining>=2?' or trim in Lineage':''),'alarm')
  }
  return true
}

function trim(b){
  b.remaining--
  b.trimmed=true
  b.mold=Math.max(0,b.mold-55)
}

export function fungusOrder(s,action){
  if(s.lineage?.species!=='fungus'||s.over)return 'No living garden'
  const e=s.lineage.economy,b=e.deep
  if(action.startsWith('bed-line-'))return cultivate(s,action.slice(9))
  if(action==='bed-start'){
    if(b)return 'Finish the current bed first'
    if(e.garden<3)return 'Collect three leaves from fruit'
    if(!nurses(s))return 'Assign a Nurse and wait for her to go underground'
    if(!growers(s,nurses(s)))return 'Assign a second Nurse to grow food'
    e.deep=fresh(e)
    e.garden-=3
    return 'Deep bed planted for the '+label(e.deep.policy)+' crop'
  }
  if(action==='bed-trim'&&b&&!b.trimmed&&b.remaining>=2){
    trim(b)
    return 'Cut out one leaf · the remaining crop keeps growing'
  }
  return 'No leaf available to cut'
}

const count=(n,word)=>n+' '+word+(n===1?'':'s')
const result=({crops,loss,time})=>count(crops,'crop')+(loss?', then mold':'')+' in '+time+'s'
export function fungusHTML(s){
  if(s.lineage?.species!=='fungus')return ''
  const e=s.lineage.economy,active=e.deep,b=active||fresh(e)
  const staff=growers(s,nurses(s)),pred=forecast(s,b,staff)
  const ready=staff&&e.garden>=3
  const color=pred.loss?'#ffb588':'#bbe58d'
  const nurse=staff===1?'One Nurse grows the crop.':staff>1?'One Nurse weeds. The rest grow crops.':mismatch(s)&&nurses(s)?'One Nurse tends moisture.':'No Nurse underground.'
  const goal=b.policy==='brood'?(s.pathId&&s.protein>10?'crop':'2 protein'):'3 sugar'
  const first=staff?Math.ceil((1-b.progress)/speedFor(s,staff)-1e-8):0
  const slow=staff?Math.ceil((1-e.progress)*period(s)/Math.min(growers(s,bedWorkers(s)),capacity(s))-1e-8):0
  const timing=active||!ready?'':'<p>First '+goal+' in <b>'+first+'s</b> with a deep bed or <b>'+slow+'s</b> if you stay with ordinary growth.</p>'
  const bars=active?'<div role="img" aria-label="Growth '+Math.floor(b.progress*100)+' percent. Mold '+Math.floor(b.mold)+' percent.">'+
    [['Next crop',b.progress*100,'#b7df9f'],['Mold',b.mold,'#f69873']].map(([name,amt,c])=>
      '<div style="display:grid;grid-template-columns:80px 1fr 46px;align-items:center;gap:8px;font-size:13px"><span>'+name+
      '</span><div style="background:#070f09;height:6px;border-radius:4px"><div style="height:100%;width:'+amt+'%;background:'+c+';border-radius:4px"></div></div>'+
      '<span>'+Math.floor(amt)+'%</span></div>').join('')+'</div>':''
  let action
  if(active){
    const can=!b.trimmed&&b.remaining>=2
    const after={...b}
    if(can)trim(after)
    action=can?'<button data-act="lineage:bed-trim">Trim one leaf · '+result(forecast(s,after,staff))+'</button>'+
      '<p>Trim once to remove up to 55 points of mold. You lose one future crop.</p>':
      '<p>'+(b.trimmed?'Already trimmed. ':'One leaf left. ')+(pred.loss?'Another Nurse can help.':'Let the remaining crop grow.')+'</p>'
  }else{
    action='<button data-act="lineage:bed-start" class="primary" '+(ready?'':'disabled')+'>Start deep bed · 3 leaves</button>'+
      (!ready?'<p>'+(e.garden<3?'Bring back fruit for three leaves. ':'')+(!staff?(mismatch(s)?'The deep bed needs two Nurses inside.':'In Workers, assign a Nurse. Wait until she reaches the nest.'):'')+'</p>':'')
  }
  return nurseryProvision(s)+compostHTML(s)+cultureHTML(s)+(s.mode==='natoma'?'<p>Damp lakeshore · both fungus and mold grow faster here.</p>':'')+'<h2>Deep bed · '+(active?count(b.crops,'crop')+' gathered':'optional')+'</h2>'+
    (active?'<p>'+count(b.remaining,'crop')+' left · '+goal+' each. Policy changes apply to the next batch.</p>':
      '<p>Stack three leaves to grow food 2½ times faster per grower. An extra Nurse slows mold. At 100% mold, unfinished crops spoil. Ordinary growth pauses safely.</p>')+
    timing+bars+'<p style="color:'+color+'"><b>'+nurse+'</b> '+(staff||active?'Expect '+result(pred)+' at this staffing. ':'')+
      (staff===1&&pred.loss?(mismatch(s)?'With three Nurses, expect ':'With two Nurses, expect ')+result(forecast(s,b,2))+'. ':'')+'</p>'+
    action+(e.lastBed?'<p>Last batch · '+e.lastBed+'.</p>':'')
}

// A pocket beside the nursery. The living mat is tangled white hyphae,
// cut leaf fragments and amber food tips. Gray patches track contamination.
export const fungusPocket={x:687,y:235}
export function bedLabel(s){
  const e=s.lineage.economy,b=e.deep
  if(b)return ['Deep bed · '+b.crops+'/'+(b.trimmed?2:3),Math.floor(b.mold)+'% mold · '+Math.floor(b.progress*100)+'% grown']
  const crew=bedWorkers(s)
  const status=!e.garden?'Bring fruit':growers(s,crew)?Math.floor(e.progress*100)+'% grown':
    crew>nurses(s)?'Needs help':mismatch(s)?'Needs 2 Nurses':'Needs a Nurse'
  return ['Fungus garden',e.garden+(e.garden===1?' leaf':' leaves')+' · '+status]
}

export function drawFungus(c,s,time){
  if(s.lineage?.species!=='fungus')return
  const e=s.lineage.economy,b=e.deep
  const growth=b?.progress??e.progress,mold=(b?.mold??0)/100
  const leaves=b?b.remaining*3:Math.min(9,e.garden)
  c.save()
  c.translate(fungusPocket.x,fungusPocket.y)
  function oval(x,y,w,h,color,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fillStyle=color;c.fill()
  }
  for(let i=0;i<leaves;i++){
    const x=i%3*32-33,y=18-Math.floor(i/3)*13
    c.save()
    c.translate(x,y);c.rotate(Math.sin(i*35)*.6)
    oval(1,2,21,9,'#1e2712')
    oval(0,0,20,8,['#668d36','#89a843','#487546'][i%3])
    c.fillStyle='#bfd465';c.fillRect(-19,-.8,35,1.6)
    c.restore()
  }
  if(leaves||growth){
    c.lineWidth=1
    for(let i=0;i<49;i++){
      const reach=Math.sqrt((i+.5)/49)
      const x=54*reach*Math.sin(i*2.4),y=21*reach*Math.cos(i*2.4)
      const infected=mold>0&&x<102*mold-51
      const color=infected?'#8a9296':'#fbf2be'
      const v=Math.sin(time*.7+i)*.6
      c.beginPath();c.moveTo(x*.65,19)
      c.quadraticCurveTo(x-12,y+8,x+v,y)
      c.lineTo(x+4,y-4)
      c.moveTo(x,y);c.lineTo(x-6,y-5)
      c.strokeStyle=infected?'#4e5061':'#e2edb2a0';c.stroke()
      if(i%2||growth>i/50){
        const r=1.7+growth*1.75+.46*Math.sin(i)
        oval(x+v,y,r+1,r+1,infected?'#383744':'#917442')
        oval(x+v-.5,y-.7,r,r,color)
        oval(x+v-1.2,y-1.4,r*.55,r*.5,infected?'#bcc1c9':'#fff')
      }
    }
  }
  c.restore()
}
