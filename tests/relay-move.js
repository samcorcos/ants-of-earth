// node tests/relay-move.js
// Compare sending three workers, inviting the same number from Oak, and
// deliberately moving both members of the Jam relay after releasing them.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pack,restore,tick} from './relay-yard.js'
import {command} from '../src/sim.js'
import {site,visit,order} from '../src/campaign.js'
import {satelliteOrder} from '../src/satellite.js'
import {freeSpaces,available} from '../src/migration.js'
import {inviteSisters} from '../src/welcome.js'

function opening(){
  const w=restore(gunzipSync(readFileSync(new URL('fixtures/saves/rose-v3.json.gz',import.meta.url))))
  assert.ok(visit(w,'house'))
  const donor=site(w).sim
  command(donor,{type:'assign',id:-1})
  for(let i=0;i<2&&donor.reserve!==12;i++)order(w,'reserve')
  assert.ok(visit(w,'home'))
  const home=site(w).sim,a=home.ants.find(b=>b.id===home.player)
  command(home,{type:'dig'})
  // The queen takes a space as the first extension opens.
  for(let i=0;i<100*30&&freeSpaces(home)<3;i++){
    tick(w)
    if(a.task==='idle'&&home.rooms===3&&freeSpaces(home)<3)command(home,{type:'dig'})
  }
  assert.ok(freeSpaces(home)>=3)
  assert.ok(visit(w,'house'))
  command(donor,{type:'trail',id:0,points:[{x:1436,y:1072}]})
  assert.match(satelliteOrder(donor,'0-at-1'),/#96 picks fruit · #97 hauls/)
  const r=donor.satellite
  for(let i=0;i<45*30&&r.loads.length<2;i++)tick(w)
  assert.equal(r.loads.length,2)
  return pack(w)
}
function send(raw,mode){
  const w=restore(raw),s=site(w).sim,r=s.satellite
  const porter=s.ants.find(a=>a.id===r.inner)
  const start=w.tick,time=()=>+((w.tick-start)/30).toFixed(2)
  const movingCrew=mode==='release'
  const row={mode,start:w.time,stored:[]}
  if(mode==='invite'){
    assert.ok(visit(w,'home'))
    inviteSisters(w,3,'house')
  }else if(movingCrew){
    satelliteOrder(s,'stop')
    order(w,'chooseMigrant','home',r.outer)
  }else order(w,'move3','home')
  row.sent=w.trips.at(-1).party.map(a=>a.number)
  row.left=s.sugar
  const receipts=porter.career.delivered
  for(let i=0;i<(movingCrew?110:41)*30;i++){
    tick(w)
    if(porter.career.delivered>receipts+row.stored.length)row.stored.push(time())
    if(movingCrew&&!row.sent.includes(97)&&available(s).includes(porter)){
      row.release=time()
      assert.match(order(w,'chooseMigrant','home',r.inner),/Worker 97 leaves/)
      row.sent.push(97)
    }
    if(movingCrew&&row.release&&time()-row.release>=41)break
  }
  const migrants=site(w,'home').sim.ants.filter(a=>!a.rival&&a.career.homeSeed===s.seed)
  row.received=migrants.map(a=>a.career.originNumber)
  row.passed=r.passed
  row.remainder=r.loads.length
  row.end=s.lastRelay
  row.sugar=s.sugar
  console.log(JSON.stringify(row))
  return row
}

const raw=process.argv[2]?readFileSync(process.argv[2]):opening()
const moved=send(raw,'move'),invited=send(raw,'invite'),released=send(raw,'release')
for(const row of [moved,invited,released]){
  assert.deepEqual(row.sent,row===released?[96,97]:[98,99,101])
  assert.deepEqual(row.received,row.sent)
  assert.ok(row.stored.length>0)
}
assert.deepEqual(moved.stored,invited.stored)
assert.equal(released.end.lost,0)
assert.equal(released.end.stolen,0)
assert.equal(released.stored.length,3)
assert.ok(released.release>=released.stored.at(-1))
