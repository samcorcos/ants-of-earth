import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance,apply,createRegion,migrate,register,snapshot,RuleError} from '../server/region.js'
import {habitat} from '../server/habitat.js'
import {bank,channel,deck,floodAt,fruitSteps,riverSite,turn} from '../server/sunrise.js'
import {river,riverWidth} from '../src/locality.js'
import {deck as soloDeck,unsafe} from '../src/sunrise.js'
import {atRiver,ledgeAt,riverAdvice,riverPreview,seedForecast,seedHandoff,fordReturn} from '../src/frontier-sunrise.js'
import {lastLayer,nurseWatch} from '../src/frontier-laurel.js'

const go=(w,t)=>advance(w,t-w.tick)
const reload=w=>migrate(JSON.parse(JSON.stringify(w)))
const resident=(w,id=28)=>w.players[w.nodes[id-1].owner-1]
const local=w=>snapshot(w,resident(w),'home')
const field=w=>local(w).grounds.find(f=>f.id===27)
const post=w=>w.grounds[27].workers[1]
const act=(w,order,id=28)=>apply(w,resident(w,id),{type:'forage',to:id,ground:27,...order})
const move=(w,p,id)=>act(w,{action:'move',x:p.x,y:p.y},id)
const attack=(w,from,type='claim')=>apply(w,resident(w,from),{type,from,to:28})
const seed={x:712,y:205}
function open(t=0){
  const w=createRegion(42)
  go(w,t)
  for(const to of [28,27,32]){
    const p=register(w)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
    apply(w,p,{type:'found',to})
  }
  return w
}
function run(w,via,pause=0){
  if(via){
    move(w,turn)
    go(w,post(w).leg.end+pause)
    assert.equal(post(w).leg,null)
  }
  move(w,seed)
}

test('Ford shares the Willow river and the protected ledge but no private trail',()=>{
  const project=([x,y])=>({x:712+(x-2339)/5,y:150+(y-1112)/5})
  assert.deepEqual(channel,river.slice(27).map(project))
  assert.deepEqual(deck,soloDeck.map(({x,y})=>project([x,y])))
  assert.equal(bank*10,riverWidth(1))
  // The last three reaches west of the active cut can still spill
  // across it. Clipping the centerline too early leaves a dry notch.
  assert.ok(unsafe({x:1704,y:1887}))
  assert.equal(floodAt({x:585,y:305},{x:586,y:305},90,1),0)
  assert.equal(floodAt({x:583,y:305},{x:584,y:305},90,1),1)
  const w=open(),f=field(w)
  assert.ok(atRiver(f))
  assert.equal(atRiver({...f,region:'Fair Oaks'}),false)
  assert.equal(riverSite(w.nodes[25]),false)
  assert.match(riverPreview(w.nodes[27],51),/Low water/)
  assert.match(riverPreview(w.nodes[31],61),/stays dry/)
  assert.equal(riverPreview(w.nodes[26],51),'')
  assert.deepEqual(turn,{x:712,y:107})
  for(const width of [410,600,900]){
    const snap=q=>Math.round(900*Math.round(width*q/900)/width)
    assert.deepEqual(ledgeAt(f,snap(turn.x)+6,snap(turn.y)),turn)
    assert.equal(ledgeAt(f,snap(seed.x),snap(seed.y)),null)
  }
  // Check both approaches, small deviations from the ledge and a longer
  // cut across the mapped reach against the solo capsule test.
  for(const target of [f.gates[1],f.gates[3],turn,{x:721,y:105},{x:722,y:120},{x:610,y:206}]){
    const hit=floodAt(seed,target,62,8)
    let first=1
    for(let step=0;step<=3000;step++){
      const t=step/3000
      const x=2339+5*(seed.x+(target.x-seed.x)*t-712),y=1112+5*(seed.y+(target.y-seed.y)*t-150)
      if(unsafe({x,y})){first=t;break}
    }
    assert.ok(Math.abs(hit-first)<1/3000)
  }
})

test('an exact rise takes the seed on the same second in every cycle',()=>{
  const home={x:825,y:56}
  const start={x:898,y:178},end={x:60,y:218}
  const span=Math.ceil(Math.hypot(end.x-start.x,end.y-start.y)/34)
  assert.equal(span,25)
  for(const elapsed of [0,120,2880,86400,8640000]){
    assert.equal(floodAt(seed,home,elapsed+57,6),.5)
    assert.equal(Math.ceil(floodAt(start,end,elapsed+53,span)*span),7)
    for(let t=0;t<120;t++)assert.equal(floodAt(seed,home,elapsed+t,6),floodAt(seed,home,t,6))
  }
})

test('near either edge of the flood the clock at the loaded crossing decides, including after a reload',()=>{
  const f=field(open())
  for(const [start,lost] of [[50,false],[51,true],[57,true],[113,true],[114,false]]){
    const w=open(start-9)
    go(w,start)
    const [cut,bend]=seedForecast(f,start)
    assert.equal(!!cut.lost,lost)
    assert.equal(bend.seconds,13)
    const over=reload(w)
    run(w,false)
    go(w,start+5)
    assert.equal(post(w).load,3)
    const copy=reload(w)
    go(w,start+10)
    for(let t=start+6;t<=start+10;t++)go(copy,t)
    assert.deepEqual(reload(w),reload(copy))
    assert.equal(post(w).earned,lost?0:1)
    assert.equal(post(w).away,false)
    go(w,start+15)
    if(lost){
      assert.match(post(w).report,/Sunrise flood/)
      assert.throws(()=>act(w,{action:'teach'}),RuleError)
    }
    run(over,true,2)
    go(over,start+15)
    assert.deepEqual(post(over).route,[turn,seed])
    assert.equal(post(over).earned,1)
    assert.equal(resident(over).stock-resident(w).stock,lost?1:0)
  }
})

test('the same standing order repeats a safe bend, or repeats a dry shortcut into high water',()=>{
  for(const via of [false,true]){
    let w=open(34)
    go(w,43)
    run(w,via)
    go(w,via?56:53)
    act(w,{action:'teach'})
    go(w,90)
    assert.deepEqual(post(w).leg.to,via?turn:seed)
    w=reload(w)
    go(w,96)
    const rival=snapshot(w,resident(w,32),2).grounds.find(f=>f.id===27).workers[1]
    assert.equal(rival.load,3)
    assert.equal(rival.route,undefined)
    assert.equal(rival.report,undefined)
    go(w,105)
    assert.equal(post(w).earned,via?2:1)
    if(!via)assert.match(post(w).report,/Sunrise flood/)
    go(w,150)
    assert.equal(post(w).earned,via?3:2)
  }
})

test('taking the ledge costs Ford a dry defense and a race when high water is nearly over',()=>{
  const base=open()
  go(base,5)
  attack(base,27,'raid')
  go(base,15)
  attack(base,32)
  assert.deepEqual(local(base).routes.filter(r=>r.to===28).map(r=>r.arrival),[16,27])
  for(const mode of ['guard','direct','ledge']){
    const w=reload(base),id=resident(w).id
    if(mode!=='guard')run(w,mode==='ledge')
    go(w,27)
    assert.equal(w.nodes[27].owner===id,mode!=='ledge')
    assert.equal(w.players[id-1].stock,mode==='direct'?17:16)
  }
  for(const via of [false,true]){
    const w=open(105)
    go(w,114)
    move(w,via?turn:seed)
    go(w,115)
    move(w,seed,32)
    if(via){go(w,117);move(w,seed)}
    go(w,127)
    assert.equal(post(w).earned,via?0:1)
    assert.equal(w.grounds[27].workers[3].earned,via?1:0)
  }
})

test('after two real takeovers a seed brought over Sunrise saves five guards at Heron',()=>{
  const base=open(60)
  go(base,105);attack(base,27);attack(base,27)
  go(base,150);attack(base,27)
  go(base,161);attack(base,32);attack(base,32)
  go(base,173)
  assert.equal(resident(base),resident(base,32))
  assert.equal(base.nodes[27].ground.until,1980)
  for(const mode of ['direct','ledge','party']){
    const w=reload(base),p=resident(w)
    if(mode!=='party'){
      act(w,{action:'scatter',enabled:true})
      run(w,mode==='ledge',1)
    }
    go(w,180)
    if(mode==='party')apply(w,p,{type:'reseed',from:32,to:28})
    go(w,188)
    assert.equal(w.nodes[31].guard,mode==='party'?1:6)
    assert.equal(p.stock,mode==='party'?16:21)
    assert.equal(!!w.nodes[27].ground.sown,mode==='ledge')
    go(w,192)
    assert.equal(w.nodes[27].ground.until,mode==='direct'?1980:300)
    go(w,300)
    assert.equal(!!w.nodes[27].ground,mode==='direct')
  }
})

test('fruit routes suggested to residents and rivals avoid real river exposure and simulated stumps in all variants',()=>{
  const site={region:2,name:'Heron'}
  for(let j=0;j<16;j++){
    const land=habitat('roots-0-'+j)
    const turns=fruitSteps(site,land)
    assert.equal(fruitSteps({region:2,name:'Vine'},land),land.steps)
    for(const [i,g] of land.gates.entries()){
      const path=[g,turns[i],land.crops[0]].filter(Boolean)
      for(let k=1;k<path.length;k++){
        const a=path[k],b=path[k-1],x=b.x-a.x,y=b.y-a.y
        assert.equal(floodAt(a,b,60,8),1)
        for(const p of land.pools){
          const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)))
          assert.ok(Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)>p.r+6)
        }
      }
    }
  }
})

test('a loaded legacy leg keeps its old position and deadline, then the next pickup tests the water',()=>{
  const w=open(48)
  go(w,57);move(w,seed);go(w,63)
  // Exact complete in-flight leg from field-v7b with these same orders.
  post(w).leg={start:61,end:67,to:{x:825,y:56}}
  const old=reload(w)
  assert.equal(field(old).workers[1].x,749.6666666666666)
  go(old,67)
  assert.equal(post(old).earned,1)
  go(old,90);move(old,seed);go(old,100)
  assert.equal(post(old).earned,1)
  assert.match(post(old).report,/Sunrise flood/)
})

test('the visible ledge control sends only real turns, changes at arrival and warns about future shortcuts',()=>{
  const w=open(42)
  go(w,51)
  const b={},span={}
  const content={querySelector:()=>({querySelector:k=>k==='button'?b:span})}
  const show=()=>{
    const f=field(w)
    riverAdvice(content,{f,tick:w.tick,send:order=>act(w,order)},w.nodes[27],f.workers[1])
    return span.textContent
  }
  assert.match(show(),/Flood in 9s.*Straight loses.*Ledge 13s without a pause/)
  assert.equal(b.disabled,false)
  b.onclick()
  assert.deepEqual(post(w).leg.to,turn)
  assert.match(show(),/Ledge in 3s/)
  assert.equal(b.disabled,true)
  go(w,55)
  assert.match(show(),/At the ledge/)
  assert.equal(b.disabled,false)
  b.onclick()
  assert.deepEqual(post(w).leg.to,seed)
  go(w,65)
  assert.equal(post(w).earned,1)
  assert.match(show(),/East seed returns in/)
  go(w,114)
  assert.match(show(),/Low water in 6s.*Straight clears in 10s/)
  move(w,seed)
  go(w,124)
  assert.match(show(),/Teaching the shortcut risks/)
})

test('the experienced worker reaches high water too soon but wins a real seed race one second later',()=>{
  const base=open()
  move(base,seed)
  go(base,10)
  act(base,{action:'teach'})
  go(base,120)
  assert.equal(post(base).runs,1)
  const before=resident(base).stock,guards=base.nodes[27].guard
  const shade=reload(base)
  apply(shade,resident(shade),{type:'rear',to:28,source:'shade'})
  assert.equal(seedHandoff(field(shade),1,post(shade),shade.nodes[27].family.brood),'')
  apply(base,resident(base),{type:'rear',to:28,source:'sun'})
  assert.equal(resident(base).stock,before-8)
  assert.equal(base.nodes[27].guard,guards-2)
  const family=base.nodes[27].family
  assert.match(seedHandoff(field(base),1,post(base),family.brood),/Worker 1 reaches.*Worker 2’s later crossing/)
  assert.equal(seedHandoff(field(base),3,post(base),family.brood),'')
  const bent=(route,brood=family.brood)=>seedHandoff(field(base),1,{...post(base),route},brood)
  assert.match(bent([turn,seed]),/Worker 2 by 1s in Dry · tied in Wet/)
  assert.match(bent([turn,seed],{...family.brood,bias:-52}),/tied in Dry · Worker 2 by 1s in Wet/)
  assert.equal(bent([turn,seed],{...family.brood,bias:0}),'')
  assert.equal(bent([{...turn,x:turn.x+10},seed]),'')
  assert.equal(bent([turn,{...seed,x:188}]),'')
  for(const keep of [true,false]){
    const branch=reload(base)
    if(keep)act(branch,{action:'retain',generation:1,occupation:0,enabled:true})
    act(branch,{action:'home'})
    go(branch,180)
    assert.equal(branch.nodes[27].family.bias,52)
    // A pause moves the next leg into a different season. With this
    // daughter the extra second at the ledge can cost zero or two.
    if(!keep)for(const [start,immediate,paused] of [[236,13,13],[296,12,14]]){
      for(const pause of [0,1]){
        const w=reload(branch)
        go(w,start)
        const [,bend]=seedForecast(field(w),start,w.nodes[27].family.bias)
        assert.equal(bend.seconds,immediate)
        const before=post(w).trips,arrival=start+(pause?paused:immediate)
        run(w,true,pause)
        go(w,arrival-1)
        assert.equal(post(w).trips,before)
        go(w,arrival)
        assert.equal(post(w).trips,before+1)
      }
    }
    for(const [start,race] of [[233,false],[234,false],[234,true]]){
      const w=reload(branch)
      go(w,start)
      const prior=post(w).earned,f=field(w)
      const span={},guide={querySelector:k=>k==='button'?{}:span}
      riverAdvice({querySelector:()=>guide},{f,tick:w.tick},w.nodes[27],f.workers[1])
      const wet=keep&&start===233
      assert.match(span.textContent,wet?/Straight loses/:keep?/Straight clears in 10s/:/Straight clears in 11s/)
      move(w,seed)
      if(race)move(w,seed,32)
      assert.equal(post(w).leg.end,start+(keep?4:5))
      assert.equal(post(w).cohort?.generation??0,keep?0:1)
      go(w,start+12)
      assert.equal(post(w).earned-prior,wet||race&&!keep?0:1)
      if(wet)assert.match(post(w).report,/Sunrise flood/)
      if(race)assert.equal(w.grounds[27].workers[3].earned,keep?0:1)
    }
  }
})

test('the region keeps its NHD bends and the first order respects the selected gate and water state',async()=>{
  const {natomaMap,sunriseMap,firstCrossing}=await import('../src/frontier-water.js')
  const {lakeNatoma}=await import('../src/geography.js')
  assert.ok(natomaMap.includes(lakeNatoma))
  assert.match(natomaMap,/translate\(575 158\) scale\(35\) translate\(-563 -158.5\)/)
  const publicLine=sunriseMap.match(/points="([^"]+)"/)[1]
  const points=publicLine.split(' ').map(p=>p.split(',').map(Number))
  assert.equal(points.length,river.length)
  for(const [i,[x,y]] of points.entries()){
    assert.ok(Math.abs((x-608)/.24+2339-river[i][0])<.25)
    assert.ok(Math.abs((y-193)/.24+1112-river[i][1])<.25)
  }
  const w=open(42)
  go(w,51)
  const f=field(w),n=w.nodes[27],v={f,i:1,tick:w.tick}
  assert.match(firstCrossing(v,n),/Walk to the gold ledge/)
  assert.match(firstCrossing({...v,tick:114},n),/shortcut clears/)
  assert.equal(firstCrossing({...v,i:3},w.nodes[31]),undefined)
  run(w,false)
  assert.equal(firstCrossing({...v,f:field(w)},n),undefined)
  go(w,55)
  assert.match(firstCrossing({...v,tick:w.tick,f:field(w)},n),/home empty/)
  go(w,61)
  assert.match(firstCrossing({...v,tick:w.tick,f:field(w)},n),/seed is gone/)
  const p=register(w)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(w,p,{type:'yard',action})
  apply(w,p,{type:'found',to:15})
  const lake=snapshot(w,p,'home').grounds.find(g=>g.id===15)
  assert.match(firstCrossing({f:lake,i:0,tick:w.tick},w.nodes[14]),/gold point/)
  assert.equal(firstCrossing({f:lake,i:1,tick:w.tick},w.nodes[15]),undefined)
})

function leasedFord(){
  const base=createRegion(2654435761)
  for(const to of [2,13]){
    const player=register(base)
    for(const action of ['defend','defend','forage','nurse','nurse','nurse'])apply(base,player,{type:'yard',action})
    apply(base,player,{type:'found',to})
  }
  go(base,2670)
  const p=base.players[32],before=p.stock,offer=snapshot(base,p,'home').me.grants.find(o=>o.id===28)
  assert.ok(p.recovering&&offer)
  apply(base,p,{type:'resettle',to:28,host:offer.host,tenure:offer.tenure})
  assert.equal(p.stock,before-20)
  assert.equal(p.returnSite.until,2970)
  return {base,p,offer}
}

test('a worker at Ford can secure the sponsor truce or launch a washed shortcut before it expires',()=>{
  const {base,p,offer}=leasedFord()
  // Only the first route and subsequent owner decisions vary. No site,
  // prior loss, cache state, reassignment or sponsor attack is injected.
  for(const mode of ['leave','early','scatter','manual','turn','taught']){
    let w=reload(base)
    const taught=mode==='taught',turnNow=mode==='turn',early=mode==='early'
    run(w,taught,1)
    go(w,taught?2684:2680)
    act(w,{action:'teach'})
    if(mode==='leave'){
      const r=reload(w)
      go(r,2910)
      const s=local(r),site=s.nodes.find(n=>n.id===28),f=field(r),a=f.workers[1]
      const span={},button={},guide={querySelector:key=>key==='button'?button:span}
      const headsUp=(n=site,worker=a,me=s.me)=>{
        const report=riverAdvice({querySelector:()=>guide},{f,tick:s.tick,send:cmd=>act(r,cmd)},n,worker,me)
        assert.equal(report,undefined)
        return span.textContent
      }
      assert.match(headsUp(),/Flood in 30s.*East seed returns in 19s.*harvest in 30s.*shortcut risks the flood/)
      assert.doesNotMatch(headsUp({...site,guard:5}),/harvest in/)
      assert.doesNotMatch(headsUp({...site,family:{brood:{born:2939}}}),/harvest in/)
      assert.doesNotMatch(headsUp(site,{...a,duty:true}),/harvest in/)
      assert.doesNotMatch(headsUp(site,a,{...s.me,job:{from:28}}),/harvest in/)
      assert.doesNotMatch(headsUp(site,a,{...s.me,stock:75,pledge:5}),/harvest in/)
      headsUp()
      button.onclick()
      go(r,2913)
      act(r,{action:'scatter',enabled:true})
      go(r,2930)
      move(r,seed)
      go(r,2940)
      assert.equal(resident(r).returnSite.seeded,2940)
    }
    go(w,early?2930:2933)
    const a=post(w),f=field(w)
    assert.ok(a.auto&&!a.away&&f.crops[2].ready<=w.tick)
    assert.equal(a.runs,taught?5:3)
    const span={},button={},guide={querySelector:key=>key==='button'?button:span}
    const site=local(w).nodes.find(n=>n.id===28)
    const show=(n=site,worker=f.workers[1])=>riverAdvice({querySelector:()=>guide},{f,tick:w.tick,send:cmd=>act(w,cmd)},n,worker)
    const clue=show()
    assert.equal(a.report,'Waiting for fresh food.')
    assert.match(clue,/east seed is ready/)
    assert.equal(span.textContent.includes('before scattering'),!taught&&!early)
    if(mode==='scatter'){
      for(const n of [{...site,guard:5},{...site,ground:undefined},{...site,ground:{sown:true}}]){
        show(n)
        assert.doesNotMatch(span.textContent,/before scattering/)
      }
      assert.equal(show(site,{...a,report:'Defending the nest.'}),undefined)
      assert.equal(show(site,{...a,auto:false}),undefined)
      assert.doesNotMatch(span.textContent,/before scattering/)
    }
    if(turnNow){
      button.onclick()
      go(w,2936)
    }
    if(mode==='manual')move(w,seed)
    if(mode!=='leave')act(w,{action:'scatter',enabled:true})
    if(turnNow){go(w,2939);move(w,seed)}
    if(mode==='scatter')assert.deepEqual(a.leg.to,seed)
    go(w,2944)
    if(turnNow)assert.deepEqual(a.leg.to,turn)
    w=reload(w)
    go(w,2949)
    const player=w.players[p.id-1],secured=early||turnNow||taught
    assert.equal(player.returnSite.seeded,early?2940:taught?2946:turnNow?2949:undefined)
    assert.equal(player.returnSite.until,secured?89070:2970)
    if(!secured)assert.match(post(w).report,/Sunrise flood/)
    const mark=player.milestones?.seed
    if(mode==='leave')assert.equal(mark,undefined)
    else if(!secured){
      assert.deepEqual([mark.tick,mark.region,mark.site],[2940,2,28])
      assert.match(mark.text,/Ford · Worker 1 lost a planting seed to the Sunrise flood/)
      assert.match(mark.text,mode==='manual'?/straight crossing/:/taught trail/)
      assert.ok(mark.text.includes(offer.partner+' had 30s left'))
    }
    if(turnNow){
      // Planting saved the lease. A later paid delivery on the new
      // route is what allows rearing after a player changed the path.
      const r=reload(w)
      go(r,3450)
      const choice=()=>{
        const state=local(r),f=field(r)
        return fordReturn(state,state.nodes.find(n=>n.id===28),f,f.workers[1])
      }
      const rear=()=>apply(r,resident(r),{type:'rear',to:28,source:'sun'})
      assert.match(choice(),/Teach the ledge/)
      assert.throws(rear,/automatic delivery/)
      act(r,{action:'teach'})
      go(r,3462)
      assert.throws(rear,/automatic delivery/)
      go(r,3463)
      assert.equal(choice(),undefined)
      const stock=resident(r).stock,guard=r.nodes[27].guard
      rear()
      assert.equal(resident(r).stock,stock-8)
      assert.equal(r.nodes[27].guard,guard-2)
      assert.equal(r.nodes[27].family.brood.born,3525)
      act(w,{action:'teach'})
    }
    go(w,3100)
    const claims=local(w).routes.filter(r=>r.to===28&&r.type==='claim'&&r.owner===offer.host)
    assert.deepEqual(claims.map(r=>r.arrival),secured?[]:[3101,3101])
    go(w,3101)
    assert.equal(w.nodes[27].owner,secured?p.id:offer.host)
    assert.equal(w.nodes[27].yield,secured?2:1)
    assert.deepEqual(player.home,p.home)
    if(!secured&&mark){
      const after=reload(w)
      const own=snapshot(after,after.players[p.id-1],2)
      assert.deepEqual(own.me.milestones.seed,mark)
      for(const other of [after.players[offer.host-1],after.players[33]]){
        const seen=snapshot(after,other,2)
        assert.equal(seen.nodes.find(n=>n.id===28).owner,offer.host)
        assert.equal(JSON.stringify(seen).includes(mark.text),false)
      }
    }
  }
})

test('the sponsor loss names the actual carrier and the next viable planting replaces it',()=>{
  const {base,p}=leasedFord()
  const retry=reload(base)
  go(retry,2700)
  act(retry,{action:'scatter',enabled:true})
  move(retry,seed)
  go(retry,2715)
  assert.match(resident(retry).milestones.seed.text,/Sunrise flood/)
  go(retry,2746)
  run(retry,true,1)
  go(retry,2760)
  assert.equal(resident(retry).returnSite.seeded,2760)
  assert.match(resident(retry).milestones.seed.text,/viable seed/)
  const report=()=>{
    const f=field(retry)
    return riverAdvice({querySelector:()=>({querySelector:()=>({})})},{f,tick:retry.tick},retry.nodes[27],f.workers[1])
  }
  assert.equal(report(),undefined)
  go(retry,2820)
  assert.match(report(),/Forage here has recovered/)

  run(base,false)
  go(base,2680)
  act(base,{action:'teach'})
  go(base,2790)
  apply(base,p,{type:'rear',to:28,source:'mixed'})
  for(const keep of [true,false]){
    const r=reload(base)
    if(keep)act(r,{action:'retain',generation:1,occupation:base.nodes[27].occupation,enabled:true})
    go(r,2933)
    assert.equal(r.nodes[27].family.generation,1)
    act(r,{action:'scatter',enabled:true})
    go(r,2937)
    assert.equal(post(r).cohort?.generation??0,keep?0:1)
    const w=reload(r)
    go(w,2949)
    const event=resident(w).milestones.seed
    assert.ok(event.text.includes('Worker '+(keep?1:2)+' lost a planting seed'))
    assert.equal(event.tick,2940)
  }
})

test('a scout hint needs a visible route and time for a first paid return before contact',()=>{
  // Compare just the visible signals. The full server journeys and
  // successful scout are exercised in tests/ford-lease.js --return.
  const f=field(open())
  const n={id:28,name:'Ford',links:[9],guard:12,readyAt:0},from={id:9,owner:3,name:'Willow bend'}
  const a={runs:3,route:[turn,seed],auto:true,report:'Pantry full. Waiting at the nest.'}
  const me={id:33,stock:80,returnSite:{seeded:2949,site:28},food:{gross:3,demand:3}}
  const s={tick:89085,nodes:[from,n],routes:[],me}
  const raid={type:'raid',from:9,to:28,owner:3,arrival:89129}
  const cue=(p={},r=raid)=>fordReturn({...s,...p},n,f,a,r)
  assert.match(cue(),/scout to Willow bend/)
  assert.match(cue({tick:89114}),/scout to Willow bend/)
  assert.match(cue({tick:89115}),/attack is due by her next departure/)
  assert.match(cue({tick:89115,me:{...me,stock:79}}),/attack is due by her next departure/)
  assert.match(cue({},{...raid,arrival:89108}),/still be out/)
  assert.match(cue({},null),/make room/)
  assert.match(cue({nodes:[n]}),/make room/)
  assert.match(cue({me:{...me,watch:{to:9}}}),/make room/)
  assert.match(cue({routes:[{owner:33,type:'watch'}]}),/make room/)
  assert.match(cue({me:{...me,food:{gross:3,demand:2}}}),/make room/)
  assert.equal(cue({me:{...me,returnSite:null}}),undefined)
  assert.equal(fordReturn(s,n,f,{...a,route:[seed]},raid),undefined)
  assert.equal(fordReturn(s,n,f,{...a,duty:true},raid),undefined)
  assert.equal(fordReturn(s,n,f,{...a,away:true},raid),undefined)
  const crops=f.crops.with(2,{...f.crops[2],ready:89096})
  assert.match(fordReturn({...s,me:{...me,stock:68}},n,{...f,crops},a,raid),/East seed in 11s/)
})

test('Laurel can retry on its west bank after a missed pickup while the seed is still available',()=>{
  const w=open(),f=field(w),n={name:'Laurel',guard:4,ground:{base:3}}
  const a={report:'Another worker got there first.',scatter:true}
  const show=(site={},worker={},west={},ready=30)=>{
    const crops=[f.crops[0],{...f.crops[1],ready:0,...west},{...f.crops[2],ready}]
    return riverAdvice({querySelector:()=>null},{f:{...f,crops},tick:20},{...n,...site},{...a,...worker})
  }
  assert.match(show(),/west seed is ready/)
  for(const site of [{guard:1},{name:'Brook'},{ground:null},{ground:{sown:true}}])assert.equal(show(site),undefined)
  for(const worker of [{away:true},{scatter:false},{auto:true},{report:'Guard duty.'}])assert.equal(show({},worker),undefined)
  assert.equal(show({},{},{until:42}),undefined)
  assert.equal(show({},{},{ready:21}),undefined)
  assert.equal(show({},{},{},20),undefined)
  assert.match(show({},{report:'Viable seed scattered. Waiting for water.'}),/Another layer/)
})

test('the last planting hint reads only eligible visible ranks, a real seed and its current leg',()=>{
  const n={id:27,region:2,name:'Laurel',owner:34,yield:2,guard:11,ground:{base:3,until:132660},links:[10,26,28,31]}
  const f=field(open()),gate=f.gates[0]
  const me={id:34,stock:80,policy:'guard'}
  const root={id:10,name:'Root bridge',owner:3,guard:10}
  const s={me,tick:89480,players:[{id:3,ai:true},{id:33}],deals:[],nodes:[root,
    {id:28,name:'Ford',owner:33,guard:12},{id:31,name:'Brook',owner:2,guard:12}]}
  const a={load:2,returning:true,away:true,scatter:true,leg:{to:gate,end:89485}}
  const check=(worker={},state={},site={})=>lastLayer({...s,...state},{...n,...site},f,{...a,...worker})
  assert.match(check(),/Root bridge 10. She unloads in 5s/)
  assert.doesNotMatch(check(),/Brook|Ford/)
  assert.match(check({scatter:false}),/Scattering off/)
  assert.equal(check({scatter:false},{me:{...me,stock:79}}),undefined)
  for(const worker of [{load:1},{ration:true},{leg:{to:gate,blocked:true}},{leg:{to:turn}}])
    assert.equal(check(worker),undefined)
  for(const state of [{nodes:[]},{nodes:[{...root,guard:5}]},{players:[]},
    {deals:[{to:3,from:34,accepted:true}]},{me:{...me,returnSite:{host:3,until:89482}}}])
    assert.equal(check({},state),undefined)
  for(const site of [{id:31},{owner:3},{yield:1},{ground:{base:3,sown:true}},
    {ground:{base:3,pending:true}},{ground:{base:3,until:89500}}])
    assert.equal(check({},{},site),undefined)
  const pending={auto:true,scatter:true,route:[f.crops[1]]}
  assert.match(lastLayer(s,n,f,pending),/Yield 2 → 3/)
  for(const action of [{auto:false},{duty:true},{route:[f.crops[0]]},{retry:89489}])
    assert.equal(lastLayer(s,n,f,{...pending,...action}),undefined)
})

test('a worker at home can point to an affordable nurse defense under visible pressure',()=>{
  const f=field(open()),site={name:'Laurel',owner:34,guard:10,yield:3,id:27,readyAt:89000}
  const raids=[31,10].map(from=>({from,owner:2,to:27,type:'raid'}))
  const player={id:34,policy:'guard',stock:29},a={runs:3,report:'Returning to guard duty.'}
  const hint=(me={},n={},worker={},visible=raids)=>nurseWatch(
    {me:{...player,...me},tick:89850,deals:[]},{...site,...n},f,{...a,...worker},visible)
  assert.match(hint(),/2 raids.*Call nurses for 12 stock/)
  assert.match(hint({},{},{auto:true,report:'Defending the nest. Five guards must stay.'}),/2 raids/)
  for(const me of [{duty:{to:27}},{policy:'harvest'},{stock:28},{dutyReady:89851}])
    assert.equal(hint(me),undefined)
  assert.equal(hint({},{},{away:true}),undefined)
  assert.equal(hint({},{},{report:'Another worker got there first.'}),undefined)
  assert.equal(hint({},{},{},[raids[0]]),undefined)
  assert.match(hint({},{siegeUntil:89888,guard:8},{},[raids[0]]),/Under siege/)
})
