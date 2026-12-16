import {prepareReplay,replayStep,clearCheckpoint} from './replay.js'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { readFileSync, mkdirSync, chmodSync, renameSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { VERSION, createRegion, migrate, attempt, register, advance, snapshot, indexRegion, RuleError } from './region.js'

const hash = token=>createHash('sha256').update(token).digest('hex')
const developmentBundle = new URL('../dist/Ants-of-Earth.html',import.meta.url)
const packagedBundle = new URL('../Ants-of-Earth.html',import.meta.url)
const DAY = 86400
const MAX_PLAYERS = 256
const RECEIPTS = 32

function storage(path) {
  if(path!==':memory:') mkdirSync(dirname(path),{recursive:true,mode:0o700})
  const db=new DatabaseSync(path,{timeout:250})
  if(path!==':memory:') chmodSync(path,0o600)
  const version=db.prepare('PRAGMA user_version').get().user_version
  if(version>2) {
    db.close()
    throw new Error('Unknown database version. Use a newer server.')
  }
  if(!version) db.exec(`
    BEGIN IMMEDIATE;
    CREATE TABLE region (id INTEGER PRIMARY KEY, data TEXT NOT NULL, stamp INTEGER NOT NULL);
    CREATE TABLE sessions (digest TEXT PRIMARY KEY, player INTEGER NOT NULL);
    CREATE TABLE receipts (player INTEGER, key TEXT, command TEXT NOT NULL, PRIMARY KEY(player,key));
    CREATE INDEX receipt_order ON receipts(player);
    PRAGMA user_version=2;
    COMMIT;
  `)
  return db
}

export function createFrontier({
  path=process.env.ANTS_DB || join(homedir(),'.ants-of-earth','region.db'),
  seed=Number(process.env.ANTS_SEED ?? randomBytes(4).readUInt32LE()),
  now=()=>Math.floor(Date.now()/1000)
}={}) {
  const db=storage(path)
  const read=db.prepare('SELECT data, stamp FROM region WHERE id=1')
  const write=db.prepare('INSERT OR REPLACE INTO region VALUES(1, ?, ?)')
  const lookup=db.prepare('SELECT player FROM sessions WHERE digest=?')
  const previous=db.prepare('SELECT command FROM receipts WHERE player=? AND key=?')
  const receipt=db.prepare('INSERT INTO receipts VALUES(?,?,?)')
  const record=db.prepare('INSERT INTO sessions VALUES(?,?)')
  const check=db.prepare('PRAGMA integrity_check').get()
  if(check.integrity_check!=='ok') throw new Error('Failed database integrity check. Restore a backup before restarting.')
  let lastBackup=now()
  function backup() {
    if(path===':memory:') return
    const tmp=path+'.'+randomBytes(6).toString('hex')+'.tmp'
    db.prepare('VACUUM INTO ?').run(tmp)
    chmodSync(tmp,0o600)
    renameSync(tmp,path+'.bak')
    lastBackup=now()
  }
  const upgrading=db.prepare('PRAGMA user_version').get().user_version===1
  if(upgrading) {
    // Keep a pre-upgrade backup. Trimming by player avoids sorting the entire
    // old command history in memory. The index implicitly orders by rowid.
    if(read.get()) backup()
    try {
      db.exec('BEGIN IMMEDIATE; CREATE INDEX receipt_order ON receipts(player)')
      const old=db.prepare('SELECT DISTINCT player FROM receipts').all()
      const prune=db.prepare(`DELETE FROM receipts WHERE player=? AND rowid < (
        SELECT rowid FROM receipts WHERE player=? ORDER BY rowid DESC LIMIT 1 OFFSET ${RECEIPTS-1})`)
      for(const {player} of old) prune.run(player,player)
      db.exec('PRAGMA user_version=2; COMMIT')
    } catch(error) {
      if(db.isTransaction) db.exec('ROLLBACK')
      db.close()
      throw error
    }
  }
  const latest=db.prepare('SELECT key FROM receipts WHERE player=? ORDER BY rowid DESC LIMIT 1')
  const trim=db.prepare(`DELETE FROM receipts WHERE rowid=(
    SELECT rowid FROM receipts WHERE player=? ORDER BY rowid DESC LIMIT 1 OFFSET ${RECEIPTS})`)
  // Only the session's next order can be accepted without a receipt. A fresh
  // secret on restart prevents restoring a backup from reviving spent keys.
  let secret=randomBytes(32)
  function issue(id,last) {
    return 'v2.'+createHmac('sha256',secret).update(id+':'+(last??'')).digest('base64url').slice(0,24)
  }
  if(!read.get()) write.run(JSON.stringify(createRegion(seed)),now())
  else {
    const row=read.get()
    const w=JSON.parse(row.data)
    if(!upgrading&&path!==':memory:'&&(!existsSync(path+'.bak')||w.version<VERSION)) backup()
    if(w.version!==VERSION) write.run(JSON.stringify(migrate(w,seed)),row.stamp)
  }

  // Cache only committed data. A failed order invalidates the cache and
  // SQLite's data_version detects changes from another database connection.
  const version=db.prepare('PRAGMA data_version')
  let cached, revision
  // A rejected order must not force the next client to replay hours of AI.
  // Keep at most one immutable, pre-order snapshot of a long catch-up.
  // Never put a player's tentative actions or receipts in this snapshot.
  let replay
  function execute(world,{route,token,cmd,scope}) {
    if(scope!==undefined && scope!=='home' && !world.regions[scope]) throw new HTTPError(400,'Unknown region.')
    let id=token && lookup.get(hash(token))?.player
    let cookie,accepted=false
    if(!id && route==='/api/join') {
      // Capacity is checked before assigning a slot. Hold a refusal until
      // the preceding admissions have actually committed.
      if(world.players.filter(p=>!p.ai).length>=MAX_PLAYERS) return {error:new RuleError('Region full. Start another local world.')}
      cached.index=null
      id=register(world).id
      cookie=randomBytes(32).toString('hex')
      record.run(hash(cookie),id)
    }
    if(!id) throw new HTTPError(401,'Join this region first.')
    const p=world.players[id-1]
    let next=issue(id,latest.get(id)?.key)
    if(route==='/api/order') {
      const {key}=cmd
      if(typeof key!=='string'||!/^(?:v2\.)?[a-zA-Z0-9_-]{1,96}$/.test(key)) throw new HTTPError(400,'Missing order key.')
      const signature=hash(JSON.stringify(cmd,Object.keys(cmd).sort()))
      const prior=previous.get(id,key)
      if(prior) {
        if(prior.command!==signature)return {error:new HTTPError(409,'Another order already used this key. Review the refreshed state.','stale_order')}
      } else {
        if(key!==next)return {error:new HTTPError(409,'Order expired. Review the refreshed state before ordering again.','stale_order')}
        // Policies and local worker orders change live guards and trails,
        // not land ownership, pacts or AI resettlement offers. Share only
        // membership within a tick. Every response still reads live sites.
        const rejected=attempt(world,p,cmd)
        if(rejected)return {error:rejected}
        if(cmd.type!=='policy'&&cmd.type!=='forage')cached.index=null
        accepted=true
        receipt.run(id,key,signature)
        trim.run(id)
        next=issue(id,key)
      }
    }
    // Freeze this exact response before the next order changes its objects.
    const state=snapshot(world,p,scope,cached.index??=indexRegion(world))
    state.me.orderKey=next
    return {cookie,changed:accepted||!!cookie,body:JSON.stringify(state)}
  }

  // Coalesce only requests already received in this event-loop turn. One
  // durable SQLite commit covers the world, identities and all order keys.
  // Replies are delivered in order and only after the commit succeeds.
  function commit(batch,time,cooperative) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const currentVersion=version.get().data_version
      if(currentVersion!==revision) {
        if(revision!==undefined) secret=randomBytes(32)
        cached=replay=undefined
        revision=currentVersion
      }
      if(!cached) {
        if(replay && time<replay.stamp+replay.elapsed) replay=undefined
        const row=replay??read.get()
        cached={world:JSON.parse(row.data),stamp:row.stamp}
      }
      const {world,stamp}=cached
      const current=Math.max(stamp,time)
      const elapsed=Math.min(current-stamp,DAY)
      const done=replay?.elapsed??0
      if(cooperative&&elapsed-done>=600){
        const source=read.get().data
        db.exec('ROLLBACK')
        // No transaction or queued order is outstanding in this world.
        // Other operators may commit. Recheck data_version before use.
        cached=replay=undefined
        return prepareReplay(path,source,world,stamp,elapsed,done)
      }
      if(elapsed!==done)cached.index=null
      advance(world,elapsed-done)
      if(elapsed>=60 && elapsed>done)
        replay={stamp,elapsed,data:JSON.stringify(world),file:replay?.file,base:replay?.base}
      const responses=batch.map((entry,index)=>{
        try { return execute(world,entry) }
        catch(error) {
          if(error instanceof RuleError || error instanceof HTTPError) error.rejected=index
          throw error
        }
      })
      // Stale keys and failed preconditions never mutate. Keep them in order in
      // this batch and withhold every reply until its dependencies commit.
      // A wholly rejected batch may not advance the authoritative clock.
      if(responses.every(r=>r.error)){
        db.exec('ROLLBACK')
        if(current>stamp)cached=null
        return responses
      }
      // An authenticated rejoin and an acknowledged retry need a fresh
      // view, but neither changes a settled world. A clock advance, new
      // profile or newly accepted order still commits before all replies.
      if(current>stamp || responses.some(r=>r.changed)) write.run(JSON.stringify(world),current)
      db.exec('COMMIT')
      clearCheckpoint(replay?.file,replay?.base)
      replay=undefined
      cached.stamp=current
      if(current-lastBackup>=300) {
        try { backup() } catch (error) {console.error('Backup failed',error.message)}
      }
      return responses
    } catch(error) {
      cached=null
      if(!(error instanceof RuleError || error instanceof HTTPError)) replay=undefined
      if(db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }

  function processBatch(batch,time,cooperative=false) {
    try {
      const responses=commit(batch,time,cooperative)
      if(!Array.isArray(responses))return responses
      batch.forEach((entry,i)=>{
        const reply=responses[i]
        if(reply.error)entry.reject(reply.error)
        else entry.resolve(reply)
      })
    } catch(error) {
      // Replay the valid prefix as one group, then recheck the failing order
      // against committed state. A rejection in slot zero has no uncommitted
      // dependencies. Unexpected errors still fail the entire group.
      if(batch.length>1 && Number.isInteger(error.rejected)) {
        if(error.rejected===0) batch[0].reject(error)
        else processBatch(batch.slice(0,error.rejected),time)
        processBatch(batch.slice(error.rejected||1),time)
      } else for(const entry of batch) entry.reject(error)
    }
  }

  const queue=[]
  const tickets=new Set()
  let active,closed=false
  function flush(){
    if(closed)return
    if(!active){
      if(!queue.length)return
      active={batch:queue.splice(0,64),time:now()}
    }
    try{
      if(active.draft){
        const d=active.draft
        active.time=Math.min(active.time,now())
        if(revision===version.get().data_version&&active.time>=d.stamp+d.elapsed){
          replay=replayStep(d)
          if(!replay)return setImmediate(flush)
        }
        // A clock correction or another operator's commit invalidates
        // the draft. commit checks the revision again under the write lock.
        active.draft=null
      }
      const batch=active.batch.filter(entry=>{
        if(!entry.abandoned())return true
        entry.reject(new HTTPError(408,'Connection closed before entry.'))
        return false
      })
      const draft=batch.length&&processBatch(batch,active.time,true)
      active=draft?{batch,time:active.time,draft}:null
    }catch(error){
      cached=replay=undefined
      for(const entry of active.batch)entry.reject(error)
      active=null
    }
    if(active||queue.length)setImmediate(flush)
  }
  function enqueue(route,token,cmd,scope,abandoned){
    return new Promise((resolve,reject)=>{
      if(!active&&!queue.length)setImmediate(flush)
      queue.push({route,token,cmd,scope,resolve,reject,abandoned})
    })
  }
  const buckets=new Map()
  function limit(id,interval,capacity) {
    const time=Date.now()
    const b=buckets.get(id)??{time,left:capacity}
    b.left=Math.min(capacity,b.left+(time-b.time)/interval)
    b.time=time
    if(b.left<1) throw new HTTPError(429,'Slow down and retry.')
    b.left--
    buckets.set(id,b)
    if(buckets.size>1024) buckets.delete(buckets.keys().next().value)
  }

  const server=createServer(async (req,res)=>{
    const json=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(data))
    }
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    try {
      const host=req.headers.host
      if(!/^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(host)) throw new HTTPError(403,'Loopback access only.')
      if(req.headers.origin && req.headers.origin!=='http://'+host) throw new HTTPError(403,'Use the same origin.')
      const route=req.url.split('?')[0]
      const ticket=req.headers['x-ants-request']
      if(route==='/api/progress'){
        if(req.method!=='GET'||!tickets.has(ticket))throw new HTTPError(404,'No pending request.')
        const d=active?.draft
        return json(200,{percent:d?Math.floor(100*d.done/d.elapsed):null})
      }
      if(req.method==='GET' && ['/', '/index.html', '/Ants-of-Earth.html'].includes(route)) {
        const bundle=existsSync(developmentBundle)?developmentBundle:packagedBundle
        if(!existsSync(bundle)) throw new HTTPError(503,'Run npm run build.')
        const html=readFileSync(bundle)
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
        return res.end(html)
      }
      if(!['/api/state','/api/join','/api/order'].includes(route)) throw new HTTPError(404,'Unknown path.')
      const post=route!=='/api/state'
      if(req.method!==(post?'POST':'GET')) throw new HTTPError(405,'Incorrect request method.')
      const token=/(?:^|;\s*)ants_session=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1]
      const known=token && lookup.get(hash(token))?.player
      if(!known && route!=='/api/join') throw new HTTPError(401,'Join this region first.')
      if(known) limit(known,100,60)
      else limit('joins',1500,MAX_PLAYERS)
      let cmd={}
      if(post) {
        if(req.headers['content-type']?.split(';')[0]!=='application/json') throw new HTTPError(415,'Send JSON.')
        let body=''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body+=chunk
          if(body.length>1024) throw new HTTPError(413,'Order too large.')
        }
        try { cmd=JSON.parse(body) } catch { throw new HTTPError(400,'Malformed request.') }
        if(!cmd||typeof cmd!=='object'||Array.isArray(cmd))throw new HTTPError(400,'Invalid order.')
      }
      let scope=req.headers['x-ants-region']
      if(scope!==undefined && scope!=='home') {
        if(!/^\d{1,3}$/.test(scope)) throw new HTTPError(400,'Unknown region.')
        scope=Number(scope)
      }
      if(ticket!==undefined){
        if(!/^[a-f0-9]{32}$/.test(ticket)||tickets.has(ticket))throw new HTTPError(400,'Invalid request ID.')
        tickets.add(ticket)
      }
      // A disconnected unknown join has no way to receive a new cookie.
      // Orders from established players retain ordinary receipt semantics.
      const abandoned=()=>!known&&route==='/api/join'&&res.destroyed
      let reply
      try{reply=await enqueue(route,token,cmd,scope,abandoned)}
      finally{tickets.delete(ticket)}
      const {cookie,body}=reply
      if(cookie) res.setHeader('Set-Cookie','ants_session='+cookie+'; Path=/api; HttpOnly; SameSite=Strict; Max-Age=31536000')
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'})
      res.end(body)
    } catch(error) {
      const status=error.status || (error instanceof RuleError ? 409 : 500)
      if(status===500) console.error(error)
      json(status,{error:status===500?'Frontier unavailable.':error.message,code:error instanceof HTTPError?error.code:undefined})
    }
  })
  server.requestTimeout=10000
  server.headersTimeout=10000
  server.on('close',()=>{
    closed=true
    for(const entry of [...(active?.batch??[]),...queue])entry.reject(new HTTPError(503,'Server stopped.'))
    db.close()
  })
  return {server,backup}
}

class HTTPError extends Error {
  constructor(status,message,code) { super(message); this.status=status; this.code=code }
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {server}=createFrontier()
  server.listen(Number(process.env.PORT||5173),'127.0.0.1',()=>{
    console.log('Ants of Earth at http://127.0.0.1:'+server.address().port)
  })
}
