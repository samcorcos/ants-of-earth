// A recording is local to this browser origin. Keep it out of the colony
// save, its backups and the multiplayer client. Commit chunks as they arrive
// so a crash need not cost the entire playthrough.
const memory=new Map()
let connection
export function library(){
  if(!connection)connection=new Promise(resolve=>{
    const request=indexedDB.open('ants-of-earth.voice',1)
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('takes',{keyPath:'id'})
      request.result.createObjectStore('media')
    }
    request.onsuccess=()=>{
      const db=request.result
      db.onversionchange=()=>{db.close();connection=null}
      resolve(db)
    }
    request.onerror=request.onblocked=()=>resolve(null)
  }).catch(()=>null)
  return connection
}

async function transact(mode,run){
  const db=await library()
  if(!db)throw Error('Browser storage unavailable')
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['takes','media'],mode)
    tx.onabort=()=>reject(tx.error||Error('Could not save recording'))
    const result=run(tx.objectStore('takes'),tx.objectStore('media'))
    tx.oncomplete=()=>resolve(result?.result)
  })
}
const keys=id=>IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER])
export async function recordings(){
  const all=new Map()
  for(const take of await transact('readonly',table=>table.getAll()).catch(()=>[]))all.set(take.id,take)
  for(const {take} of memory.values())all.set(take.id,take)
  return [...all.values()].filter(t=>t.bytes).sort((a,b)=>b.started-a.started)
}
export async function videoFile(take){
  const pending=memory.get(take.id)
  const stored=take.count>(pending?.chunks.length||0)
    ?await transact('readonly',(_,media)=>media.getAll(keys(take.id))):[]
  const chunks=stored.concat(pending?.chunks||[])
  const file=new Blob(chunks,{type:take.mime})
  if(!file.size||file.size!==take.bytes)throw Error('Could not read the entire clip')
  return file
}
export async function forget(take){
  const pending=memory.get(take.id)
  if(!pending||pending.chunks.length<take.count)
    await transact('readwrite',(table,media)=>{
      media.delete(keys(take.id))
      table.delete(take.id)
    })
  memory.delete(take.id)
}
export function newRecording(mime,scene){
  const take={started:Date.now(),id:crypto.randomUUID(),scene,mime,count:0,bytes:0,ms:0,complete:false}
  const start=performance.now()
  let write=Promise.resolve()
  function update(chunk){
    take.ms=Math.round(performance.now()-start)
    if(chunk){
      take.count++
      take.bytes+=chunk.size
    }else take.complete=true
    const snapshot={...take}
    write=write.then(async()=>{
      if(!memory.has(take.id)){
        try{
          await transact('readwrite',(table,media)=>{
            if(chunk)media.put(chunk,[take.id,snapshot.count-1])
            table.put(snapshot)
          })
          return
        }catch{
          memory.set(take.id,{take,chunks:[]})
        }
      }
      // Keep the unsaved tail available for immediate download. A failed
      // quota check must never erase the prefix already on disk.
      if(chunk)memory.get(take.id).chunks.push(chunk)
    })
    return write.then(()=>!memory.has(take.id))
  }
  return {take,update}
}
