import {terrain} from './terrain.js'

const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const only=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k))

// Never accept a vacant field beside a living colony, a duplicated plot,
// an invented food type or a second clock with overdue turns to replay.
export function validGround(w,n){
  const g=n.vacantGround
  if(g===undefined)return true
  if(n.owner!=='wild'||n.redNest||n.sim&&!n.sim.over||!only(g,['seed','age','tick','plots'])||
     !whole(g.seed,0xffffffff)||g.seed!==n.groundSeed||!whole(g.age,Math.floor(w.tick/30))||
     !whole(g.tick,w.tick)||w.tick-g.tick>=30||!Array.isArray(g.plots))return false
  const base=terrain(g.seed).foods
  return g.plots.length===base.length&&base.every((b,i)=>{
    const p=g.plots[i]
    if(p===null)return true // no corresponding ordinary source on this terrain
    if(!only(p,['amount','max','fell','disperse','clutch'])||
       !whole(p.max,Math.max(b.max,b.kind==='sugar'?20:4))||!p.max||!whole(p.amount,p.max))return false
    const fruit=b.kind==='sugar'
    if(p.fell!==undefined&&(!whole(p.fell,g.age)||
       (fruit?p.fell<1801||p.fell%120!==1:p.fell<3600||p.fell%600!==0)))return false
    if(p.disperse!==undefined&&(fruit||!whole(p.disperse,g.age+2430)))return false
    const c=p.clutch
    return c===undefined||!fruit&&!b.heavy&&only(c,['host','at'])&&
      whole(c.host,base.length-1)&&base[c.host].kind==='sugar'&&g.plots[c.host]!=null&&
      p.fell>=4800&&p.max<=2&&c.at===p.fell+210&&p.disperse===p.fell+1200
  })
}
