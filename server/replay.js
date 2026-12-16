// Disposable, pre-order checkpoints. Only the regional simulation enters
// this file. Cookies, sessions, receipts and queued commands stay out.
import {createHash,randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,renameSync,unlinkSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {advance} from './region.js'

const digest=text=>createHash('sha256').update(text).digest('hex')
const interval=10800
function fingerprint(){
  const dir=fileURLToPath(new URL('.',import.meta.url))
  const hash=createHash('sha256').update(process.versions.v8)
  for(const name of readdirSync(dir).sort()){
    if(name.endsWith('.js'))hash.update(name).update(readFileSync(join(dir,name)))
  }
  return hash.digest('hex')
}
// Bind checkpoints to the code on disk at server startup. An unreadable
// source tree may disable the cache but must not prevent authoritative play.
let rules
try{rules=fingerprint()}catch{console.error('Replay checkpoints unavailable.')}

function read(file,base){
  if(!file||!existsSync(file))return
  try{
    const row=JSON.parse(readFileSync(file,'utf8'))
    if(row.base===base && Number.isSafeInteger(row.done) && row.done>0 &&
       row.digest===digest(base+':'+row.done+':'+row.data))return row
  }catch{/* A missing or interrupted checkpoint must never block SQLite recovery. */}
}
function write(file,base,done,world){
  const tmp=file+'.'+randomBytes(6).toString('hex')+'.tmp'
  try{
    const data=JSON.stringify(world)
    const row={base,done,data,digest:digest(base+':'+done+':'+data)}
    writeFileSync(tmp,JSON.stringify(row),{flag:'wx',mode:0o600,flush:true})
    renameSync(tmp,file)
  }catch(error){
    try{unlinkSync(tmp)}catch{}
    console.error('Unable to checkpoint the pending replay.',error.code)
  }
}
export function clearCheckpoint(file,base){
  if(!file||!base)return
  try{
    if(read(file,base))unlinkSync(file)
  }catch{/* A leftover checkpoint cannot match the next committed world. */}
}

export function prepareReplay(path,source,world,stamp,elapsed,done){
  const file=!rules||path===':memory:'?null:path+'.recovering'
  const base=file&&digest(rules+':'+stamp+':'+source)
  const row=read(file,base)
  if(row&&row.done>done&&row.done<=elapsed){
    try{
      const saved=JSON.parse(row.data)
      if(saved.version===world.version&&saved.tick===world.tick-done+row.done){
        world=saved
        done=row.done
      }
    }catch{/* Ignore corrupt cache data. */}
  }
  return {file,base,world,stamp,elapsed,done}
}

// Advance an isolated world by exact event boundaries. The next turn can
// accept a progress read, a late arrival or an operator's stop signal.
export function replayStep(draft){
  const {world,file,base,elapsed,done}=draft
  const duration=Math.min(120,elapsed-done)
  advance(world,duration)
  draft.done+=duration
  if(draft.done===elapsed)return {stamp:draft.stamp,elapsed,data:JSON.stringify(world),file,base}
  if(file&&Math.floor(draft.done/interval)>Math.floor(done/interval))write(file,base,draft.done,world)
}
