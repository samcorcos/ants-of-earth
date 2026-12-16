// Replay the point where Worker 02's first call failed on the v8 client.
// Use this to compare elapsed time, jobs and stores, not player preference.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load,dump} from '../src/save.js'
import {step,command} from '../src/sim.js'
import {waitForHelp} from '../src/staffing.js'
import {recordHistory} from '../src/history.js'
import {advance,site} from '../src/campaign.js'
import {pathToFileURL} from 'node:url'

export const original=gunzipSync(readFileSync(new URL('./fixtures/saves/beetle-call-v8.json.gz',import.meta.url))).toString()
export function beetleRun(raw=original){
  const d=load(raw),s=d.s,w=d.realm
  site(w).sim=s
  const caller=s.ants.find(v=>v.id===s.player),helper=s.ants[0]
  function tick(n=1){
    for(let i=0;i<n;i++){
      step(s,1/30)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  function save(){
    delete site(w).sim
    const text=dump(d)
    site(w).sim=s
    return text
  }
  return {s,caller,helper,save,tick,order:(type,args={})=>command(s,{type,...args})}
}

export function compare(choice){
  const {s,caller:a,helper:b,tick,order}=beetleRun()
  const log=[]
  let state,wait=0,idle=0,depart,pair,unload
  for(let i=0;i<1350;i++){
    if(i===0){
      if(!['hold','retry','auto'].includes(choice))order('help')
      if(choice==='cancel')order('help')
      if(['queueAuto','auto'].includes(choice))order('auto')
      if(choice==='follow')order('follow',{id:b.id})
    }
    if(choice==='retry'&&i===435)order('help')
    const jobs=[a,b].map(v=>[v.task,v.outbound?.job||v.load||'',v.source].join('/')).join(' ')
    if(jobs!==state){
      log.push([s.time.toFixed(2),jobs,s.sugar,s.protein,waitForHelp(s,a)?.[0]||''])
      state=jobs
    }
    if(!unload&&b.load!=='sugar')unload=s.tick
    if(!depart&&b.source===a.source&&b.source===2)depart=s.tick
    if(!pair&&a.pairedAt&&a.pairedAt===b.pairedAt)pair=s.tick
    if(a.task==='waiting')wait++
    if(a.task==='idle')idle++
    tick()
  }
  const secs=t=>t==null?null:+(t/30).toFixed(2)
  const result={choice,unload:secs(unload),depart:secs(depart),pair:secs(pair),
    wait:secs(wait),idle:secs(idle),sugar:s.sugar,protein:s.protein,delivered:s.stats.delivered,beetle:s.foods[2].amount}
  return {log,result}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=[]
  for(const c of ['hold','retry','queue','cancel','queueAuto','auto','follow']){
    const {log,result}=compare(c)
    rows.push(result)
    console.log(c,log)
  }
  console.table(rows)
}
