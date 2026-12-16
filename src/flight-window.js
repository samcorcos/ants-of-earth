import {timeLeft,launchWindow} from './trip-time.js'
// The first contested settlement happens before summer ends. The Atlas
// already reveals queens in the air. Never inspect an unseen Red cache here.
import {site,blocked,adjacent,duration,cost} from './campaign.js'
import {atlasView} from './unlocks.js'
import {pantryTime} from './economy.js'

export function firstRace(w,view){
  if(!view.atlas||w.achieved?.flight||w.active!=='home'||w.journey||
    !w.trips.some(t=>t.kind==='red')||w.trips.some(t=>t.kind==='found')||
    w.nodes.some(n=>n.id!=='home'&&n.owner==='us'))return
  const map=atlasView(w,view)
  let race
  for(const t of map.trips){
    if(t.kind!=='red'||t.progress>=1)continue
    const n=site(w,t.to)
    if(!n||n.owner!=='wild'||!adjacent(w.active,n.id))continue
    const flight=duration(n),seconds=launchWindow(t,flight)
    // Favor an open choice. Once it closes, leave a short explanation
    // before making room for other announcements.
    if(timeLeft(t)<=flight-5)continue
    const lock=blocked(w,n)
    const priority=seconds&&!lock?0:seconds?1:2
    if(race&&(priority>race.priority||priority===race.priority&&seconds>=race.seconds))continue
    const s=site(w).sim,left=s.sugar-cost(n).sugar
    const stock=pantryTime({...s,sugar:left},s.ants.filter(a=>!a.rival&&!a.visiting).length)
    const warning=stock<90?' · ~'+stock+'s of sugar left at home':' · leave '+left+' sugar at home'
    const body=!seconds?'Too late for a '+flight+'s flight. Keep supplies for a contest.':
      lock?lock+' · launch in under '+seconds+'s':
      'Launch in under '+seconds+'s'+warning
    race={t,id:n.id,priority,seconds,ready:priority===0,
      title:n.name+' · Red lands in '+timeLeft(t)+'s',body}
  }
  return race
}

// Pace belongs to the viewer. It never changes a journey, spends pantry
// stock, pauses the colony, or changes the speed the player chose.
export function flightClock(){
  let skipped,active
  return {
    update(w,view,speed,visible,paused=false){
      const previous=active
      active=visible&&firstRace(w,view)||null
      if(active){
        active.slow=active.ready&&speed>1&&active.t!==skipped&&
          (!paused||!!previous?.slow&&previous.t===active.t)
        if(active.slow)active.title+=' · X resumes '+speed+'×'
      }
      return active
    },
    get destination(){return active?.id},
    pace(speed){return active?.slow?1:speed},
    resume(){
      if(!active?.slow)return false
      skipped=active.t
      active.slow=false
      return true
    }
  }
}
