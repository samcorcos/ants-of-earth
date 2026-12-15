// Earn either practice with real workers, one colony bud and a later migration.
// Start from the existing guard campaign and use the same initial orders so
// the uncommitted branch can be compared directly.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {mature} from './mature.js'
import {campaign,site,order,advance,visit,launch} from '../src/campaign.js'
import {command,step} from '../src/sim.js'
import {ecologyOrder} from '../src/ecology.js'
import {lineageOrder} from '../src/lineage.js'
import {choosePath} from '../src/paths.js'
import {describePath} from '../src/wood-path.js'
import {recordHistory} from '../src/history.js'

export function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}

// --fixtures DIR leaves the choice unmade until the last decision. These
// are also old-save cases, with no practice at a previously settled site.
const fixtures=process.argv.includes('--fixtures')?process.argv[process.argv.indexOf('--fixtures')+1]:null
function commit(w,id){
  if(fixtures){
    const nodes=w.nodes.map(n=>n.id===w.active?{...n,sim:undefined}:n)
    const save={s:site(w).sim,realm:{...w,nodes},muted:true,scents:true}
    writeFileSync(join(fixtures,id+'.json'),JSON.stringify(save))
  }
  choosePath(w,id)
  assert.equal(w.path.id,id)
}

export function train(start,id){
  assert.ok(['stem','traveling'].includes(id))
  const w=campaign(structuredClone(start),'guard')
  if(!fixtures)commit(w,id)
  const begun=w.time
  assert.match(launch(w,'garden',3),/Colony bud/)
  run(w,52)
  visit(w,'garden')
  const s=site(w).sim
  order(w,'plan','garden')
  ecologyOrder(s,'policy')
  run(w,1)
  command(s,{type:'move',x:1460,y:1060})
  run(w,6)
  command(s,{type:'food',id:0})
  run(w,16)
  command(s,{type:'dig'})
  run(w,34)
  command(s,{type:'auto'})
  run(w,11)
  visit(w,'home')
  assert.match(order(w,'move3','garden'),/Migration/)
  visit(w,'garden')
  for(let tick=120;tick<220;tick++){
    if(tick===127||tick===157){
      visit(w,'home')
      assert.match(order(w,'supply','garden'),/Six sugar/)
      visit(w,'garden')
    }
    if(tick===165){
      if(fixtures&&id==='traveling')commit(w,id)
      assert.ok(!w.path?.completed)
      const g=s.ants.find(a=>!a.rival&&a.id!==s.player&&!a.errand)
      assert.equal(g.origin,'Oak Hollow')
      command(s,{type:'role',id:g.id,role:'guard'})
    }
    run(w,1)
  }
  if(id==='stem'){
    if(fixtures)commit(w,id)
    assert.ok(!w.path.completed)
    command(s,{type:'assign',id:0})
    const unattended=structuredClone(w)
    run(unattended,90)
    assert.ok(!unattended.path.completed)
    assert.equal(site(unattended).sim.ecology.rose.lost,3)
    lineageOrder(s,'wood-0')
    lineageOrder(s,'wood-relief')
    run(w,90)
    assert.equal(s.ecology.rose.lost,0)
  }
  assert.ok(w.path.completed)
  assert.ok(s.pathEarned)
  assert.ok(site(w,'home').sim.pathEarned)
  console.log(id,Math.round(w.path.completed-begun),'seconds',describePath(w,w.path))
  return w
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const start=mature(42).s
  for(const id of ['stem','traveling'])train(start,id)
}
