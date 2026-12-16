// Willow's empty route under drought. Reuse the wood-ant campaign through
// the first shipment. All branches start from the same saved field.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {advance,order,site,visit,workers} from '../src/campaign.js'
import {sugarCarriers} from '../src/economy.js'
import {trailConflict} from '../src/caretaker.js'
import {pantryOrder} from '../src/pantry.js'
import {recruitOrder} from '../src/recruit.js'
import {searchOrder} from '../src/search.js'
import {command,step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {earn,restore,checkpoint,second} from './paired-relief-run.js'

const {values:{save,from,earliest,loaded},positionals:branches}=parseArgs({allowPositionals:true,
  options:{from:{type:'string'},earliest:{type:'boolean'},save:{type:'string'},loaded:{type:'string'}}})
const clock=w=>w.tick/30
const time=w=>Math.round(clock(w)*10)/10

function warning(raw){
  const w=restore(raw)
  if(clock(w)===3380||clock(w)===3369){
    assert.ok(!loaded,'Use a start before 3219s to capture the loaded control')
    return raw
  }
  assert.equal(clock(w),3024)
  const creek=site(w,'creek'),desert=site(w,'desert')
  assert.ok(visit(w,'creek'))
  recruitOrder(creek.sim,'old')
  searchOrder(creek.sim,'fan')
  console.log(time(w),order(w,'delegate','creek'))
  let first
  for(;clock(w)<3380;second(w)){
    if(clock(w)%5===0&&workers(desert.sim)>=2&&desert.sim.reserve!==32){
      assert.ok(visit(w,'desert'))
      order(w,'reserve','desert')
    }
    if(clock(w)===3219){
      const inbound=sugarCarriers(creek.sim)
      console.log(time(w),inbound.length,'sugar carriers')
      assert.equal(inbound.length,3)
      assert.equal(trailConflict(creek),'')
      if(loaded)writeFileSync(loaded,checkpoint(w))
    }
    if(!first&&trailConflict(creek)){
      first=time(w)
      if(earliest)break
    }
  }
  console.log('First conflict',first??time(w))
  return checkpoint(w)
}

function play(raw,choice){
  const w=restore(raw)
  const creek=site(w,'creek'),desert=site(w,'desert'),pantry=site(w,'house'),s=creek.sim
  const cue=trailConflict(creek).match(/watchScout:creek:(\d+)/)
  assert.ok(cue)
  assert.ok(visit(w,'creek'))
  command(s,{type:'follow',id:Number(cue[1])})
  const a=s.ants.find(b=>b.id===s.player)
  console.log(choice,'following',a.number,Math.round(100*a.health)+'%')
  if(choice==='discovery')recruitOrder(s,'discovery')
  if(choice==='guard'){
    const helper=s.ants.find(b=>!b.rival&&b.number===7)
    command(s,{type:'role',role:'guard',id:helper.id})
    assert.equal(helper.role,'guard')
  }
  if(choice.startsWith('urgent'))
    assert.match(pantryOrder(w,'pantries:respond:creek:house'),/Sharing spare/)
  const recall=choice==='rest'||choice==='urgent-rest'
  if(recall){
    command(s,{type:'retreat'})
    assert.equal(a.task,'flee')
  }

  let recovered,firstPeach,firstStore,empty=0,failed=0,shipments=0,firstArrival
  const initial={...s.stats},donor=pantry.sim.sugar
  for(;clock(w)<3700&&!s.over;){
    if(w.tick%30===0&&!s.sugar)empty++
    const tail=s.events.at(-1),last=w.log.at(-1)
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(recall&&!recovered&&s.ants.includes(a)&&a.task==='idle'&&a.health===1){
      recovered=time(w)
      command(s,{type:'auto'})
    }
    // Observe the outcome only. The orders above never consult this fruit.
    if(!firstPeach&&a.load==='sugar'&&a.source===12)firstPeach=time(w)
    if(tail!==s.events.at(-1))for(const e of s.events.slice(s.events.lastIndexOf(tail)+1)){
      if(e.text==='This patch is empty')failed++
      if(e.kind==='delivery'&&e.text.includes('sugar'))firstStore??=time(w)
      if(e.text.includes('sugar dropped')||e.text.includes('Worker lost'))console.log(choice,time(w),e.text)
    }
    if(last!==w.log.at(-1))for(const e of w.log.slice(w.log.lastIndexOf(last)+1)){
      if(e.id==='creek'&&e.text.includes('received')&&e.text.includes('sugar')){
        firstArrival??=time(w)
        shipments++
      }
    }
  }
  return {choice,until:time(w),recovered,firstPeach,firstStore,firstArrival,shipments,empty,failed,
    loads:s.stats.delivered-initial.delivered,fed:s.stats.fed-initial.fed,deaths:s.stats.lost-initial.lost,
    endSugar:s.sugar,workers:workers(s),alive:s.ants.includes(a),donor,donorEnd:pantry.sim.sugar,
    mojaveSugar:desert.sim.sugar,mojaveLost:desert.sim.stats.lost}
}

const raw=warning(from?readFileSync(from,'utf8'):earn(3024))
const cue=trailConflict(site(restore(raw),'creek'))
assert.ok(cue)
console.log('Willow Creek at',time(restore(raw)),cue)
if(save)writeFileSync(save,raw)
for(const choice of branches){
  assert.ok(['follow','rest','guard','discovery','urgent','urgent-rest'].includes(choice))
  console.log(JSON.stringify(play(raw,choice)))
}
