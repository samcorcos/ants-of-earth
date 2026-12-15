// node tests/wood-path-run.js --fixtures /tmp
// node tests/wood-path-compare.js /tmp/traveling.json
// Same uncommitted branch, same crew, same crises, two different needs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {step,command} from '../src/sim.js'
import {advance,site,order,visit} from '../src/campaign.js'
import {choosePath} from '../src/paths.js'
import {lineageOrder} from '../src/lineage.js'
import {recordHistory} from '../src/history.js'
import {ecologyOrder} from '../src/ecology.js'

const save=readFileSync(process.argv[2])
const results=[]
function second(w,s){
  for(let i=0;i<30;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

for(const id of ['traveling','stem']){
  const {s,realm:w}=JSON.parse(save)
  site(w).sim=s
  assert.ok(!w.path)
  choosePath(w,id)
  const guard=s.ants.find(a=>!a.rival&&a.number===3)
  command(s,{type:'role',id:guard.id,role:'guard'})
  for(let t=0;t<115;t++){
    if(t===55){
      command(s,{type:'assign',id:0})
      lineageOrder(s,'wood-0')
      lineageOrder(s,'wood-relief')
    }
    second(w,s)
  }
  assert.ok(w.path.completed)
  assert.equal(s.ecology.rose.aphids,6)
  console.log(id,Math.round(w.path.completed-w.path.started)+'s',w.path.story)
  for(const goal of ['Stem alone','Escort carriers']){
    const world=structuredClone(w),a=site(world).sim,staff=a.ecology.staff
    const escorts=a.lineage.economy.escorts,r=a.ecology.rose,lost=r.lost
    const repelled=r.repelled,delivered=a.stats.delivered
    if(goal==='Stem alone'){
      // Return the tender to the nursery. Only the posted Guard remains.
      ecologyOrder(a,'policy')
      lineageOrder(a,'wood-3')
      if(a.wood.relief)lineageOrder(a,'wood-relief')
      command(a,{type:'role',id:staff,role:'nurse'})
    }else{
      lineageOrder(a,'wood-roam')
      lineageOrder(a,'shelter')
    }
    for(let t=0;t<215;t++){
      if(t===54){
        visit(world,'home')
        assert.match(order(world,'supply','garden'),/Six sugar/)
        visit(world,'garden')
      }
      if(a.foods[0].amount&&a.focus<0)command(a,{type:'assign',id:0})
      second(world,a)
    }
    results.push({id,goal,lost:r.lost-lost,repelled:r.repelled-repelled,sugar:a.sugar,
      delivered:a.stats.delivered-delivered,escorts:a.lineage.economy.escorts-escorts})
  }
}
console.table(results)
const [away,escort,post,ordinary]=results
assert.ok(post.lost<away.lost&&post.repelled>away.repelled)
assert.equal(post.delivered,away.delivered)
assert.ok(escort.escorts>ordinary.escorts)
assert.equal(escort.delivered,ordinary.delivered)
