import {onCacheWatch} from './relay-duty.js'
// A hypothetical wood-ant outpost in a dry wash. Reuse the rose's aphids,
// ladybirds and physical guard radius. The dry stem gets no rain reprieve.
import {dist} from './terrain.js'
import {roseStep,stemDefense} from './rose.js'
import {crowdedDew,dewNews} from './recruit.js'
import {biasOf} from './worker-traits.js'

const site=w=>w.nodes.find(n=>n.id==='desert')
export function wash(w){
  const n=site(w)
  if(n?.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='guard')return n.sim
}
const team=s=>s.ants.filter(a=>!a.rival&&a.role==='guard'&&a.auto&&!a.errand&&!a.load&&
  !s.group?.members.some(g=>g.id===a.id)&&a.id!==s.wood?.id&&!onCacheWatch(s,a))
const label=a=>'Worker '+String(a.number).padStart(2,'0')
const sentries=s=>team(s).slice(0,s.mesquite?.posts||0)
export const onWatch=(s,a)=>!!s.mesquite?.posts&&sentries(s).includes(a)
const cost=n=>n.defense?'one guard post':'four sugar'

export function stake(w){
  const s=wash(w),n=site(w)
  if(!s)return 'Hold Mojave Wash first'
  if(n.defense)n.defense--
  else if(s.sugar>=4)s.sugar-=4
  else return 'Mojave needs a guard post or four sugar'
  if(!s.mesquite?.rose.aphids){
    // A winged aphid can settle on an emptied stem. Keep its patch ID so a
    // returning worker, a rival report or a saved trail keeps the same target.
    const id=s.mesquite?.id??s.foods.length
    s.foods[id]={x:1810,y:840,id,kind:'sugar',amount:6,max:6,name:'Honeydew',heavy:false,seen:false,perennial:true}
    s.mesquite={id,age:0,dues:0,loads:0,posts:0,held:0,
      rose:{aphids:6,growth:0,cues:0,lost:0,repelled:0,visits:0,rest:0,sticky:48}}
  }
  const m=s.mesquite
  m.open=true
  return {seed:s.seed,held:m.held,repelled:m.rose.repelled}
}

export function watchOrder(s,key){
  const m=s?.mesquite
  if(!m?.open)return 'No outpost here'
  if(m.report?.aphids===0)return 'The stem is bare'
  if(key==='harvest'){
    m.thin=!m.thin
    return m.thin?dewNews(s,s.foods[m.id])||'Collect at four drops':'Collect only on demand'
  }
  if(!['0','1','2'].includes(key))return 'Choose a patrol size'
  if(team(s).length<Number(key))return 'Assign another Guard on Auto in Workers'
  m.posts=Number(key)
  return m.posts?sentries(s).map(label).join(' and ')+' sent to the mesquite':'Guards released to roam'
}

// Keep actual workers on opposite sides of the stem. Manual control,
// field parties, load delivery and a named tree patrol take precedence.
export function stand(s,a,surface){
  const m=s.mesquite
  if(!m?.posts)return false
  const i=sentries(s).indexOf(a)
  if(i<0)return false
  const f=s.foods[m.id],goal={x:f.x+(i?43:-43),y:f.y}
  a.escortId=null
  if(a.task!=='escort'||!a.target||dist(a.target,goal)>6)
    surface(s,a,goal,'escort','Watching the mesquite')
  a.refresh=s.time+.4
  return true
}

export function watchStep(s,delivered,report){
  const m=s.mesquite,r=m.rose,f=s.foods[m.id]
  m.loads+=delivered.filter(id=>id===m.id).length
  m.age++
  const near=s.ants.filter(a=>!a.inside&&dist(a,f)<180)
  const observer=near.find(a=>!a.rival)
  if(!r.aphids){
    if(observer){
      m.report={at:m.age,witness:label(observer),aphids:0,guards:0,hunters:0}
      m.posts=0
      m.thin=false
    }
    return
  }
  r.guards=stemDefense(near,f).guards
  m.guarded=r.guards>0
  if(m.guarded)m.held++
  const note=(_,text,kind)=>{
    if(!observer)return
    if(text.startsWith('A ladybird found')&&r.guards)text='Ladybird approaching · the stem is guarded'
    if(text.startsWith('Two ladybirds')&&r.guards>=2)text='Two ladybirds approaching · both leaves guarded'
    report(s,label(observer)+' · '+text.replaceAll('rose','mesquite').replace('The tender','A worker'),kind)
  }
  roseStep(s,1,f,note,m)
  if(m.guarded&&r.aphids&&(m.dues+=r.aphids)>=60){
    m.dues=0
    f.amount=Math.min(6,f.amount+1)
  }
  if(!r.aphids){
    f.amount=0
    if(observer){m.posts=0;m.thin=false}
  }
  r.lastDrops=f.amount
  if(observer)m.report={at:m.age,witness:label(observer),aphids:r.aphids,guards:r.guards,
    rival:near.some(a=>a.rival&&a.visible),
    hunters:r.beetle&&!r.beetle.retreat?(r.beetle.pair?2:1):0}
}

export function watchStatus(w){
  const s=wash(w),f=w.finale.watch,m=s?.mesquite
  if(!m||s.seed!==f.seed)return {lost:'Mojave Wash was lost'}
  const held=m.held-f.held,repelled=m.rose.repelled-f.repelled
  if(!m.rose.aphids&&m.report?.aphids===0)return {lost:'The ladybirds stripped the stem'}
  return {held,repelled,ready:held>=60&&repelled&&m.guarded&&m.rose.aphids>=5}
}
export function closeWatch(w){
  const s=wash(w)
  if(s?.mesquite&&s.seed===w.finale.watch.seed){
    s.mesquite.open=false
    s.mesquite.posts=0
    s.mesquite.thin=false
  }
}

const button=(key,text,on=false,disabled=false)=>'<button data-act="'+key+'" aria-pressed="'+on+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
export function watchChoice(w){
  const s=wash(w),n=site(w)
  if(!s)return '<p>Hold Mojave Wash to claim a honeydew outpost.</p>'
  return '<p>Defend aphids against ladybirds. Their honeydew can feed Mojave through drought while workers guard the stem.</p>'+
    '<p>Spend '+cost(n)+' at Mojave. Keep watch for 60s, drive off a hunter and hold five live aphids within 120s. Failure releases the patrol without a refund.</p>'+
    button('ending:guard','Open the watch · '+cost(n),false,!n.defense&&s.sugar<4)
}

export function watchPanel(s,local=true,trial=false){
  const m=s?.mesquite
  if(!m?.open)return ''
  const news=m.report,guards=sentries(s)
  if(news?.aphids===0)return '<h2>Mesquite watch</h2><p>'+news.witness+' found the stem bare. The outpost has stopped producing honeydew.</p>'
  const key=trial?'ending:watch-':'lineage:wood-watch-'
  const note=m.thin&&dewNews(s,s.foods[m.id])
  const summary=!news?(guards.length?'Patrol sent northeast. Waiting for a sighting.':'Send a Guard to scout the wild stem northeast of the nest.'):
    news.witness+' · '+(m.age-news.at?m.age-news.at+'s ago · ':'')+news.aphids+' aphids · '+news.guards+' defending · '+news.hunters+' hunting'+(news.rival?' · Red spotted':'')
  return '<h2>Mesquite watch</h2><p>'+summary+'</p>'+
    '<p>'+(guards.map(a=>label(a)+(a.health<.66?' (hurt)':'')).join(' and ')||'No Guard assigned')+' · '+m.loads+(m.loads===1?' load':' loads')+' home</p>'+
    '<div class="choices">'+[0,1,2].map(i=>button(key+i,['Release','Send one','Send two'][i],m.posts===i,team(s).length<i)).join('')+
      button(key+'harvest',m.thin?'Stop extra harvest':'Collect at 4 drops',!!m.thin)+'</div>'+
    (note?'<p>'+note+'</p>':'')+
    '<p>A sticky stem attracts a pair. Collect early or station two workers. Red can discover this route. Extra trips cost energy at noon and pause at 60 sugar or when you focus a trail.</p>'+
    (local?button('workers','Assign Guards')+(guards.length?button('watch:'+guards[0].id,'Watch '+label(guards[0])):''):button('visit:desert','Visit Mojave Wash'))
}
export function watchBoard(w){
  const {held,repelled,lost}=watchStatus(w)
  if(lost)return '<p>'+lost+'</p>'
  return '<b>'+Math.min(60,held)+'/60s defended · '+repelled+' driven off</b>'+
    '<p>Repel at least one hunter and hold five living aphids at the stem.</p>'+watchPanel(wash(w),w.active==='desert',true)
}

function desert(s,e,ants,delivered,t,{warn,achieve}){
  const heat=t>=45&&t<115
  if(heat){
    if(e.policy)for(const f of s.foods)if(f.x>1250)warn(s,f)
    const outside=ants.filter(a=>!a.inside&&a.x>1250)
    // Additional worker-seconds of upkeep in exposed ground.
    for(const a of outside)s.energy+=Math.max(.5,2-biasOf(s,a))
  }
  if(t===115&&s.sugar>=5&&ants.length>=3)achieve(s,'The colony made it to dusk with five sugar in reserve')
}

export default {
  id:'mesquite',habitat:'desert',second:desert,
  receipts(s,delivered,report){
    if(s.mesquite)watchStep(s,delivered,report)
  },
  foodPriority(s,f,routes,carriers,clue){
    if(f.perennial&&s.mesquite?.thin&&s.focus<0&&crowdedDew(s,f,clue)&&
      !routes.get(f.id)&&s.sugar+2*carriers.sugar<60)return 'focus'
  },
  orders(){
    return 'Open sand east costs extra energy at noon (45–115s). Rest shifts free workers west. Reach dusk at 115s with 3 workers and 5 sugar.'
  }
}
