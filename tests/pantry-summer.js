// node tests/pantry-summer.js [opening] [hold|garden|house]
// Identical inputs through 480 seconds, including a reload at 175.
// From there make at most one decision. Send the first standard founder
// when the atlas opens and stores permit it, or keep both resources.
import {play} from './empty-pantry.js'
import {site,launch,blocked,workers} from '../src/campaign.js'
import {tick,pack,restore} from './relay-yard.js'

for(const plan of process.argv[2]?[process.argv[2]]:['dig','dig-twice','teach','save-lesson','just-late']){
  const {w:opening,result}=play(42,'trail',plan)
  const snapshot=pack(opening)
  for(const destination of process.argv[3]?[process.argv[3]]:['hold','house','garden']){
    const w=restore(snapshot),s=site(w).sim
    const log={plan,destination,first:result.first,third:result.next}
    for(;w.tick<1800*30&&!s.over;){
      if(w.unlocked&&w.tick%30===0){
        log.atlas??=w.tick/30
        if(!log.sent&&destination!=='hold'&&!blocked(w,site(w,destination))){
          const count=w.trips.length
          launch(w,destination,0)
          if(w.trips.length===count+1)log.sent=[w.tick/30,s.sugar,s.protein]
        }
      }
      tick(w)
      if(s.issued>=3)log.third??=+(w.tick/30).toFixed(2)
      if(s.history.won)log.summer??=+(w.tick/30).toFixed(2)
    }
    log.end=+(w.tick/30).toFixed(2)
    log.neighbors=['house','garden'].map(id=>site(w,id).owner)
    log.ants=workers(s)
    log.owned=w.nodes.filter(n=>n.owner==='us'&&!n.sim.over).map(n=>[n.id,workers(n.sim),n.sim.stats.delivered,n.sim.stats.lost,n.sim.sugar])
    console.log(JSON.stringify(log))
  }
}
