import test from 'node:test'
import assert from 'node:assert/strict'
import {foodInView,foodMenu} from '../src/yard-food.js'

test('a keyboard player has the same anonymous targets as the pointer',()=>{
  const origin={x:500,y:300},food={x:130,y:70,text:'Savory scent',cmd:{type:'food',id:1}}
  const labels=[food,{...food,hidden:true,text:'Covered'},{...food,cmd:{type:'move'}},
    {...food,x:890,y:300,text:'Peach · 9 · E',cmd:{type:'food',id:0}}]
  const choices=foodInView(labels,origin,l=>!l.hidden)
  assert.deepEqual(choices,[{id:1,name:'Savory scent · northwest'},{id:0,name:'Peach · 9 · east'}])
  const menu=foodMenu(choices,{haul:{source:0}})
  assert.match(menu,/Repeat Savory scent · northwest/)
  assert.match(menu,/Once Savory scent · northwest/)
  assert.match(menu,/End repeat Peach · 9 · east/)
  assert.doesNotMatch(menu,/Covered|Moth|Once Peach/)
  assert.match(foodMenu([],{}),/No food labels/)
  assert.doesNotMatch(foodMenu([{id:0,name:'<b>"test"'}],{}),/<b>"test"/)
})
