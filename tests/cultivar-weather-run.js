// Branch the same live campaign at the first chance to start weather
// after Pantry Lane digs a chamber. Match departure and staffing exactly.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {campaign,site,ours,launch,visit,blocked} from '../src/campaign.js'
import {mature} from '../src/mature.js'
import {command} from '../src/sim.js'
import {seasonOrder} from '../src/seasons-long.js'
import {lineageOrder} from '../src/lineage.js'
import {bedClimate} from '../src/culture.js'
import {unlocks} from '../src/unlocks.js'
import {expeditionHTML} from '../src/expedition.js'
import {manage,run,restore,snapshot,summary} from './cultivar-run.js'

const dir=process.argv[2]
if(!dir)throw Error('Pass an output directory for the earned saves')
mkdirSync(dir,{recursive:true})
const save=(w,name)=>snapshot(w,name,dir)
const read=name=>readFileSync(join(dir,name+'.json'))
const atlas=w=>expeditionHTML(w,'creek','',undefined,false,unlocks(site(w).sim,w))
const tend=w=>{for(const n of ours(w))manage(w,n)}

function prepare(){
  const w=campaign(mature(42).s,'fungus'),pantry=site(w,'house')
  for(let t=0;t<=600;t+=5){
    tend(w)
    if(pantry.sim?.rooms&&atlas(w).includes('data-act="climate:start"')){
      console.log('weather choice',t,w.time)
      return save(w,'weather-choice')
    }
    if(!t)assert.match(launch(w,'house',0),/Queen in flight/)
    run(w,5)
  }
  assert.fail('No visible early weather choice')
}

function decision(raw,season){
  const w=restore(raw)
  if(season==='drought')assert.match(seasonOrder(w,'start'),/First drought/)
  for(let t=0;t<375;t+=5){run(w,5);tend(w)}
  assert.ok(visit(w,'house'))
  console.log('planting',season,w.time,summary(site(w)))
  return save(w,season+'-decision')
}

function specialize(raw,season,line){
  const w=restore(raw),n=site(w),s=n.sim,e=s.lineage.economy
  const prior=e.harvest
  assert.equal(lineageOrder(s,'bed-line-'+line),'Bed replanted')
  for(const number of [2,3]){
    const a=s.ants.find(a=>!a.rival&&a.number===number)
    command(s,{type:'role',id:a.id,role:'nurse'})
    assert.equal(a.role,'nurse')
  }
  for(let t=0;t<180;t+=5){run(w,5);tend(w)}
  assert.ok(visit(w,'house'))
  console.log('departure',season,line,w.time,summary(n))
  assert.ok(e.harvest>prior)
  assert.ok(!blocked(w,site(w,'creek')))
  return save(w,season+'-'+line+'-flight')
}

function settle(raw,season,line){
  const w=restore(raw),n=site(w,'creek')
  const match=line===(season==='drought'?'dry':'wet')
  const warning=atlas(w)
  const origin=summary(site(w))
  const time=w.time
  assert.match(launch(w,'creek',3),/Starter garden/)
  const trip=w.trips.find(t=>t.kind==='found'&&t.to==='creek')
  assert.equal(trip.duration,50)
  if(season==='drought')assert.equal(w.climateStart-Math.round(time),45)
  run(w,51)
  assert.ok(visit(w,n.id))
  const s=n.sim,a=s.ants.find(a=>!a.rival),e=s.lineage.economy
  const note=w.log.findLast(event=>event.id==='creek'&&event.text.startsWith('First worker'))?.text
  assert.equal(e.culture,line)
  assert.equal(e.progress,.75)
  command(s,{type:'role',id:a.id,role:'nurse'})
  assert.equal(a.role,'nurse')
  let first
  for(let t=1;t<=25;t++){
    run(w,1)
    if(e.harvest)first??=t
  }
  const result={season,line,time,origin,ground:s.groundSeed,genes:s.lineage.genes,
    air:bedClimate(s),note,first,daughter:summary(n)}
  save(w,season+'-'+line+'-result')
  console.log(JSON.stringify(result))
  assert.equal(result.air,season==='drought'?'dry':'wet')
  assert.match(note,match?/Assign a Nurse/:/Two Nurses/)
  assert.match(warning,match?/8s with one Nurse inside/:/15s with two Nurses inside/)
  assert.match(warning,match?/expect one Nurse for growth/:/expect two Nurses for growth/)
  if(season==='drought')assert.match(warning,/Drought ends about 18 min after landing/)
  assert.equal(e.harvest,match?1:0)
  if(match)assert.equal(first,8)
  else assert.equal(e.progress,.75)
  return result
}

const flight=process.argv.includes('--flights'),base=flight||process.argv.includes('--decisions')
const initial=base?null:process.argv.includes('--choice')?read('weather-choice'):prepare()
const rows=[]
for(const season of ['calm','drought']){
  const state=base?read(season+'-decision'):decision(initial,season)
  if(season==='drought')assert.match(atlas(restore(state)),/Drought starts in about 4 min. The chamber turns dry/)
  for(const line of ['wet','dry']){
    const raw=flight?read(season+'-'+line+'-flight'):specialize(state,season,line)
    rows.push(settle(raw,season,line))
  }
}
for(const r of rows){
  assert.equal(r.time,rows[0].time)
  assert.equal(r.ground,rows[0].ground)
  assert.deepEqual(r.genes,rows[0].genes)
}
for(const [a,b] of [[0,2],[1,3]])assert.deepEqual(rows[a].origin,rows[b].origin)
