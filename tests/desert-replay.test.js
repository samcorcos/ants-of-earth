import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {command,createGame,step,worker} from '../src/sim.js'
import {prepareHabitat,tickHabitat,ecologyView} from '../src/ecology.js'
import {createLineage} from '../src/lineage.js'
import {stake,watchOrder} from '../src/mesquite.js'

// Full-state SHA-256s captured with direct wiring, before moving to the registry.
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex')

test('Mojave noon and a saved mesquite harvest preserve receipt and watch timing',()=>{
  for(const outpost of [false,true]){
    let s=createGame(43)
    s.sugar=25
    s.protein=8
    s.lineage=createLineage('guard')
    prepareHabitat(s,'desert')
    assert.match(ecologyView(s).detail,/Open sand/)
    for(let i=0;i<2;i++)command(s,{type:'role',id:worker(s).id,role:'guard'})
    if(outpost){
      stake({nodes:[{id:'desert',owner:'us',sim:s,defense:1}]})
      watchOrder(s,'2')
      watchOrder(s,'harvest')
    }
    command(s,{type:'auto'})
    let saved=false
    for(let i=0;i<120*30;i++){
      step(s)
      tickHabitat(s)
      if(!saved&&s.ants.some(a=>!a.rival&&a.load)){
        saved=true
        s=JSON.parse(JSON.stringify(s))
      }
    }
    if(outpost){
      assert.ok(saved)
      assert.equal(s.mesquite.loads,3)
      assert.equal(s.mesquite.held,114)
    }
    assert.equal(hash(s),outpost?
      '3c6bfd73bafc38f6ddeb66e7b4f0e06f628c2e1af9a4977148b7c713b0465b06':
      '228c7732bfba30f673d7050f5d0248bf3e21c25682abdb96ba0f63d5cec8779c')
  }
})
