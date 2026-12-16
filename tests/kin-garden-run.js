import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,order,visit} from '../src/campaign.js'
import {kinWarning} from '../src/kin-flight.js'
import {expeditionHTML} from '../src/expedition.js'
import {bedClimate,mismatch} from '../src/culture.js'
import {restore,run,snapshot} from './cultivar-run.js'
const dir=process.argv[2]
if(!dir)throw Error('Pass the output directory from cultivar-weather-run.js')
for(const season of ['calm','drought']){
  const w=restore(readFileSync(join(dir,season+'-wet-flight.json')))
  const a=site(w,'house'),t=site(w,'creek')
  assert.ok(visit(w,'home'))
  assert.match(order(w,'split','house'),/own lineage/)
  // The first intention lapses while the new chamber consumes stores.
  // Follow the next public notice through the actual independent flight.
  run(w,6)
  const prior=a.intent?.at
  for(let sec=0;sec<80&&(!a.intent||a.intent.at===prior);sec++)run(w,1)
  assert.ok(prior&&a.intent.at>prior)
  const warning=kinWarning(w,t)
  assert.equal(warning.seconds,45)
  const atlas=expeditionHTML(w,'house','')
  console.log('plan',season,Math.round(w.time),warning.detail,atlas.match(/Wet fungus[^<]{0,85}/)?.[0])
  snapshot(w,season+'-kin-flight',dir)
  run(w,96)
  console.log('arrival',season,Math.round(w.time),t.owner,t.sim&&bedClimate(t.sim),t.sim&&mismatch(t.sim),w.log.slice(-4))
  assert.equal(t.owner,'kin')
  assert.equal(t.sim.lineage.economy.culture,'wet')
  assert.equal(mismatch(t.sim),season==='drought')
  const advice=season==='drought'?/Wet fungus · two Nurses to grow food in a dry chamber/:/Wet fungus · one Nurse to grow food in a wet chamber/
  assert.match(warning.detail,advice)
  assert.match(atlas,advice)
}
