import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createGame,command,step} from '../src/sim.js'
import {campaign} from '../src/campaign.js'
import {habitatView} from '../src/mechanics/view.js'

test('two first meals match the original full state across a mid-trip reload',()=>{
  for(const id of [0,17]){
    let s=createGame(42)
    campaign(s)
    const f=s.foods[id]
    const view=habitatView(s)
    assert.equal(view.scent(s,f,s.ants[0]),id?'Far sweet scent':'Near sweet scent')
    command(s,{type:'move',x:f.x,y:f.y})
    let issued=false
    for(let i=0;i<1800;i++){
      if(!issued&&s.foods[id].seen){
        command(s,{type:'food',id})
        issued=true
      }
      step(s)
      if(i===401)s=JSON.parse(JSON.stringify(s))
    }
    assert.equal(s.stats.delivered,1)
    assert.equal(s.border.marks,id?1:0)
    assert.equal(createHash('sha256').update(JSON.stringify(s)).digest('hex'),id?
      '440ae3b3834e969e4f25b9709fa9a8bf1af29133c163cc38bfa966480d9a1cf7':
      '6e1f2038c785fb6d6f3fb8490c3f253927e66b1769eaa762dee054d903c07360')
    if(id){
      assert.equal(view.fieldOrder(s,'seePass').look,s.foods[id])
      assert.equal(view.fieldOrder(s,'pass').focus,id)
    }
  }
})
