import {fastShelf,shelfPace,tendShelf,keeperMeal} from './seed-path.js'
import {heat} from './terrain.js'

// Inspired by hard seeds opening during germination in Florida harvesters.
// The timings and sugar values below are fictional, as is applying this
// behavior to the game's red harvester. One meal replaces one upkeep debit.
const stock=s=>s.lineage.economy
const rate=(s,t)=>s.climate?.event==='rain'?1.5:s.climate?.event==='drought'?.3:heat(t)>=.4?.5:1
const live=n=>n?.owner==='us'&&n.sim&&!n.sim.over&&n.sim.lineage?.species==='seed'
const eligible=w=>w.nodes.filter(live)

function obstacle(s,n){
  if(stock(s).tray)return 'Finish or return this batch first'
  if(n===6&&!s.rooms)return 'Dig a chamber for six seeds'
  if(stock(s).reserve<n)return 'Not enough dry seeds'
  if(s.sugar<=n/3)return 'Keep at least one sugar in store'
}
export function shelfOrder(s,action,run){
  if(s.lineage?.species!=='seed'||s.over)return 'No granary here'
  const e=stock(s)
  if(action==='shelf-return'){
    const t=e.tray
    if(!t||t.ripe)return 'Only unsprouted seeds can go back'
    e.reserve+=t.n
    if(t.run)e.ration.returned=true
    delete e.tray
    return 'Dry seeds returned · setup sugar spent'
  }
  if(!['shelf-3','shelf-6'].includes(action))return 'Choose three or six seeds'
  const n=Number(action.slice(6)),problem=obstacle(s,n)
  if(problem)return problem
  e.reserve-=n
  const quick=fastShelf(s,n)
  s.sugar-=n/3+Number(quick)
  e.tray={n,left:2*n,age:0}
  if(quick)e.tray.quick=true
  if(run){
    e.tray.run=run
    e.ration={run,served:0}
  }
  return 'Seeds moved to the damp shelf'
}

export function shelfStep(s,dt){
  const e=stock(s),t=e.tray
  if(!t)return
  if(t.ripe){
    t.age+=dt
    if(t.age>=60-1e-8){
      e.lastTray=(2*t.n-t.left)+' meals eaten · '+t.left+' spoiled'
      delete e.tray
    }
  }else{
    if(s.pathId==='keepers'||t.keeper!=null)tendShelf(s,t,dt)
    t.age+=dt*rate(s,s.time)*shelfPace(s,t)
    if(t.age>=t.n*8-1e-8){t.ripe=true;t.age=0}
  }
}

// Called only on a worker upkeep tick. The meal cannot fund a shipment.
export function eatSprout(s){
  const e=stock(s),t=e.tray
  if(s.pathId==='keepers')keeperMeal(s,t)
  if(t.run)e.ration.served++
  e.meals=(e.meals||0)+1
  if(!--t.left){
    e.lastTray=2*t.n+' meals eaten · none spoiled'
    delete e.tray
  }
}

function estimate(s,n,age=0,pace=1){
  let delay=0
  // Include the next heat change, extrapolate current regional weather.
  while(age+1e-8<n*8&&delay<160)age+=rate(s,s.time+(++delay))*pace
  return delay
}
function trayNote(s){
  const t=stock(s).tray
  if(t.ripe)return t.left+' meals left · spoil in '+Math.ceil(60-t.age)+'s'
  return t.n+' seeds · ready in about '+estimate(s,t.n,t.age,shelfPace(s,t))+'s'+(t.quick?(shelfPace(s,t)>1?' · Nurse attending':' · Nurse away'):'')
}
const advice='<p>Short on sugar? Mill dry grain now or send six sugar by convoy in 25s per leg. Open a shelf ahead of trouble. Return seeds before they sprout to recover the grain.</p>'
const life='<p>Each sprouted seed feeds workers in place of two sugar. Unused meals spoil after 60s. Hot pavement slows opening. Drought slows it further.</p>'
const button=(action,label,disabled)=>'<button data-act="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
function options(s,prefix,remaining){
  return [3,6].filter(n=>n<=remaining).map(n=>{
    const quick=fastShelf(s,n)
    return button(prefix+n,n+' seeds · '+(n/3+Number(quick))+' sugar · ~'+estimate(s,n,0,quick?2:1)+'s'+(quick?' · Nurse':''),
      obstacle(s,n))
  }).join('')
}

export function shelfHTML(s){
  if(s.lineage?.species!=='seed')return ''
  const e=stock(s),t=e.tray
  if(!e.grain&&!e.reserve&&!t&&!e.lastTray)return ''
  const help=s.pathEarned&&s.pathId==='keepers'?'<p>A Nurse underground at setup adds one sugar if you can spare it. The paid batch opens twice as fast while a Nurse is on duty.</p>':
    s.pathEarned&&s.pathId==='runners'?'<p>Carriers gathered '+(e.extraSeeds||0)+' extra seeds in place of sugar.</p>':''
  return help+(t?'<p><strong>'+trayNote(s)+'</strong></p>'+(!t.ripe?button('lineage:shelf-return','Return seeds · setup sugar spent'):''):'')+
    '<details><summary>Damp shelf · '+(e.meals||0)+' meals served</summary>'+advice+life+
    (t?'':options(s,'lineage:shelf-',6)+
      '<p>'+(obstacle(s,3)||obstacle(s,6)||'Keep extra grain dry for emergency milling.')+'</p>')+
    (e.lastTray?'<p>Last shelf · '+e.lastTray+'</p>':'')+
    '<p>Florida harvesters can exploit seeds that have already germinated and split. Here red harvesters borrow that behavior. Nurse duty speeds preparation in the game. Times and yields are invented.</p></details>'
}

export function rationStatus(w){
  const r=w.finale.rations
  const rows=r.slots.map(slot=>{
    const n=w.nodes.find(n=>n.id===slot.id&&live(n)&&n.sim.seed===slot.seed)
    const e=n&&stock(n.sim)
    const valid=e?.ration?.run===r.run
    return {slot,returned:valid&&e.ration.returned,count:valid?e.ration.served:0}
  }).filter(row=>!row.returned)
  const total=rows.reduce((sum,row)=>sum+row.count,0)
  const left=9-rows.reduce((sum,row)=>sum+row.slot.n,0)
  return {rows,total,left,ready:total>=14&&rows.filter(row=>row.count).length>=2}
}
export function rationOrder(w,action){
  const r=w.finale.rations
  if(!r)return 'No ration trial'
  const [,id,key]=action.split('-')
  const n=eligible(w).find(n=>n.id===id)
  if(!n)return 'Choose a living granary'
  const s=n.sim,e=stock(s)
  if(key==='return'&&e.tray?.run===r.run)return shelfOrder(s,'shelf-return')
  if(!['3','6'].includes(key))return 'Choose three or six seeds'
  const {rows,left}=rationStatus(w)
  if(rows.some(row=>row.slot.id===id))return 'One shelf per nest'
  if(left<Number(key))return 'Nine trial seeds in total'
  const problem=obstacle(s,Number(key))
  if(problem)return problem
  r.slots=rows.map(row=>row.slot)
  r.slots.push({id,seed:s.seed,n:Number(key)})
  return shelfOrder(s,'shelf-'+key,r.run)
}

export function rationChoice(w){
  const available=eligible(w).filter(n=>!obstacle(n.sim,3))
  const price=w.path?.id==='keepers'&&w.path.completed?' A staffed batch costs an extra sugar when affordable.':''
  const possible=available.length,ready=possible>=3||possible===2&&available.some(n=>!obstacle(n.sim,6))
  return '<p>Feed workers 14 meals in 120s using just nine seeds across at least two nests. Choose batches of three or six. A busy nest can use a big batch before it spoils.</p>'+
    life+'<p>'+possible+' granaries can start. Spend one sugar per three seeds.'+price+' '+(ready?'Keep extra dry grain for milling.':'Prepare three small shelves or one large and one small.')+'</p>'+
    button('ending:mill','Choose shelves · start 120s trial',!ready)
}
export function rationBoard(w){
  const {rows,total,left}=rationStatus(w)
  return '<b>'+total+'/14 meals · '+left+' of 9 seeds left to place</b>'+
    '<p>One shelf per nest. Busy workers eat more. Each seed gives two meals for 60s after opening. Times assume current weather.</p>'+
    '<div class="ending-ledger">'+eligible(w).map(n=>{
      const s=n.sim,e=stock(s),t=e.tray
      const row=rows.find(row=>row.slot.id===n.id&&row.slot.seed===s.seed)
      const workers=s.ants.filter(a=>!a.rival&&!a.visiting).length
      const prefix='ending:tray-'+n.id+'-'
      const info=workers+(workers===1?' worker':' workers')+' · '+s.sugar+' sugar · '+e.reserve+' dry seeds'
      const status=row?row.count+' eaten'+(t?.run===w.finale.rations.run?' · '+trayNote(s):' · finished'):t?'Other shelf in use':obstacle(s,3)
      const act=row?(t?.run===w.finale.rations.run&&!t.ripe?button(prefix+'return','Return seeds · lose setup sugar'):''):t?'':options(s,prefix,left)
      return '<div><span>'+n.name+'<small>'+info+'</small>'+(status?'<small>'+status+'</small>':'')+'</span>'+act+'</div>'
    }).join('')+'</div>'+advice
}

export default {
  id:'storeroom',applies:s=>!!s.lineage?.economy?.tray?.ripe,upkeep:eatSprout
}
