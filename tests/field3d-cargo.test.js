import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,step,command} from '../src/sim.js'
import {campaign,advance} from '../src/campaign.js'
import {prepareHabitat} from '../src/ecology.js'
import {fieldSugar} from '../src/field3d.js'

test('3D sugar follows the visible harvest and predicts a clipping only on leafcutter returns',()=>{
  for(const [name,id,site] of [['Peach',0],['Plum',3],['Jam',0,'house'],['Honeydew',3,'garden']]){
    for(const species of ['trail','fungus']){
      const s=createGame(42),w=campaign(s,species)
      if(site)prepareHabitat(s,site)
      const a=s.ants[0],f=s.foods[id]
      const tick=()=>{step(s);advance(w,1/30)}
      command(s,{type:'move',x:f.x,y:f.y})
      while(!f.seen&&s.tick<900)tick()
      assert.ok(f.seen)
      command(s,{type:'food',id})
      while(!a.load&&s.tick<1400)tick()
      const cargo=fieldSugar(s,a)
      assert.deepEqual(cargo,{fruit:name,clipping:species==='fungus'})
      assert.equal(fieldSugar(s,{...a,load:'protein'}),null)
      assert.equal(fieldSugar(s,{...a,rival:true}).clipping,false)
      assert.equal(fieldSugar(s,{...a,tripRecord:null}).clipping,false)
      const fog={...s,foods:s.foods.map(p=>({...p,seen:false}))}
      assert.equal(fieldSugar(fog,a).fruit,null)
      while(!s.stats.delivered&&s.tick<2500)tick()
      assert.equal(s.stats.delivered,1)
      assert.equal(fieldSugar(s,a),null)
      assert.equal(s.lineage.economy.garden,Number(cargo.clipping))
    }
  }
})
