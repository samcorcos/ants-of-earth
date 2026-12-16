// node tests/compare-sweep.js /trusted/previous/server [pairs]
// Run one fresh Node process at a time to isolate module and memory costs.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const [previous,repeats='3']=process.argv.slice(2)
const pairs=Number(repeats)
assert.ok(previous&&Number.isInteger(pairs)&&pairs>0&&pairs<=10)
const driver=fileURLToPath(new URL('./load-sweep.js',import.meta.url))
const current=fileURLToPath(new URL('../server/',import.meta.url))
for(const mode of ['live','late'])for(const count of [1,4,16]){
  let control
  for(let pair=1;pair<=pairs;pair++){
    const arms=pair%2?[previous,current]:[current,previous]
    for(const source of arms){
      const row=JSON.parse(execFileSync(process.execPath,[driver,source,String(count),mode]))
      const {before,after,end,views,accepted,trips,noSweep}=row
      const state={before,after,end,views,accepted,trips,noSweep}
      control??=state
      assert.deepEqual(state,control)
      if(source===current)assert.equal(row.hits,1)
      console.log(JSON.stringify({pair,...row}))
    }
  }
}
