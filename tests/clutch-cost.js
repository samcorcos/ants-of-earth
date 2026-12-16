// node tests/clutch-cost.js DIR after tests/release-opportunity.js DIR.
// Follow one queen from the same earned Atlas, then act on Worker 1.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {leadFlight,site} from '../src/campaign.js'
import {command} from '../src/sim.js'
import {dist} from '../src/terrain.js'
import {founders} from '../src/lineage.js'
import {residentClimate} from '../src/adaptation.js'
import {chooseSire} from '../src/mate-choice.js'
import {inspectorHTML} from '../src/roles.js'
import {clutchHint} from '../src/founding.js'
import {expeditionHTML} from '../src/expedition.js'
import {unlocks} from '../src/unlocks.js'
import {restore,run,snapshot} from './cultivar-run.js'

const dir=process.argv[2]
const at=s=>Math.round(s.time*10)/10
const atlas=(w,id=w.active)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))
const read=key=>readFileSync(join(dir,key+'.json'))
const tick=w=>run(w,1/30)
const save=(w,key)=>snapshot(w,'clutch-'+key,dir)
const opening=read('first-ready')

function guide(id,index,light,key){
  const w=restore(opening),home=site(w).sim
  const estimate=founders(home,id)[index]
  if(light){
    assert.ok(atlas(w,id).includes('data-act="mates:light"'))
    const protein=home.protein
    assert.match(chooseSire(home,'light',2),/funded/)
    assert.equal(home.protein,protein-2)
  }
  assert.ok(atlas(w,id).includes('data-act="guideFound:'+index+'"'))
  assert.match(leadFlight(w,id,index),/Queen in flight/)
  for(let t=0;w.journey&&t<30*60;t++)tick(w)
  assert.equal(w.active,id)
  const s=site(w).sim,a=s.ants[0],f=s.foods[1]
  assert.ok(!a.auto&&!a.inside&&dist(a,f)<530&&s.foods[0].seen)
  assert.equal(f.kind,'protein')
  const climate=residentClimate(s).upkeep,total=climate+22*a.career.frame.size
  const signed=n=>(n>0?'+':'')+n+'%'
  const record=inspectorHTML(s,a,()=>'',()=>'')
  assert.ok(record.includes('Local climate '+signed(climate)+' · sugar use with body size '+signed(total)))
  console.log('control',key,at(w),estimate.upkeep,'expected',climate,'actual',total,'with size')
  command(s,f.seen?{type:'food',id:f.id}:{type:'move',x:f.x,y:f.y,scentId:f.id})
  let fed,dug
  for(let t=0;t<30*135;t++){
    tick(w)
    if(!fed&&a.load==='protein'){
      command(s,{type:'feed',queue:true})
      fed=at(s)
    }
    if(!dug&&s.stats.fed){
      command(s,{type:'dig',queue:true})
      dug=at(s)
    }
    if(!s.rooms)continue
    assert.ok(s.firstClutch.protein&&s.firstClutch.fed&&!s.firstClutch.sugar)
    assert.ok(atlas(w).includes('data-act="branch:'+id+'"'))
    console.log('room',key,at(s),'meal ordered',fed,'dig',dug,'sugar',s.sugar,clutchHint(s,a)[1])
    return save(w,key+'-room')
  }
  assert.fail('No first chamber')
}

function compare(raw,key,mode){
  const w=restore(raw),s=site(w).sim,a=s.ants[0],start=w.tick
  const warning=clutchHint(s,a)[1]
  if(mode==='fruit')command(s,{type:'exit'})
  else command(s,{type:'dig',queue:true})
  let emerged,second
  while(!s.firstClutch.batch&&w.tick-start<30*160){
    tick(w)
    if(!second&&s.rooms===2){
      second=at(s)
      if(mode==='late')command(s,{type:'exit'})
    }
    if(!emerged&&!a.inside&&(mode==='fruit'||mode==='late'&&second)){
      emerged=at(s)
      const fruit=s.foods[0]
      if(fruit.seen&&fruit.amount)command(s,{type:'food',id:fruit.id})
    }
  }
  const batch=s.firstClutch.batch
  assert.ok(batch)
  assert.equal(s.rooms,mode==='fruit'?1:2)
  if(mode==='late'&&s.habitat==='garden')assert.ok(second<105&&emerged>105&&!s.foods[0].amount)
  if(mode==='dig'){
    assert.equal(a.career.delivered,1)
    assert.match(warning,batch===1?/Another dig risks egg 2/:/Sugar covers a dig and egg 2/)
    if(batch===1)assert.match(clutchHint(s,a)[1],/Meal delivered. Egg 2/)
  }
  console.log('laying',key,mode,at(s),'dig',second,'surface',emerged,'stored',s.sugar,'loads',a.career.delivered,'eggs',batch)
  save(w,key+'-'+mode)
  return batch
}

for(const [id,index,light,eggs] of [
  ['garden',0,false,1],['garden',1,false,2],
  ['house',0,false,1],['house',1,false,1],
  ['garden',0,true,2],['garden',1,true,2],
  ['house',0,true,2],['house',1,true,1]
]){
  if(process.argv.includes('--rose')&&(id!=='garden'||light))continue
  const key=id+'-'+(index?'shade':'sun')+(light?'-light':'')
  const raw=process.argv.includes('--prepared')?read('clutch-'+key+'-room'):guide(id,index,light,key)
  if(process.argv.includes('--prepare'))continue
  assert.equal(compare(raw,key,'dig'),eggs)
  if(light)continue
  assert.equal(compare(raw,key,'late'),id==='garden'?eggs:3)
  assert.equal(compare(raw,key,'fruit'),3)
}
