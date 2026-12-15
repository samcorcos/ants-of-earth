// node tests/satellite-run.js [--save /tmp/relay.json]
import {writeFileSync} from 'node:fs'
import {createGame,command,step} from '../src/sim.js'
import {campaign,order} from '../src/campaign.js'
import {satelliteOrder} from '../src/satellite.js'
import assert from 'node:assert/strict'

function grow(seed,start){
  const s=createGame(seed)
  const orders=new Map([
    [0,{type:'move',x:1460,y:1060}],[8,{type:'food',id:0}],
    [30,{type:'move',x:740,y:920}],[45,{type:'food',id:1}],
    [75,{type:'dig'}],[125,{type:'auto'}],
    [300,{type:'dig'}],[360,{type:'auto'}]
  ])
  for(let t=0;t<start&&!s.over;t++){
    if(orders.has(t))command(s,orders.get(t))
    if(t===540)command(s,{type:'role',id:s.ants.find(a=>!a.rival&&a.id!==s.player).id,role:'scout'})
    for(let i=0;i<30;i++)step(s)
  }
  const w=campaign(s)
  if(w.unlocked)order(w,'reserve','home')
  return s
}

function measure(start,focus,relay){
  const s=structuredClone(start)
  command(s,{type:'assign',id:focus})
  if(relay>=0)assert.match(satelliteOrder(s,relay),/picks fruit/)
  const gains={}
  let delay=0,passed=0,min=s.sugar
  for(let i=0;i<180*30;i++){
    const loaded=s.ants.filter(a=>!a.rival&&a.task==='deposit'&&a.load==='sugar')
      .map(a=>[a,a.source,a.career.delivered])
    step(s)
    for(const [a,id,previous] of loaded)
      if(a.career.delivered>previous)gains[id+1]=(gains[id+1]||0)+1
    if(s.satellite)passed=s.satellite.passed
    min=Math.min(s.sugar,min)
    for(const a of s.ants)if(!a.rival&&a.traffic)delay+=(1-a.traffic.pace)/30
  }
  console.log(start.seed,Math.round(start.time),'focus',focus+1,'relay',relay+1,
    'loads',Object.values(gains).reduce((a,b)=>a+b,0),gains,'passed',passed,
    'delay',delay.toFixed(1),'sugar',s.sugar,'min',min,'fed',s.stats.fed-start.stats.fed)
}

const save=process.argv.indexOf('--save')
// At 780s seed 12 still has a load in transit. Give the carrier seven
// seconds to unload before comparing the same pair across all policies.
for(const [seed,time,focus,relays] of [[42,530,3,[3]],[12,787,10,[3,10]],[42,1070,12,[8,12]]]){
  const s=grow(seed,time)
  if(time===530&&save!==-1)writeFileSync(process.argv[save+1],JSON.stringify({s,muted:true,scents:true}))
  for(const primary of [-1,focus])
    for(const relay of [-1,...relays])measure(s,primary,relay)
}
