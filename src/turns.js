import {heat,heatResult} from './turns/heat.js'
// Saved campaigns produced by ordinary simulation and player commands.
// No user-provided data is interpolated. Each visit inflates a fresh copy.
import move from './turns/move.json.gz'
import crop from './turns/crop.json.gz'
import nursery from './turns/nursery.json.gz'
import queen from './turns/queen.json.gz'
import creek from './turns/creek.json.gz'
import rose from './turns/rose.json.gz'

export const turns=[
  {id:'queen',bytes:queen,place:'Oak Hollow',title:'A queen on foot',label:'40 seconds · field party',panel:'groupPanel',
    story:'A hungry rival is moving her nest to the peach. Send sisters to turn the escort back, or leave them at work and let Red abandon the old gate.'},
  {id:'move',bytes:move,place:'Oak Hollow',title:'Three scouts and a queen',label:'90 seconds · nest choice',panel:'orders',
    story:'Five workers, two young and twelve sugar. Open Move nest to inspect Stone lip, or stay here. Can three scouts meet and bring the family closer to the plums before the pantry runs dry?'},
  {id:'crop',bytes:crop,place:'Pantry Lane',title:'A pantry full of jam',label:'150 seconds · wood ants',panel:'lineages',
    story:'A flight took the last protein. An egg will hatch in under a minute. Stay focused on jam, or open Full crops to let returning sisters change jobs. How soon can they feed the larva?'},
  heat,
  {id:'creek',bytes:creek,place:'Willow Creek',title:'The race for the creek',label:'95 seconds · expansion',panel:'distress',
    story:'Pantry Lane has exactly enough food for one flight. Take the crossing and risk an empty pantry, or let Rose Garden raise an independent colony.'},
  {id:'nursery',bytes:nursery,place:'Oak Hollow',title:'One strong sister or two?',label:'5 minutes · leafcutters',panel:'stores',
    story:'Two larvae are hungry. Raise one large worker or share the food. After each meal, open Stores to feed again. Watch who emerges first.'},
  {id:'rose',bytes:rose,place:'Rose Garden',title:'The last two sisters',label:'6 minutes · rescue',panel:'distress',
    story:'No young workers remain. Can you feed the brood and keep an adult alive until the next sister emerges? Check Alerts again after digging.'}
]
export const supported=()=>typeof DecompressionStream==='function'
export async function unpack(t){
  const body=new Blob([t.bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(body).json()
}
export function turnsHTML(){
  return '<p>Try a decision from a real campaign. Time starts paused. Use Play or Space after choosing. Return here from the menu to rewind. Your own game stays untouched.</p><div class="turns">'+
    turns.map(t=>'<button data-act="tryTurn:'+t.id+'"><small>'+t.place+' · '+t.label+'</small><b>'+t.title+'</b><span>'+t.story+'</span></button>').join('')+'</div>'
}
export function turningResult(run,w){
  const by=id=>w.nodes.find(n=>n.id===id)
  const dt=w.time-run.start
  if(run.id==='move'||run.id==='crop'){
    const s=by(run.id==='move'?'home':'house').sim
    if(!s||s.over)return 'The nest fell. Rewind to try another plan.'
    if(run.id==='move'){
      if(dt<90)return
      const where=s.relocated?s.relocated.goal.name:s.lastSearch?'Scouts recalled':'Stayed under the oak'
      return where+' · '+(s.stats.delivered-run.loads)+' deliveries · '+s.sugar+' sugar left. Check how much fruit is still on the trail.'
    }
    if(s.stats.fed>run.meals)run.mealAt??=Math.ceil(dt-1e-6)
    if(dt<150)return
    return (run.mealAt?'Fed at '+run.mealAt+'s':'Still no meal')+' · '+s.sugar+' sugar saved · '+(s.crop?.contacts||0)+' pauses after pantry encounters.'
  }
  if(run.id==='heat')return heatResult(run,w)
  if(run.id==='queen'){
    const r=by('home').sim.rival
    if(r.exodus)return
    return r.moved?'Red reached the peach. Watch the old entrance for unclaimed fruit.':
      r.deferred?'The escort turned back. Your sisters can return to work.':'The escort broke up before settling.'
  }
  if(run.id==='creek'){
    const n=by('creek')
    if(n.owner==='wild'&&dt<100)return
    if(n.owner==='kin')return 'An independent branch holds the crossing. Back it in the Atlas or trade with it.'
    if(n.owner==='us')return 'You hold the crossing. Check your new brood before the river rises.'
    return 'The flight window has passed. Check who controls the crossing.'
  }
  if(run.id==='nursery'){
    const s=by('home').sim
    const raised=s.ants.find(a=>!a.rival&&a.career?.frame?.raised)
    if(raised)return 'Worker '+raised.number+' can carry a beetle alone. Her larger body takes more sugar to maintain.'
    if(dt<320||s.brood.some(b=>b.major))return
    const count=s.ants.filter(a=>!a.rival&&a.career?.nurses?.length).length
    return count+' new sister'+(count===1?'':'s')+' with a known nurse. Inspect a worker to see who fed her.'
  }
  const n=by('garden'),s=n.sim
  if(n.owner!=='us'||s.over)return 'Rose Garden fell before a sister emerged. Try digging and sending a younger worker while the brood grows.'
  if(dt<360)return
  const meals=s.stats.fed-run.fed,waiting=s.larvae
  const team=s.ants.filter(a=>!a.rival&&!a.visiting)
  return team.length+' adult'+(team.length===1?'':'s')+' alive at six minutes · '+meals+' fed · '+waiting+' waiting.'+(team.length===1?' The last worker still needs relief.':'')
}
