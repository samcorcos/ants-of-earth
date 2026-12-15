import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,worker,command} from '../src/sim.js'
import {prepareHabitat,tickHabitat,ecologyOrder} from '../src/ecology.js'
import {chamberStatus,roseDuty} from '../src/staffing.js'
import {describePath} from '../src/wood-path.js'
import {ecologyHTML} from '../src/expedition.js'

function setup(){
  const s=createGame(42)
  s.lineage={species:'guard'}
  prepareHabitat(s,'garden')
  ecologyOrder(s,'policy')
  const w={nodes:[{id:'garden',owner:'us',sim:s}]}
  return {s,advice:()=>describePath(w,{id:'stem'})}
}

test('ordered protection waits for a sister and an eligible trip, then reports the tender',()=>{
  const {s,advice}=setup()
  assert.match(advice(),/needs 2 workers/)
  assert.match(ecologyHTML(s),/Cancel tender order/)
  const sister=worker(s)
  command(s,{type:'role',id:sister.id,role:'nurse'})
  assert.match(advice(),/Set a free General or Carrier/)
  command(s,{type:'role',id:sister.id,role:'carrier'})
  Object.assign(sister,{task:'home',load:'sugar'})
  assert.match(advice(),/Waiting for a General or Carrier/)
  Object.assign(sister,{task:'scout',load:null})
  assert.match(advice(),/free worker/)
  for(let tick=0;tick<30;tick++)tickHabitat(s)
  assert.equal(s.ecology.staff,sister.id)
  assert.match(roseDuty(s).text,/heading to the stem/)
  assert.match(ecologyHTML(s),/Release tender/)
  command(s,{type:'role',id:sister.id,role:'nurse'})
  assert.match(advice(),/Set a free General or Carrier/)
  assert.match(ecologyHTML(s),/Cancel tender order/)
})

test('a tender already committed to the rose is unavailable for the chamber',()=>{
  const {s}=setup()
  const sister=worker(s)
  Object.assign(sister,{role:'general',auto:true,task:'scout'})
  for(let tick=0;tick<30;tick++)tickHabitat(s)
  assert.equal(s.ecology.staff,sister.id)
  s.sugar=5
  assert.match(chamberStatus(s),/free a General/)
  command(s,{type:'auto'})
  assert.match(chamberStatus(s),/next available General/)
  s.sugar=4
  assert.match(chamberStatus(s),/store 5 sugar/)
})
