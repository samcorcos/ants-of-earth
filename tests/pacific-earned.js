// node tests/campaign-run.js guard --save /tmp/guard.json
// node tests/pacific-earned.js /tmp/guard.json ...
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {site,advance} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {launchPacific,watchPort} from '../src/pacific.js'
assert.ok(process.argv.length>2,'Pass at least one earned victory save')
for(const file of process.argv.slice(2)){
  const saved=readFileSync(file,'utf8')
  for(const [id,choice] of [['hilo','road'],['hilo','auto'],['honolulu','beach']]){
    const {s,realm:w}=JSON.parse(saved)
    site(w).sim=s
    const seed=site(w,'coast').sim.seed
    assert.equal(launchPacific(w,id,10,choice),'')
    for(let i=0;i<365*30;i++){
      const sim=site(w).sim
      assert.ok(!sim.over)
      step(sim)
      recordHistory(sim)
      advance(w,1/30)
    }
    const p=w.pacific
    console.log(w.species,w.finale.id,id,choice,p.history.map(h=>h.seconds.toFixed(1)),p.residents,watchPort(w))
    assert.equal(p.history[0].early,choice!=='auto')
    assert.equal(p.history[1].early,true)
    assert.equal(p.sim.lineage.species,w.species)
    assert.ok(w.won&&w.nodes.length===7)
    assert.equal(site(w,'coast').sim.seed,seed)
  }
}
