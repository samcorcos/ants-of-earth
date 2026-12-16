import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recordFieldNotes,notesHTML} from '../src/fieldnotes.js'
import {createGame} from '../src/sim.js'
import {campaign,site} from '../src/campaign.js'

test('the first actual encounter survives death without linking to replacement inhabitants',()=>{
  const s=createGame(42),w=campaign(s),n=site(w,'garden')
  n.owner='us'
  n.sim=createGame(73)
  n.sim.ecology={rose:{aphids:4}}
  recordFieldNotes(w,n)
  assert.equal(w.observations,undefined)
  n.sim.ecology.rose.beetle={distance:185}
  recordFieldNotes(w,n)
  n.sim.ecology.rose.aphids=1
  recordFieldNotes(w,n)
  const save=structuredClone(w)
  assert.match(notesHTML(s,save),/4 aphids/)
  assert.match(notesHTML(s,save),/site:garden/)
  site(save,'garden').sim=createGame(5)
  assert.doesNotMatch(notesHTML(s,save),/site:garden/)
  assert.match(notesHTML(s,save),/4 aphids/)
})
test('reading the field book reveals no unobserved web or distant colony record',()=>{
  const s=createGame(42),w=campaign(s),n=site(w)
  assert.doesNotMatch(notesHTML(s,w),/mutualism|tangle of silk/)
  s.web={...s.home,visits:7}
  n.owner='kin'
  recordFieldNotes(w,n)
  assert.equal(w.observations,undefined)
  n.owner='us'
  s.web.x+=400
  recordFieldNotes(w,n)
  assert.equal(w.observations,undefined)
  s.web.x-=400
  recordFieldNotes(w,n)
  assert.match(notesHTML(s,w),/4 or more loaded passages/)
  assert.doesNotMatch(notesHTML(s,w),/7 loaded passages/)
})
