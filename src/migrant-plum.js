import {trailPermit} from './border.js'
import {available} from './migration.js'

// The receiving nest can ask Oak to send workers without visiting.
// Check the real shortcut with the departing workers and their food removed.
// Visible marks alone do not count until a carrier reports them at home.
export function plumAfterMove(w,a,count){
  const s=a.sim,b=s.border
  if(a!==w.nodes[0]||a.owner!=='us'||s.over||!b?.view||b.done||b.ours?.strength!==3||
      !w.nodes.some(n=>n.id==='house'&&n.owner==='wild')||
      w.trips.some(t=>t.to==='house'&&(t.kind==='found'||t.kind==='red')))return
  const leaving=available(s).slice(0,count)
  if(leaving.length!==count)return
  const sim={...s,sugar:s.sugar-count,ants:s.ants.filter(b=>!leaving.includes(b))}
  const left=sim.ants.filter(b=>!b.rival).length
  const projected={...w,active:'home',nodes:[{...a,sim},...w.nodes.slice(1)]}
  if(trailPermit(projected)){
    if(left>=6)return
    return {open:true,brief:'Pantry via plum 3/3',detail:'Plum 3/3 still opens Pantry Lane'}
  }
  const need=[]
  if(left<4)need.push('4 workers')
  if(sim.sugar<10)need.push('10 sugar')
  if(sim.protein<2)need.push('2 protein')
  const wait=a.ready>w.time?'Queen in '+Math.ceil(a.ready-w.time)+'s':''
  const why=[need.length?'Needs '+need.join(' and '):'',wait].filter(Boolean).join('. ')
  if(why)return {open:false,brief:'Plum 3/3 · '+why,detail:'Plum 3/3 to Pantry Lane · '+why}
}
