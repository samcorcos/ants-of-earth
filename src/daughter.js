import {dist} from './terrain.js'
import {pantryTime} from './economy.js'
import {supplyRoute} from './supply.js'
import {ecologyOrder} from './ecology.js'
import {scentBarrier} from './scent.js'

const button=(key,label)=>'<button data-act="jam:'+key+'">'+label+'</button>'
const title=label=>'<small>'+label+'</small><button class="short-close" data-act="jam:dismiss" aria-label="Dismiss kitchen invitation">×</button>'

function pair(w,s){
  if(s?.habitat!=='house'||w?.active!=='house'||s.over||s.incursion||s.kitchenGift?.closed||s.time>=115)return
  const n=w.nodes[0],m=n.sim,b=m?.border,house=w.nodes.find(n=>n.id==='house')
  // The first settlement only. A later recolonization can occupy this
  // ground but is unrelated to the original shortcut.
  if(n.owner!=='us'||m.over||b?.took==null||house?.sim!==s||house.owner!=='us'||
     house.parent!=='home'||house.born<b.took||house.born>b.took+27)return
  const a=s.ants.find(a=>a.id===s.player&&!a.rival)
  if(!a||s.ecology.swept)return
  const f=s.foods[0]
  const next=s.ecology.kitchen?.next||s.ecology.kitchen?.watched
  if(!s.ecology.harvest){
    if(a.auto&&a.inside&&!a.load&&s.time<17)return {stage:'brood',a,m}
    if(a.load||!f.amount||a.inside||!['scout','idle'].includes(a.task)||(!f.seen&&dist(a,f)>=530))return
    return {stage:'lead',a,m,f}
  }
  if(!s.kitchenGift?.choice){
    const route=supplyRoute(w,'house','home')
    const send=s.sugar>=7&&route?.length===2&&!scentBarrier(w,route)
    return {stage:'give',a,m,send}
  }
  if(!a.auto&&a.task!=='idle')return
  return {stage:'edge',a,m,next}
}

export function daughterCard(w,s){
  const offer=pair(w,s)
  if(!offer)return ''
  const {stage,m,a,f,send,next}=offer
  const name='Worker '+String(a.number).padStart(2,'0')
  const family='Oak Hollow · '+m.sugar+' sugar'
  if(stage==='brood')return title(name+' · Brood')+'<p>'+family+'. Watch for a sweet scent east when she surfaces.</p>'
  if(stage==='lead')return title(name+' · First trail')+'<p>'+family+'. Lead a sweet run. Keep it or share with home.</p>'+
    button('lead',f.seen?'Gather jam':'Follow sweet scent')
  if(stage==='give'){
    const left=pantryTime(m,m.ants.filter(v=>!v.rival).length)
    const status=m.sugar?'~'+left+'s left':'at risk in '+Math.ceil(120-m.hungry)+'s'
    return title('The first jam')+'<p>'+family+' · '+status+'. '+
      (send?'25s trip · '+(s.sugar-6)+' stay here.':s.sugar<7?'Need seven to share.':'Direct route busy.')+'</p><div>'+
      (send?button('give','Send 6'):'')+button('keep','Keep here')+'</div>'
  }
  return title(name+' · Breakfast')+'<p>'+(next?'Avoid '+next+' edge. ':'Avoid bright tiles. ')+'</p><div>'+button('north','North'+(a.auto?'':' + Auto'))+button('south','South'+(a.auto?'':' + Auto'))+'</div>'
}

export function daughterAction(w,s,key,selectFood,act,order){
  const offer=pair(w,s)
  if(!offer)return
  const {stage,a,send}=offer
  const k=s.kitchenGift??={}
  if(key==='dismiss'){k.closed=true;return}
  if(stage==='lead'&&key==='lead'){selectFood(0);return}
  if(stage==='give'){
    if(key==='keep'){k.choice='keep';return 'Sugar stays in Pantry Lane'}
    if(key==='give'&&send){
      const before=s.sugar
      const note=order(w,'supply','home')
      if(s.sugar===before-6)k.choice='give'
      return note
    }
  }
  if(stage==='edge'&&['north','south'].includes(key)&&ecologyOrder(s,key)){
    if(!a.auto)act('auto')
    k.closed=true
    return 'Next jam trip · '+key+' trail'
  }
}
