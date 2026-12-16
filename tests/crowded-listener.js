// Called only by load-crowded.js. A separate event loop with the same
// process-wide monotonic time origin. No timing headers on the responses.
import {parentPort,workerData} from 'node:worker_threads'
import {once} from 'node:events'
import {createFrontier} from '../server/index.js'

const {path,tick,epoch}=workerData
let {start,sequence}=workerData
let observed,batches=0,cpu
const times=[]
const elapsed=()=>start==null?0:performance.now()-start
const app=createFrontier({path,seed:42,now(){
  observed=tick+Math.floor(elapsed()/1000)
  if(cpu)batches++
  return epoch+observed
}})
app.server.prependListener('request',(req,res)=>{
  const info={id:Number(req.headers['x-local-trial']),arrived:elapsed()}
  const end=res.end
  res.end=function(...args){
    times.push({...info,seq:sequence++,observed,answered:elapsed()})
    return end.apply(this,args)
  }
})
app.server.listen(0,'127.0.0.1')
await once(app.server,'listening')
parentPort.on('message',async command=>{
  if(command==='start'){
    start=performance.now()
    cpu=process.threadCpuUsage()
    parentPort.postMessage(start)
  }else if(command==='measure'){
    const {user,system}=process.threadCpuUsage(cpu)
    cpu=null
    parentPort.postMessage({sequence,batches,times:times.splice(0),serverMs:(user+system)/1000})
  }else if(command==='backup'){
    app.backup()
    parentPort.postMessage(true)
  }else if(command==='close'){
    const done=once(app.server,'close')
    app.server.close()
    await done
    parentPort.postMessage({sequence,times})
    parentPort.close()
  }
})
parentPort.postMessage(app.server.address().port)
