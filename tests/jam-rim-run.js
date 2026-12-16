// node tests/jam-rim-run.js
// node tests/review-creek.js --breakfast /tmp/first.json
// node tests/jam-rim-run.js --earned /tmp/first.json [--save /tmp/at-the-dish.json]
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {createGame,worker,command,step} from '../src/sim.js'
import {prepareHabitat,tickHabitat,ecologyOrder} from '../src/ecology.js'
import {recordHistory} from '../src/history.js'
import {advance,site,visit} from '../src/campaign.js'
import {dump,load} from '../src/save.js'

const {values}=parseArgs({options:{earned:{type:'string'},save:{type:'string'}}})
function second(s,w){
  for(let i=0;i<30;i++){
    step(s)
    if(w){recordHistory(s);advance(w,1/30)}
    else tickHabitat(s)
  }
}
function stage(count){
  // Same controlled opening as kitchen.test.js. Team size is a fixture.
  const s=createGame(42)
  prepareHabitat(s,'house')
  command(s,{type:'move',x:1460,y:1060})
  for(let t=0;t<6;t++)second(s)
  for(let i=1;i<count;i++)worker(s)
  assert.ok(ecologyOrder(s,'tiles'))
  command(s,{type:'assign',id:0})
  for(const a of s.ants)if(!a.rival)command(s,{type:'role',id:a.id,role:'carrier'})
  while(s.ecology.age<47)second(s)
  return {s}
}
function earned(){
  const {s,realm:w}=load(readFileSync(values.earned,'utf8'))
  site(w).sim=s
  assert.ok(visit(w,'house'))
  const local=site(w).sim
  if(values.save){
    delete site(w).sim
    writeFileSync(values.save,dump({s:local,realm:w,muted:true,scents:true}))
    site(w).sim=local
  }
  return {s:local,w}
}
const choices=['leave','hide','mask','shift','file','file+shift']
function run({s,w},choice){
  const e=s.ecology,k=e.kitchen
  const crew=s.ants.filter(a=>!a.rival).length
  let lid=0,saved=0,wipe=0,switched=0,spent=0
  const shifts=[]
  if(choice==='hide'&&!e.policy)assert.ok(ecologyOrder(s,'policy'))
  while(!s.over&&e.age%150<115){
    const t=e.age%150
    if(choice.startsWith('file')&&k.next&&!k.singleFile)assert.ok(ecologyOrder(s,'space'))
    if(choice.endsWith('shift')&&k.next&&k.at!==switched){
      switched=k.at
      const side=k.next==='north'?'south':'north'
      shifts.push(t+side[0])
      assert.ok(ecologyOrder(s,side))
    }
    if(choice==='mask'&&e.exposure>=56&&t<114&&ecologyOrder(s,'hide'))spent+=2
    second(s,w)
    if(k.coveredJam&&!lid){lid=e.age%150;saved=k.coveredJam}
    if(e.swept&&!wipe)wipe=e.age%150
  }
  assert.ok(!s.over)
  return {crew,choice,shifts:shifts.join(' '),lid,saved,wipe,loads:e.harvest,toast:k.banked,
    spent,sugar:s.sugar,protein:s.protein,exposure:e.exposure,success:e.success}
}
function compare(start){
  const rows=choices.map(choice=>run(structuredClone(start),choice))
  console.table(rows)
  return rows
}
if(values.earned){
  const start=earned()
  console.log('Pantry Lane',start.s.ecology.age,'s · campaign',Math.floor(start.w.tick/30),'s')
  compare(start)
}else{
  const [two,four,eight]=[2,4,8].map(n=>compare(stage(n)))
  const [,hide,mask,shift,file,both]=four
  assert.equal(mask.lid,65)
  assert.equal(mask.saved,20)
  assert.ok(shift.lid&&file.wipe)
  assert.ok(hide.success&&both.success&&both.sugar>hide.sugar)
  assert.ok(mask.sugar>both.sugar&&!mask.success)
  assert.ok(two[3].success&&two[3].sugar>two[5].sugar)
  assert.ok(eight[5].success&&eight[5].sugar>eight[0].sugar)
}
