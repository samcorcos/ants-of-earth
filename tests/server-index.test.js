import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {createFrontier} from '../server/index.js'
import {snapshot} from '../server/region.js'

test('switching viewers shares no sight, including same-second access changes, expiry and restored ownership',async t=>{
  const root=mkdtempSync(join(tmpdir(),'ants-index-')),path=join(root,'region.db')
  let now=1000
  const {server}=createFrontier({path,seed:42,now:()=>now})
  const db=new DatabaseSync(path)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async()=>{
    server.close()
    await once(server,'close')
    db.close()
    rmSync(root,{recursive:true})
  })
  const read=()=>JSON.parse(db.prepare('SELECT data FROM region').get().data)
  async function request(c,cmd,area='home'){
    const method=cmd?'POST':'GET'
    const endpoint=!cmd?'state':cmd.type?'order':'join'
    const headers={'Content-Type':'application/json',Cookie:c.cookie??''}
    if(area!=null)headers['X-Ants-Region']=String(area)
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+endpoint,{
      method,headers,body:cmd?JSON.stringify({...cmd,key:c.key}):undefined})
    const s=await response.json()
    assert.equal(response.status,200,s.error)
    c.id??=s.me.id
    c.cookie??=response.headers.get('set-cookie').split(';')[0]
    c.key=s.me.orderKey
    delete s.me.orderKey
    const w=read()
    const expected=snapshot(w,w.players[c.id-1],area??undefined)
    assert.deepEqual(s,JSON.parse(JSON.stringify(expected)))
    return s
  }
  const a={},b={},rival={}
  for(const [c,to] of [[a,2],[b,13],[rival,7]]){
    await request(c,{})
    for(const action of ['forage','defend','defend','nurse','nurse','nurse'])
      await request(c,{type:'yard',action})
    await request(c,{type:'found',to})
  }
  const guard=s=>s.nodes.find(n=>n.id===13).guard
  assert.equal(guard(await request(a,null,1)),undefined)
  await request(a,{type:'offer',to:b.id})
  await request(b,{type:'accept',to:a.id})
  assert.equal(guard(await request(a,null,1)),5)
  assert.equal(guard(await request(rival,null,1)),undefined)
  const original=read()
  await request(b,{type:'policy',policy:'harvest'})
  await request(a,null,null)
  now+=300
  assert.equal(guard(await request(a,null,1)),undefined)
  db.prepare('UPDATE region SET data=?,stamp=?').run(JSON.stringify(original),now)
  assert.equal(guard(await request(a,null,1)),5)
  assert.equal(guard(await request(rival,null,1)),undefined)
})
