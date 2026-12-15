// node tests/mature.js > /tmp/mature.json
// An earned post-heat save for expansion tests. Only issue normal orders.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mature } from '../src/mature.js'
export { mature }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const save = mature()
  const { s } = save
  assert.ok(!s.over && s.history.won, 'The colony must have survived the heat')
  assert.ok(s.ants.filter(a => !a.rival).length >= 8 && s.sugar >= 15, 'Insufficient founding reserves')
  console.log(JSON.stringify(save))
}
