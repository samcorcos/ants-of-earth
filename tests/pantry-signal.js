// After tests/sire-post.js DIR strong --prepare, replay the Heavy campaign.
// node tests/pantry-signal.js DIR [wait,trade,contest,both,back,reunite,retry,alarm,receipt]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site,visit,order,launch,workers} from '../src/campaign.js'
import {expeditionHTML} from '../src/expedition.js'
import {kinMate} from '../src/lineage.js'
import {distressQueue} from '../src/distress.js'
import {unlocks} from '../src/unlocks.js'
import {restore,run,snapshot} from './cultivar-run.js'

const options='wait,trade,contest,both,back,reunite,retry,alarm,receipt'
const [,,dir,choices=options]=process.argv
const read=key=>readFileSync(join(dir,key+'.json'))
const tick=w=>run(w,1/30)
const at=w=>Math.round(w.tick/3)/10
const stock=s=>[workers(s),s.sugar,s.protein,s.stats.lost,s.stats.delivered]
const atlas=(w,id)=>expeditionHTML(w,id,'','',false,unlocks(site(w).sim,w))
const text=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
const has=(html,key)=>new RegExp('data-act="'+key+'"[^>]*>').exec(html)?.[0]?.includes('disabled')===false
const kinAlert=w=>distressQueue(w,true).find(x=>x.kind==='kin'&&x.id==='creek')
const save=(w,key)=>snapshot(w,'pantry-'+key,dir)

function signals(){
  const w=restore(read('post-strong-alarm')),a=site(w),h=site(w,'house')
  assert.equal(a.id,'home')
  assert.equal(h.owner,'kin')
  assert.equal(h.sim.lineage.family.choice,'strong')
  assert.ok(distressQueue(w,true).some(x=>x.kind==='raid'))
  const r={start:at(w)},checkpoints={alarm:read('post-strong-alarm')}
  // Keep the first completed raid, first announcement and first retry. All
  // three are observable on the campaign clock without looking inside Red.
  while(w.tick<2000*30){
    tick(w)
    if(w.tick%30)continue
    if(!checkpoints.receipt&&distressQueue(w,true).some(x=>x.kind==='result'&&/Red took/.test(x.title))){
      checkpoints.receipt=save(w,'receipt')
      r.receipt=at(w)
    }
    const t=kinAlert(w)
    if(!t||t.seconds!==45)continue
    assert.match(t.status,/Red preparing/)
    assert.match(t.actions,/inspectSite:garden/)
    const garden=text(atlas(w,'garden'))
    assert.match(garden,/Stockpiling for a queen to Willow Creek/)
    if(!checkpoints.warning){
      r.alert=[at(w),t.title,t.status,t.detail]
      r.options=[text(atlas(w,'house')),garden]
      r.house=stock(h.sim)
      r.home=stock(a.sim)
      checkpoints.warning=save(w,'warning')
    }else{
      r.retry=at(w)
      checkpoints.retry=save(w,'retry')
      console.log(JSON.stringify(r))
      return checkpoints
    }
  }
  assert.fail('No pair of public flight warnings')
}

function play(choice,raw){
  assert.ok(options.split(',').includes(choice))
  const w=restore(raw)
  const home=site(w,'home'),h=site(w,'house'),g=site(w,'garden'),n=site(w,'creek')
  const initial=kinAlert(w)
  if(!['alarm','receipt'].includes(choice))assert.match(initial.status,/Red preparing/)
  const r={choice,start:at(w),actions:[],low:home.sim.sugar,events:[]}
  const printed=new Set(w.log)
  function action(kind,node,payment){
    const a=site(w),before=a.sim.sugar,menu=atlas(w,node.id)
    assert.ok(has(menu,(kind==='steward'?'backBranch':kind)+':'+node.id),text(menu))
    const msg=order(w,kind,node.id)
    r.actions.push([at(w),msg])
    assert.equal(a.sim.sugar,before-payment)
  }
  function delegate(){
    const {index,fit}=kinMate(h.sim,n.id)
    assert.equal(site(w),h)
    const menu=atlas(w,n.id)
    assert.ok(has(menu,'found:'+index),text(menu))
    assert.ok(initial.detail.includes(fit.name))
    const {sugar,protein}=h.sim
    const msg=launch(w,n.id,index)
    assert.match(msg,/Queen in flight/)
    assert.deepEqual([h.sim.sugar,h.sim.protein],[sugar-10,protein-2])
    r.actions.push([at(w),fit.name,msg])
    r.lift=[stock(home.sim),stock(h.sim),home.owner]
  }
  if(['trade','both','alarm','receipt'].includes(choice))action('exchange',h,6)
  if(['contest','both','retry'].includes(choice))action('raid',g,5)
  if(choice==='back'){action('steward',h,0);delegate()}
  if(choice==='reunite')action('reunite',h,12)
  while(w.tick<2200*30){
    tick(w)
    if(choice==='reunite'&&h.owner==='us'&&!r.lift){
      assert.ok(has(atlas(w,h.id),'visit:house'))
      assert.ok(visit(w,h.id))
      delegate()
    }
    r.low=Math.min(home.sim.sugar,r.low)
    if(!r.arrival&&n.owner!=='wild'){
      r.arrival=[at(w),n.owner]
      if(n.sim){
        assert.equal(n.parent,h.id)
        r.daughter=[n.sim.lineage.generation,n.sim.lineage.family,n.sim.lineage.search||'classic']
      }
    }
    if(n.sim&&!r.first){
      const a=n.sim.ants.find(a=>!a.rival&&a.number===1)
      if(!r.pick&&a?.load)r.pick=[at(w),a.career.frame,a.load,n.sim.foods[a.source].name,a.source+1]
      if(a?.career.delivered)r.first=[at(w),a.number,stock(n.sim)]
    }
    if(w.tick%30)continue
    for(const e of w.log)if(!printed.has(e)){
      printed.add(e)
      if(/Willow Creek|received|turned back|Rose Garden|rejoined|workers returned/.test(e.text))
        r.events.push([Math.round(e.time),e.text])
    }
  }
  r.end=[home.owner,stock(home.sim),h.owner,stock(h.sim),n.owner,n.sim&&stock(n.sim)]
  console.log(JSON.stringify(r))
  return r
}
const checkpoints=signals()
let first
if(!process.argv.includes('--prepare'))for(const choice of choices.split(',')){
  const result=play(choice,checkpoints[choice]||checkpoints.warning)
  if(!result.daughter)continue
  assert.ok(result.pick&&result.first)
  first??=result
  assert.deepEqual(result.daughter,first.daughter)
  assert.deepEqual(result.pick.slice(1),first.pick.slice(1))
}
