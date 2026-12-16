// Run with node tests/opening-labor.js [sweet moth lean crossing dig].
// Fresh yard, default species, equal game clocks. Only issue player commands.
import {createGame,command,step} from '../src/sim.js'
import {initHistory,recordHistory} from '../src/history.js'
import {initLessons} from '../src/unlocks.js'
import {campaign,advance} from '../src/campaign.js'

const trials=['sweet','moth','lean','crossing','dig']
const round=t=>Number(t.toFixed(2))
const full=a=>a.task==='idle'&&a.reason.startsWith('Reserves full')
function colony(s,rival){
  const team=s.ants.filter(a=>a.rival===rival&&!a.visiting)
  const c=rival?s.rival:s
  return {workers:team.length,full:team.filter(full).length,sugar:c.sugar,protein:c.protein,
    delivered:c.stats.delivered,fed:c.stats.fed,tasks:team.map(a=>a.number+' '+a.task)}
}
function play(name){
  if(!trials.includes(name))throw new Error('Choose '+trials.join(', '))
  const mode=['lean','crossing'].includes(name)?name:'oak'
  const s=createGame(42,mode),w=campaign(s,'trail'),first=s.ants[0]
  initHistory(s)
  initLessons(s,w)
  const food=s.foods[name==='moth'?1:0],idle=new Map()
  const result={name,mode,food:food.name,deliveries:[],samples:[],longestAutoIdle:0,manualIdle:0}
  let dig=name==='dig'
  for(let i=0;i<=300*30&&!s.over;i++){
    const t=i/30
    if(t===5)command(s,{type:'move',x:food.x,y:food.y,scentId:food.id,repeat:true})
    if(dig&&first.career.delivered&&!first.load){
      command(s,{type:'dig',queue:true})
      dig=false
    }
    if(result.deliveries.length<s.stats.delivered)result.deliveries.push(round(t))
    if(s.stats.fed)result.firstMeal??=round(t)
    if(s.rooms)result.firstDig??=round(t)
    if(s.issued>=2)result.second??=round(t)
    if(t>=5)for(const a of s.ants){
      if(a.rival||a.visiting)continue
      if(a.task!=='idle'){idle.delete(a.id);continue}
      if(full(a))result.firstFull??=round(t)
      if(!idle.has(a.id))idle.set(a.id,t)
      const key=a.auto?'longestAutoIdle':'manualIdle'
      result[key]=Math.max(result[key],round(t-idle.get(a.id)))
    }
    if([120,180,240,300].includes(t))result.samples.push({t,ours:colony(s,false),red:colony(s,true)})
    if(i<300*30){
      step(s)
      recordHistory(s)
      advance(w,1/30)
    }
  }
  const haul=s.lastHaul
  if(haul)result.route={loads:haul.loads,ended:round(haul.time),reason:haul.reason}
  return result
}
for(const name of process.argv.length>2?process.argv.slice(2):trials)console.log(JSON.stringify(play(name)))
