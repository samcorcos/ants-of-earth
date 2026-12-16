import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load} from '../src/save.js'
import {command} from '../src/sim.js'
import {dist} from '../src/terrain.js'

test('a Red seen only by a sister cannot interrupt my Repeat when clicked from Survey',()=>{
  const {s}=load(gunzipSync(readFileSync(new URL('fixtures/saves/trace-v4.json.gz',import.meta.url))).toString())
  const a=s.ants.find(a=>a.id===s.player),b=s.ants.find(b=>b.rival&&b.visible&&!b.inside)
  assert.ok(!a.inside&&!a.load&&dist(a,b)>=380)
  assert.ok(s.ants.some(c=>!c.rival&&!c.inside&&dist(c,b)<380))
  command(s,{type:'repeat',id:a.source})
  assert.ok(a.haul)
  const before=structuredClone(a)
  command(s,{type:'shadow',id:b.id})
  assert.equal(s.message,'Move within sight of a rival')
  assert.deepEqual(a,before)
  assert.equal(s.lastHaul,undefined)
})
