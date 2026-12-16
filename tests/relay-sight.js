// node tests/relay-sight.js [oak-820.json oak-860.json]
// A geometric check, separate from launching a crew. Neighboring candidate
// turns and repeated views of a single worker are correlated observations.
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {visit,site} from '../src/campaign.js'
import {dist,passable} from '../src/terrain.js'
import {redNearCache} from '../src/satellite.js'
import {opening,restore,tick} from './relay-yard.js'

const save=name=>gunzipSync(readFileSync(new URL(name,import.meta.url)))
function audit(name,raw,nest,food,times){
  const w=restore(raw)
  visit(w,nest)
  const s=site(w).sim,f=s.foods[food],rows=[]
  let views=0
  for(let i=0;i<=times.at(-1)+90;i++){
    if(i)tick(w)
    // Count a visit before or on the pickup tick only. Keep tracking the
    // same workers even if a different one arrives out of the fog later.
    for(const row of rows)if(!row.hit&&i<=row.until){
      if(row.ants.some(a=>dist(a,row.point)<40))row.hit=true
      row.ants=row.ants.filter(a=>!a.load&&!a.inside)
    }
    if(!times.includes(i)||!f.seen||!f.taught||!f.amount)continue
    const ants=s.ants.filter(a=>a.rival&&a.visible&&!a.visiting&&!a.inside&&a.moving&&!a.load)
    if(!ants.length)continue
    views++
    for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){
      const p={x:Math.round(f.x)+40*x,y:Math.round(f.y)+40*y}
      if(!x&&!y||dist(passable(s,p),p)>=1)continue
      const {distance,approaching}=redNearCache(s,p,f)
      if(distance<110)continue // Already warned because of current support.
      // Ignore the known fruit as a possible stop for this comparison.
      const projection=redNearCache(s,p,p).approaching
      rows.push({point:p,ants,until:i+90,hit:false,
        radius:ants.some(a=>dist(a,p)<=210),projection,approaching})
    }
  }
  const count=key=>({
    right:rows.filter(r=>r[key]&&r.hit).length,
    falseAlarms:rows.filter(r=>r[key]&&!r.hit).length,
    missed:rows.filter(r=>!r[key]&&r.hit).length
  })
  console.log(JSON.stringify({name,views,positions:rows.length,visits:rows.filter(r=>r.hit).length,
    radius:count('radius'),heading:count('projection'),fruit:count('approaching')}))
}
audit('Plum 9',save('../src/turns/crop.json.gz'),'home',8,[0,24,45,70,100])
audit('Oak 820',process.argv[2]?readFileSync(process.argv[2]):opening(820),'home',17,[0,30,60,100])
audit('Oak 860',process.argv[3]?readFileSync(process.argv[3]):opening(860),'home',17,[0,45,100])
// Check other sites after fixing the rule on the first three runs.
audit('Willow Creek',save('../src/turns/rose.json.gz'),'creek',17,[0,30,60,100])
audit('Fungus garden',save('fixtures/saves/cultivar-v6.json.gz'),'home',0,[0,30,60,100])
