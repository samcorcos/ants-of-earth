// A full founding nest can afford to learn one new fruit trail.
// Never change a worker's role, reserve policy or standing trip.
import {reserveTarget} from './economy.js'
import {repeatBlock} from './haul.js'
import {learnedCircuit,planRoute} from './trail.js'
import {dist} from './terrain.js'

function ready(s,a,n){
  return s.mode==='oak'&&s.habitat==='home'&&!s.rooms&&n>=2&&n<6&&!s.larvae&&
    n+s.brood.length>=s.capacity&&s.sugar>=reserveTarget(s,n)&&s.protein>=6&&
    a.auto&&a.role==='general'&&!a.haul&&!a.errand&&!a.visiting&&
    !s.reserve&&s.focus<0&&!s.opening?.active&&!s.pledge&&!s.searchNest&&
    !s.satellite&&!s.incoming&&!s.incursion&&!s.group
}

const sweeping=b=>b.task==='scout'||b.outbound?.job==='scout'
const safeFruit=(s,f)=>f.seen&&f.kind==='sugar'&&!f.heavy&&!(f.alarm>s.time)

// At most two search legs at once. When a worker discovers fruit, one
// can test it while the other comes back. Count her load through storage.
// Zero, stale and absent reports must not reveal a distant patch.
export function spareTrip(s,a,team,routes,signals){
  if(!ready(s,a,team.length)||a.health<.8)return
  if(team.some(b=>b.load==='sugar')||s.foods.some(f=>f.kind==='sugar'&&routes.has(f.id)))return
  let best
  for(const f of s.foods){
    if(!safeFruit(s,f)||!((signals?signals.get(f.id)?.amount:f.amount)>0))continue
    if(f.taught)return
    if(!best||dist(a,f)<dist(a,best))best=f
  }
  if(best)return best
  if(team.filter(sweeping).length<2)return 'scout'
}

// Player-facing map facts only. A find is not a paid trip.
export function spareGoal(s,a){
  if(s.rooms||s.issued<2||s.recruit||a.afterDrop||a.nextJob||s.over)return
  const team=s.ants.filter(b=>!b.rival&&!b.visiting)
  if(!ready(s,a,team.length))return
  const number=b=>String(b.number).padStart(2,'0')
  const work=team.find(b=>b.auto&&!b.haul&&b.role==='general'&&
    (b.load==='sugar'||b.task==='forage'||b.outbound?.job==='forage')&&
    s.foods[b.source]?.seen&&s.foods[b.source].kind==='sugar'&&!s.foods[b.source].taught)
  const free=a.task==='idle'||sweeping(a)||a.task==='home'&&!a.load
  if(work){
    const f=s.foods[work.source]
    const title='Worker '+number(work)+(work.load?' carries ':' found ')+f.name
    if(work===a&&!a.load)return [title,'Let her try the first load or press K to call her back and dig.']
    if(work!==a&&!free)return
    return [title,work===a?'Dig after delivery. The nest is full.':'Dig space for three while she brings in sugar.','dig']
  }
  if(!free)return
  const fruit=s.foods.filter(f=>safeFruit(s,f)&&f.amount&&f.taught).sort((u,v)=>v.fades-u.fades)[0]
  if(fruit&&a.task==='idle'&&!a.load&&team.length===2){
    const b=team.find(b=>b!==a&&ready(s,b,2)&&b.task==='idle'&&!b.load&&
      !b.afterDrop&&!b.nextJob&&!repeatBlock(s,b,fruit))
    if(b&&fruit.amount>=2)return [fruit.name+' trail ready',
      number(b)+' repeats '+fruit.name+'. '+number(a)+' digs three places for 1 sugar. K to dig only.',
      'splitFruit:'+fruit.id+':'+b.id+':'+a.id]
  }
  if(fruit&&a.task==='idle'&&!repeatBlock(s,a,fruit))return [fruit.name+' trail ready',
    'Send '+number(a)+' for more sugar, or press K to dig space for three. The nest is full.','trialFruit:'+fruit.id+':'+a.id]
  const scouts=team.filter(b=>sweeping(b)&&b.role==='general')
  if(!fruit&&scouts.length){
    const who=scouts.map(number).join(' and ')
    return [(scouts.length===1?'Worker ':'Workers ')+who+' scouting',
      'No working fruit trail. '+number(a)+' can dig space for three or keep searching.','dig']
  }
}

// Follow an active Repeat into the first chamber. A scout may have
// walked a long search loop. Use the same cost model as Orders.
const seen=new WeakMap()
function compare(s,a){
  if(s.habitat!=='home'||s.mode!=='oak'||s.rooms!==1||s.issued<2||s.issued>4||
    s.over||s.searchNest||s.satellite||s.incursion||s.focus>=0||s.sugar<=2||
    a.task!=='idle'||a.auto||a.haul||a.afterDrop||a.nextJob||a.load||a.role!=='general')return
  const b=s.ants.find(b=>b!==a&&!b.rival&&!b.visiting&&b.haul&&b.auto)
  if(!b||seen.get(s)===b.haul||b.haul.feedOnce||b.haul.digOnce)return
  const f=s.foods[b.haul.source]
  if(!f||!safeFruit(s,f)||f.amount<2||!f.taught||!f.line?.length||f.planned)return
  const current=learnedCircuit(s,f)
  if(!current)return
  const direct=planRoute(s,f)
  if(!direct.path.length||current.seconds-direct.seconds<Math.max(8,direct.seconds/4))return
  return {current,direct,b,f,key:'cutFruit:'+f.id+':'+b.id+':'+a.id}
}

export function shortenGoal(s,a){
  const q=compare(s,a)
  if(!q)return
  const {current,direct,b,f,key}=q
  const risk=direct.risk?' Red is close.':direct.hot?' The slab is hot.':''
  return ['A shorter '+f.name+' run?',
    'Worker '+String(b.number).padStart(2,'0')+' takes about '+current.seconds+'s. A direct trail could take '+direct.seconds+'s.'+risk+' She finishes this trip first.',key]
}

export function reviewFruit(s,a,key){
  const q=compare(s,a)
  if(!q||q.key!==key)return
  seen.set(s,q.b.haul)
  return {id:q.f.id,scoutPath:true,current:q.current}
}
