import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {site} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'

test('a launch comparison gives all three queen choices, their costs and a way back while the map remains available',()=>{
  const {realm:w,s}=JSON.parse(gunzipSync(readFileSync(new URL('../src/turns/creek.json.gz',import.meta.url))))
  site(w).sim=s
  const panel=compare=>expeditionHTML(w,'creek','',null,false,{network:true,summer:true,compare})
  const atlas=panel(false),comparison=panel(true)
  assert.match(atlas,/id="earth"/)
  assert.match(atlas,/data-act="inspectSite:creek"[^>]+>Compare flights/)
  assert.doesNotMatch(comparison,/id="earth"/)
  assert.match(comparison,/data-act="site:creek"[^>]+>Show map/)
  assert.match(comparison,/10 sugar and 2 protein/)
  assert.match(comparison,/After departure · 0 sugar, 4 protein/)
  assert.match(comparison,/Low reserve/)
  for(const family of ['Sun runners','Canopy walkers','Valley foragers']){
    assert.ok(comparison.includes('aria-label="Follow queen · '+family+'"'))
    assert.ok(comparison.includes('aria-label="Delegate founding · '+family+'"'))
  }
  assert.equal(s.sugar,10)
  s.sugar--
  assert.match(panel(true),/id="earth"/)
  assert.doesNotMatch(panel(true),/guideFound:/)
})
