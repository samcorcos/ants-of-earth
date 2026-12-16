// Headless matched search drill. The only unpicked sugar is outside
// initial scent range. Keep the rival and the entire campaign clock running.
import {createGame,worker,step,command} from '../src/sim.js'
import {campaign,advance,site} from '../src/campaign.js'
import {recordHistory} from '../src/history.js'
import {searchOrder} from '../src/search.js'
import {recruitOrder} from '../src/recruit.js'
import {load} from '../src/save.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

// Observe a single windfall in a real 30:00 save. Only this observer,
// outside the game, knows which patch to time. The colony plays unattended.
function summer(search,recruit){
  const raw=gunzipSync(readFileSync(new URL('./fixtures/saves/summer-v6.json.gz',import.meta.url)))
  const {s,realm:w}=load(raw.toString())
  site(w).sim=s
  searchOrder(s,search)
  recruitOrder(s,recruit)
  let first,found,report,min=s.sugar
  while(!s.over&&s.time<2160){
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(s.tick%6)continue
    min=Math.min(min,s.sugar)
    const fruit=s.foods[6]
    if(!fruit.amount)continue
    if(!first)for(const a of s.ants){
      if(a.rival||a.inside)continue
      const d=Math.hypot(a.x-fruit.x,a.y-fruit.y)
      if(d<530){
        first={at:+s.time.toFixed(1),worker:a.number,distance:Math.round(d),reason:a.reason}
        break
      }
    }
    if(fruit.seen)found??=+s.time.toFixed(1)
    if(s.recruit?.reports[fruit.id]?.time>=fruit.fell)report??=+s.time.toFixed(1)
  }
  console.log(JSON.stringify({search,recruit,first,found,report,min,sugar:s.sugar,delivered:s.stats.delivered}))
}

function run(seed,yard,species,source,search,recruit='gate',bait){
  const s=createGame(seed,yard),west=process.argv.includes('--west')
  const w=campaign(s,species)
  Object.assign(s,{sugar:8,protein:6,rooms:1,capacity:7,brood:[],larvae:0,pupae:0})
  if(west){
    Object.assign(s.foods[source],{x:220,y:1200,seen:false})
    s.capacity=2
    s.sugar=4
  }else while(s.issued<6)worker(s)
  for(const f of s.foods)if(f.kind==='sugar'&&f.id!==source)f.amount=0
  if(bait){
    Object.assign(s.foods[0],{amount:bait,seen:true})
    // The listed peach east of the nest may hold one or many loads.
    // A second sweet patch to the west still needs discovering.
    Object.assign(s.foods[source],{amount:20,x:350,y:1200,seen:false})
  }
  recruitOrder(s,recruit)
  searchOrder(s,search)
  command(s,{type:'auto'})
  let found,report,first,min=s.sugar
  const turned=new Set()
  for(let i=0;i<120*30&&!s.over;i++){
    step(s)
    recordHistory(s)
    advance(w,1/30)
    if(s.tick%6)continue
    for(const a of s.ants)if(a.reason==='Turning toward a sweet scent')turned.add(a.number)
    if(s.foods[source].seen)found??=s.time
    if(s.recruit?.reports[source])report??=s.time
    if(s.events.some(e=>e.text.includes('Stored 2 sugar')))first??=s.time
    min=Math.min(min,s.sugar)
  }
  const seconds=t=>t==null?'-':Math.round(t)
  return [yard,seed,species,source,bait??0,recruit,search,turned.size,seconds(found),seconds(report),seconds(first),min,s.sugar,s.stats.lost].join(' ')
}
if(process.argv.includes('--summer')){
  for(const method of ['classic','gate'])for(const mode of ['classic','fan'])summer(mode,method)
}else{
  console.log('yard seed species source peach recruit search turned found report first min sugar loss')
  if(process.argv.includes('--west')){
    for(const seed of [42,159])for(const [mode,method] of [['classic','classic'],['fan','classic'],['fan','gate']])
      console.log(run(seed,'oak','trail',3,mode,method))
  }else if(process.argv.includes('--peach')){
    for(const bait of [1,20])for(const [mode,method] of [['classic','classic'],['fan','classic'],['classic','gate'],['fan','gate']])
      console.log(run(42,'oak','trail',3,mode,method,bait))
  }else for(const row of [[42,'oak','trail',12],[77,'lean','guard',10],[73,'crossing','seed',8],[159,'oak','fungus',13]])
    for(const mode of ['classic','fan'])console.log(run(...row,mode))
}
