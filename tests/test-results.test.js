import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {location} from '../scripts/test-results.js'

test('CI can identify the failing case without including payloads or generated titles',()=>{
  const data={file:resolve('tests/server-batch.test.js'),line:7,name:'test %0A with details',details:{message:'secret'}}
  assert.equal(location({type:'test:fail',data}),
    '::error file=tests/server-batch.test.js,line=7::Node case failed at tests/server-batch.test.js:7\n')
  for(const type of ['test:pass','test:enqueue','test:diagnostic'])
    assert.equal(location({type,data}),undefined)
  for(const extra of [{todo:true},{file:'tests/abc,other.test.js'},{file:resolve('../elsewhere.test.js')},{file:null}])
    assert.equal(location({type:'test:fail',data:{...data,...extra}}),undefined)
})
