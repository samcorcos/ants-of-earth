// Two private synthetic HTTP clients. The setup clock jumps between
// decisions. From each scheduled click until the listener samples time,
// elapsed milliseconds include an actual outbound wait and loopback cost.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {createFrontier} from '../server/index.js'

async function play(departure,plan,lag){
  const dir=mkdtempSync(join(tmpdir(),'ants-turn-'))
  const path=join(dir,'region.db')
  let tick=0,start,due,server,base,service
  function now(){
    if(start!==undefined){
      service=due+performance.now()-start
      tick=Math.floor(service/1000)
    }
    return 10000+tick
  }
  async function open(){
    server=createFrontier({path,seed:42,now}).server
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    base='http://127.0.0.1:'+server.address().port
  }
  async function stop(){
    const end=once(server,'close')
    server.close()
    await end
  }
  async function call(p,cmd,expect=200){
    const route=cmd?'order':p.cookie?'state':'join'
    const res=await fetch(base+'/api/'+route,{
      method:route==='state'?'GET':'POST',
      headers:{'X-Ants-Region':'2','Content-Type':'application/json',Cookie:p.cookie??''},
      body:route==='state'?undefined:JSON.stringify(cmd?{...cmd,key:cmd.key??p.key}:{})
    })
    const body=await res.json()
    assert.equal(res.status,expect,JSON.stringify(body).slice(0,160))
    if(res.ok){
      if(!p.cookie)p.cookie=res.headers.get('set-cookie').split(';')[0]
      p.key=body.me.orderKey
    }
    return body
  }
  const here=t=>{assert.ok(t>=tick,'Server reached '+tick+' before scheduled second '+t);tick=t}
  const worker=(s,index=3)=>s.grounds.find(f=>f.id===27).workers[index]
  const go=(to,x,y)=>({type:'forage',action:'move',ground:27,to,x,y})
  const a={to:28},b={to:32}
  try{
    await open()
    for(const p of [a,b]){
      await call(p)
      await call(p,{type:'lesson',species:'trail',actions:['forage','defend','defend','nurse','nurse','nurse']})
      await call(p,{type:'found',to:p.to})
    }
    const turn=worker(await call(b,go(32,594,378))).leg
    assert.equal(turn.end,6)
    here(departure)
    await call(a,go(28,594,32))
    const direct=plan==='direct',expired=plan==='expired'
    due=direct?6950:expired?5950:4950
    here(Math.floor(due/1000))
    const cmd=direct?go(32,435,190):{
      type:'forage',action:'after',ground:27,to:32,...turn.to,turnEnd:turn.end,source:plan==='seed'?2:0
    }
    const key=b.key
    start=performance.now()
    await sleep(lag)
    const reply=await call(b,cmd,expired?409:200)
    await sleep(lag)
    const elapsed=Math.round(performance.now()-start)
    start=undefined
    if(expired){
      assert.match(reply.error,/turn has passed/)
      const s=await call(b)
      assert.equal(b.key,key)
      assert.equal(worker(s).leg,null)
      assert.deepEqual(worker(s).queue,[])
      return {departure,plan,lag,due,service:Math.round(service),tick,elapsed,refused:true}
    }
    if(!direct){
      assert.deepEqual(worker(reply).leg,turn)
      assert.equal(worker(reply).queue.length,1)
      assert.equal(worker(await call(a)).queue,undefined)
      await stop()
      await open()
      // The old receipt remains a read. A second spend or second leg
      // would change the queue even though the listener has restarted.
      const retried=await call(b,{...cmd,key})
      assert.deepEqual(worker(retried),worker(reply))
      await call(a)
    }
    here(departure+5)
    await call(a,go(28,435,190))
    here(36)
    const stocks=[worker(await call(b)).earned,worker(await call(a),1).earned]
    const expected=plan==='seed'?[1,3]:departure===2||direct&&reply.tick===7?[0,3]:[3,0]
    assert.deepEqual(stocks,expected)
    return {departure,plan,lag,due,service:Math.round(service),tick:reply.tick,elapsed,stocks}
  }finally{
    if(server?.listening)await stop()
    rmSync(dir,{recursive:true,force:true})
  }
}

let missed=0
for(const args of [[3,'direct',0],[3,'direct',80],[3,'fruit',80],[2,'fruit',80],[2,'seed',80],[3,'expired',80]]){
  const result=await play(...args)
  console.log(JSON.stringify(result))
  if(result.tick!==Math.floor((result.due+result.lag)/1000))missed++
}
assert.equal(missed,0,'Host missed a service window. Inspect actual ticks before comparing arms.')
