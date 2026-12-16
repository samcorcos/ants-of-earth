// Real turns, both clocks. No edits to workers, food stocks, or Red.
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {command,step} from '../src/sim.js'
import {load} from '../src/save.js'
import {site,order,advance} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {searchOrder} from '../src/search.js'
import {recruitOrder} from '../src/recruit.js'

const round=n=>Number(n.toFixed(1))
function branch(turn,mode,option){
  const {s,realm:w}=load(gunzipSync(readFileSync('src/turns/'+turn+'.json.gz')).toString())
  site(w).sim=s
  function tick(){step(s);recordHistory(s);advance(w,1/30)}
  const a=s.ants[0],b=s.ants.find(c=>!c.rival&&c.number===2),plum=s.foods[3]
  searchOrder(s,mode)
  recruitOrder(s,'gate')
  if(turn==='move'){
    command(s,{type:'switch',id:b.id})
    command(s,{type:'move',x:plum.x+option,y:plum.y})
    for(let i=0;i<150;i++)tick()
    command(s,{type:'switch',id:a.id})
    command(s,{type:'move',x:700,y:1200})
    command(s,{type:'switch',id:b.id})
    while(a.task!=='idle'&&s.time<530)tick()
  }
  if(turn==='queen'){
    command(s,{type:'cancel'})
    command(s,{type:'auto'})
  }else order(w,'reserve')
  if(option==='pick')command(s,{type:'food',id:12})
  const start=s.time,loads=s.stats.delivered,own=a.career.delivered,loss=s.stats.lost
  const result={turn,mode,option,at:round(start),stores:[s.sugar,s.protein],loads}
  if(turn==='move')result.pinned=plum.seen
  const seconds={move:36,queen:18,heat:72}[turn],fled=new Set()
  for(let i=1;i<=30*seconds&&!s.over;i++){
    tick()
    if(i===1)result.first=a.reason
    if(a.load&&!result.pick)result.pick=[round(s.time-start),a.source+1]
    if(a.career.delivered>own&&!result.stored)result.stored=round(s.time-start)
    if(i===60*30)result.at60=[s.sugar,s.protein,s.stats.delivered]
    for(const c of s.ants)if(!c.rival&&c.task==='flee')fled.add(c.number)
  }
  console.log(JSON.stringify({...result,elapsed:round(s.time-start),worker:[a.task,a.load],end:[s.sugar,s.protein],
    added:s.stats.delivered-loads,fled:[...fled],lost:s.stats.lost-loss}))
}

const selected=process.argv.slice(2)
for(const turn of selected.length?selected:['move','queen','heat']){
  if(turn==='move'){
    for(const radius of [181,179])branch(turn,'adapt',radius)
    branch(turn,'return',179)
  }else if(turn==='queen'){
    for(const mode of ['adapt','return','fan'])branch(turn,mode)
  }else if(turn==='heat'){
    branch(turn,'adapt')
    branch(turn,'return')
    branch(turn,'adapt','pick')
  }else throw Error('Choose move, queen or heat')
}
