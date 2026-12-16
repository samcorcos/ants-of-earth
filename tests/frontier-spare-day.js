// Two local HTTP colonies on the public American River ground. Stop the
// server mid-trip. Both return to the same persistent world a day later.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {request} from 'node:http'
import {spawn} from 'node:child_process'
import {copyFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createFrontier} from '../server/index.js'
import {recoveryGround} from '../src/frontier-resettle.js'
import {atlasTrail} from '../src/frontier-paths.js'

const returns=[]
const folder=mkdtempSync(join(tmpdir(),'ants-ledges-'))
const ford=28,heron=32,day=86400
const gate=(s,id=ford)=>s.nodes.find(n=>n.id===id)
const worker=(s,id=ford)=>{
  const f=s.grounds?.find(g=>g.id===27)
  return f?.workers[f.sites.indexOf(id)]
}
const card=(s,id)=>atlasTrail(s,gate(s,id),[],x=>x,()=>'<follow>').replace(/<[^>]*>/g,' ').replace(/ +/g,' ').trim()
const log=(kind,line)=>console.log(kind,JSON.stringify(line))
let clock,server
async function start(path,t){
  clock=t
  server=createFrontier({path,seed:42,now:()=>1_000_000+clock}).server
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
}
async function stop(){
  if(!server)return
  const done=once(server,'close')
  server.close()
  await done
  server=null
}
async function send(p,t,command){
  assert.ok(t>=clock)
  clock=t
  const route=p.cookie?command?'order':'state':'join'
  const headers={'X-Ants-Region':String(p.region??2),'Content-Type':'application/json'}
  if(p.cookie)headers.Cookie=p.cookie
  const req=request({hostname:'127.0.0.1',port:server.address().port,path:'/api/'+route,method:route==='state'?'GET':'POST',headers})
  const response=once(req,'response')
  req.end(route==='state'?undefined:JSON.stringify({key:p.key,...command}))
  const [r]=await response
  let body=''
  r.setEncoding('utf8')
  for await(const chunk of r)body+=chunk
  const s=JSON.parse(body)
  assert.equal(r.statusCode,200,s.error)
  assert.equal(s.tick,t)
  if(!p.cookie)p.cookie=r.headers['set-cookie'][0].split(';')[0]
  p.key=s.me.orderKey
  p.id=s.me.id
  return s
}
async function found(p,t){
  await send(p,t)
  await send(p,t,{type:'lesson',species:'trail',actions:['forage','defend','defend','nurse','nurse','nurse']})
  await send(p,t,{type:'found',to:p.site})
}
const forage=(p,t,action,args)=>send(p,t,{type:'forage',to:p.site,ground:p.ground??27,action,...args})
const move=(p,t,x,y)=>forage(p,t,'move',{x,y})
const rear=(p,t)=>send(p,t,{type:'rear',to:p.site,source:'mixed'})
async function play(release){
  const path=join(folder,release+'.db')
  const a={site:ford},b={site:heron}
  await start(path,0)
  await found(a,0)
  await move(a,0,712,107)
  await move(a,3,712,205)
  await forage(a,13,'teach')
  await found(b,13)
  await rear(a,120)
  await move(a,128,594,32)
  await move(a,133,435,190)
  await forage(a,152,'teach')
  await send(a,152,{type:'policy',policy:'harvest'})
  await forage(a,release,'duty',{enabled:true})
  await move(b,197,594,378)
  await move(b,203,435,190)
  await rear(a,210)
  const first=worker(await send(b,227),heron)
  assert.equal(first.earned,release===183?4:0)
  if(first.route.length)await forage(b,227,'teach')
  await rear(a,280)
  await rear(a,355)
  const left=await send(a,365)
  const w=worker(left)
  assert.equal(w.cohort.generation,3)
  assert.deepEqual(w.steps[0],release===183?{x:712,y:107}:{x:594,y:32})
  log('left',{release,site:gate(left).name,stock:left.me.stock,mark:card(left,ford)})
  await stop()
  const t=365+day
  await start(path,t)
  for(const p of [a,b]){
    const s=await send(p,t)
    const n=gate(s,p.site),q=worker(s,p.site)
    const peer=worker(s,p===a?heron:ford)
    if(peer&&peer.owner!==p.id)for(const key of ['route','paths','cohort','queue'])assert.ok(!(key in peer))
    const lost=s.me.milestones.defeat
    assert.equal(lost.site,p.site)
    assert.equal(lost.tick,(release===180?[2669,50832]:[1679,5621])[p===a?0:1])
    assert.equal(s.me.recovering,true)
    assert.equal(s.me.grants.length,release===180?11:7)
    assert.equal(s.me.stock,80)
    assert.equal(card(s,p.site),'')
    assert.ok(!q&&!n.family&&!s.me.skill?.roads)
    log('return',{release,stock:s.me.stock,record:lost,offers:s.me.grants.length})
  }
  a.region=b.region=9
  a.site=a.ground=111
  b.site=release===180?113:120
  b.ground=release===180?109:111
  const rebuild=async p=>{
    const s=await send(p,t)
    const {host,tenure}=s.me.grants.find(g=>g.id===p.site)
    const after=await send(p,t,{type:'resettle',to:p.site,host,tenure})
    assert.equal(after.me.stock,60)
    const f=after.grounds[0]
    assert.equal(f.id,p.ground)
    assert.equal(f.workers[f.sites.indexOf(p.site)],null)
  }
  await rebuild(a)
  const state=await send(b,t)
  const offer=gate(state,b.site)
  const prompt=recoveryGround(state,offer)
  assert.match(prompt,release===180?/separate patch from Azores Pool/:/Share the seed head with Azores Pool/)
  assert.equal(gate(state,a.site).guard,undefined)
  assert.equal(state.grounds,undefined)
  log('offer',{release,site:offer.name,prompt})
  // Preserve this earned state for the optional client. Temporary session
  // values pass only through an anonymous pipe to the test process.
  await stop()
  const copy=join(folder,release+'-offer.db')
  copyFileSync(path,copy)
  returns.push({path:copy,site:b.site,ground:b.ground,t,cookie:b.cookie,peer:a.cookie,prompt})
  await start(path,t)
  await rebuild(b)
  const field=(await send(a,t)).grounds[0]
  assert.equal(field.sites.includes(b.site),release===183)
  if(release===180){await stop();return}
  for(const p of [a,b]){
    await move(p,t,p===a?188:712,205)
    await forage(p,t,'scatter',{enabled:true})
  }
  await stop()
  // Both seed trips are underway. Restore exactly that save each time.
  for(const [choice,delay] of [['high',7],['late',9],['direct',7]]){
    const branch=join(folder,choice+'.db')
    copyFileSync(path,branch)
    await start(branch,t+delay)
    const first=await send(b,t+delay)
    assert.equal(first.me.returnSite.seeded,t+7)
    const bend=choice!=='direct'
    const sb=await move(b,t+delay,...(bend?[594,32]:[435,190]))
    const leg=sb.grounds[0].workers[5].leg
    assert.equal(leg.end,t+delay+(bend?6:5))
    assert.equal(!!leg.blocked,!bend)
    // Pool also reconnects before issuing an order on the restored file.
    await send(a,t+10)
    const sa=await move(a,t+10,435,190)
    assert.equal(sa.me.returnSite.seeded,t+10)
    assert.equal(sa.grounds[0].workers[0].leg.end,t+19)
    if(bend){
      const turn=await move(b,leg.end,435,190)
      assert.equal(turn.grounds[0].workers[5].leg.end,t+delay+11)
    }
    const view=await send(a,t+40),peer=await send(b,t+40)
    const x=view.grounds[0].workers[0],y=peer.grounds[0].workers[5]
    const earned=[x.earned,y.earned]
    assert.deepEqual(earned,choice==='high'?[0,5]:[5,0])
    if(!bend)assert.match(y.report,/Sun-baked/)
    for(const s of [view,peer])assert.equal(s.me.returnSite.until,t+day)
    log('race',{choice,earned,reason:y.report})
    await stop()
  }
}
async function browser(){
  const index=process.argv.indexOf('--browser')
  if(index===-1)return
  const p=spawn('python3',['-u','tests/frontier-resettle.py',...process.argv.slice(index+1)],{stdio:['pipe','inherit','inherit']})
  p.stdin.end(JSON.stringify(returns))
  const [code]=await once(p,'exit')
  assert.equal(code,0)
}
try{
  for(const release of [180,183])await play(release)
  await browser()
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true})
}
