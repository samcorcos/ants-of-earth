// Three saved campaigns produced by ordinary simulation and player commands.
// No user-provided data is interpolated. Each visit inflates a fresh copy.
import nursery from './turns/nursery.json.gz'
import queen from './turns/queen.json.gz'
import creek from './turns/creek.json.gz'
import rose from './turns/rose.json.gz'

export const turns=[
  {id:'queen',bytes:queen,place:'Oak Hollow',title:'A queen on foot',label:'40 seconds · field party',panel:'groupPanel',
    story:'A hungry rival is moving her nest to the peach. Send sisters to turn the escort back, or leave them at work and let Red abandon the old gate.'},
  {id:'creek',bytes:creek,place:'Willow Creek',title:'The race for the creek',label:'95 seconds · expansion',panel:'distress',
    story:'Your independent daughter has raised a queen. Launch from Pantry Lane first, or keep the food and let your daughter take the crossing.'},
  {id:'nursery',bytes:nursery,place:'Oak Hollow',title:'One strong sister or two?',label:'5 minutes · leafcutters',panel:'stores',
    story:'Two larvae are hungry. Raise one large worker or share the food. After each meal, open Stores to feed again. Watch who emerges first.'},
  {id:'rose',bytes:rose,place:'Rose Garden',title:'A nursery goes quiet',label:'3 minutes · seven nests',panel:'distress',
    story:'The garden has sugar but no protein. Its oldest workers are dying. Send food, change where the scouts look, or lead the search yourself.'}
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
  if(n.owner!=='us'||s.over)return 'Rose Garden fell. A fresh queen can try again.'
  if(dt<180)return
  const meals=s.stats.fed-run.fed,waiting=s.larvae
  return meals+' brood meal'+(meals===1?'':'s')+' in three minutes · '+waiting+' still waiting · '+s.protein+' protein left.'
}
