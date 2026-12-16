import {relayPicker} from '../relay-duty.js'
import {farSweet,openingFork,passText,pantryStep} from '../border.js'

export function markRing(ctx,s,z){
  const b=s.border
  if(!b?.view||b.done)return
  const f=s.foods[b.food]
  const count=b.view.marks
  ctx.save()
  ctx.translate(f.x,f.y)
  if(s.time-b.view.at>2)ctx.globalAlpha=.6
  const r=54
  ctx.lineCap='round'
  for(let i=0;i<3;i++){
    const start=(i*2+1)*Math.PI/3+.1
    ctx.beginPath()
    ctx.arc(0,0,r,start,start+1.87)
    ctx.lineWidth=6/z
    ctx.strokeStyle='#291d13'
    ctx.stroke()
    ctx.lineWidth=3.5/z
    ctx.strokeStyle=i<Math.abs(count)?count>0?'#91efc0':'#ff8166':'#fff8e9aa'
    ctx.stroke()
  }
  ctx.restore()
}

export default {
  underlay:markRing,
  longScent:farSweet,
  scent(s,f,a){
    if(farSweet(s,f,a))return 'Far sweet scent'
    if(f.id===0&&openingFork(s,a))return 'Near sweet scent'
  },
  carried(s,a){
    if(a.load&&s.border&&!s.stats.delivered){
      if(a.source===s.border.food){
        const guide=!a.inside&&!a.errand&&!relayPicker(s,a)&&!globalThis.matchMedia?.('(pointer:coarse)').matches?
          'Right-click to steer this load. ':'Return to teach this trail. '
        return ['Your first plum',guide+'Pantry Lane takes 3 marks, 4 workers, 10 sugar and 2 protein.']
      }
      if(a.source===0&&!a.inside)return ['Teach a trail','Right-click a bend to steer this load. Once she delivers it, you can teach her sister the route.']
    }
  },
  scentHint(s,a){
    if(openingFork(s,a))return ['Find the first meal',
      matchMedia('(pointer:coarse)').matches?'Tap gold for sugar. Near gets you back to the brood sooner. Far prepares a shortcut at 4 workers. Y lists food in view.':
        'WASD to walk, E at food for one load. Click gold to repeat. Near is quick. Far prepares a shortcut at 4 workers. Y lists food in view.']
  },
  label(s,badge,zoom){
    const text=passText(s)
    if(text)badge(s.foods[s.border.food],Math.max(45,74*zoom),text,'#bcf5d6',{action:'pass'})
  },
  fieldOrder(s,type){
    const b=s.border
    if(!b||b.done||!['pass','seePass','hidePass'].includes(type))return
    if(type==='pass'&&b.ours?.strength===3)return {action:pantryStep(s)?.action??'site:house'}
    if(type==='hidePass'){b.hidden=true;return {}}
    if(type==='seePass'){
      b.shown=true
      return {look:s.foods[b.food]}
    }
    return {focus:s.focus===b.food?-1:b.food}
  }
}
