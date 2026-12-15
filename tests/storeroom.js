// node tests/campaign-run.js seed --qualified --seed 42 --save /tmp/bank.json
// node tests/storeroom.js /tmp/bank.json [--drought]
// Repeat with 73. Seed 17 needs the three smaller batches for this strategy.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,order,site,visit} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {endingOrder} from '../src/endings.js'
import {lineageOrder} from '../src/lineage.js'

const data=JSON.parse(readFileSync(process.argv[2])),base=data.realm
site(base).sim=data.s
const stock=s=>s.lineage.economy
const time=w=>Math.round(w.time)
const meals=(w,id)=>(stock(site(w,id).sim).meals||0)-(stock(site(base,id).sim).meals||0)
function second(w){
  for(let i=0;i<30;i++){
    const s=site(w).sim
    step(s,1/30)
    recordHistory(s)
    advance(w,1/30)
  }
}
let winner
assert.ok(base.qualified&&!base.won&&base.species==='seed')
console.log('Seed',base.seed,'· placed at Oak, Creek, Pantry · result and meals eaten by 120s')
for(const [home,creek,house] of [[0,0,0],[3,6,0],[6,3,0],[3,3,3]]){
  const w=structuredClone(base)
  endingOrder(w,'mill')
  for(const [id,n] of Object.entries({home,creek,house})){
    if(n)assert.match(endingOrder(w,'tray-'+id+'-'+n),/moved/)
  }
  for(let t=0;t<120;t++)second(w)
  console.log(home,creek,house,w.finale.status,w.finale.elapsed,meals(w,'home'),meals(w,'creek'),meals(w,'house'))
  if(!home)assert.ok(!w.won)
  if(w.won&&!winner)winner=w
}
assert.ok(winner,'At least one plan must feed enough workers')
if(process.argv.includes('--drought')){
  assert.ok(time(winner)<=4740)
  while(time(winner)<4740)second(winner)
  const start=site(winner,'desert').sim
  console.log('Mojave at 4740s',start.sugar,'sugar',stock(start).reserve,'grain')
  const losses={}
  for(const choice of ['wait','mill','small','large','return','early-convoy']){
    const w=structuredClone(winner)
    visit(w,'desert')
    const s=site(w).sim,e=stock(s)
    if(choice==='small')assert.match(lineageOrder(s,'shelf-3'),/moved/)
    if(['large','return'].includes(choice))assert.match(lineageOrder(s,'shelf-6'),/moved/)
    if(choice==='return')assert.match(lineageOrder(s,'shelf-return'),/returned/)
    if(choice!=='wait')lineageOrder(s,'mill')
    let firstLoss
    const dispatch=choice==='early-convoy'?4740:5025
    while(time(w)<5080){
      if(time(w)===dispatch){
        visit(w,'creek')
        assert.match(order(w,'supply','desert'),/Six sugar/)
        visit(w,'desert')
      }
      second(w)
      if(s.stats.lost>start.stats.lost)firstLoss??=time(w)
    }
    losses[choice]=s.stats.lost-start.stats.lost
    console.log(choice,e.lastTray||'no sprouts','first loss',firstLoss||'none','losses',losses[choice],'sugar',s.sugar,'dry',e.reserve)
  }
  assert.ok(losses.large<losses.mill,'Timing germination should change survival at this crossing')
}
