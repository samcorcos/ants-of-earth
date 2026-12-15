// A practice belongs to the player's network. Genes, founding stock and
// worker histories continue to belong to the local population.
import * as wood from './wood-path.js'
import * as fungus from './fungus-path.js'
import * as seed from './seed-path.js'
import * as trail from './trail-path.js'

const schools={guard:wood,fungus,seed,trail}
const local=n=>n.owner==='us'&&n.sim&&!n.sim.over
const known=w=>schools[w.species]?.paths||[]
const selected=w=>known(w).find(x=>x.id===w.path?.id)
const established=w=>w.nodes.some(n=>local(n)&&n.sim.ants.filter(a=>!a.rival&&!a.visiting).length>=2)
function update(w){
  const p=w.path
  for(const n of w.nodes){
    const s=n.sim
    if(!s)continue
    if(p&&local(n)&&s.lineage?.species===w.species){
      s.pathId=p.id
      s.pathStarted=p.started
      s.pathEarned=p.completed!=null
    }else if(s.pathId){
      delete s.pathId
      delete s.pathStarted
      delete s.pathEarned
    }
  }
}
export function choosePath(w,id){
  if(w.path?.completed!=null)return 'Your colonies already share a practice'
  if(id==='leave'){
    delete w.path
    update(w)
    return 'Training stopped'
  }
  const branch=known(w).find(x=>x.id===id)
  if(!branch)return 'Choose a practice for this species'
  if(!established(w))return 'Raise a second worker first'
  if(w.path?.id===id)return branch.title
  // Several changes can happen while the mission panel pauses the clock.
  w.lastTraining=Math.max(w.time,(w.lastTraining??-1)+.000001)
  w.path={id,started:w.lastTraining}
  update(w)
  return branch.title+' · practice begun'
}
export function stepPaths(w,log){
  const p=w.path
  if(!p||!selected(w))return
  update(w)
  const done=p.completed!=null
  schools[w.species].stepPath(w,p)
  if(!done&&p.completed!=null){
    update(w)
    log(w,'Practice learned · '+selected(w).title,w.active)
  }
}

const optional=w=>w.qualified&&w.achieved.legacy&&!w.achieved.practice
export function practiceGoal(w){
  if(optional(w))return
  const current=selected(w)
  return current&&['practice','Learn '+current.title,w.path.completed!=null]
}

export function pathsHTML(w,title,play){
  const locked=!w.path&&!established(w)
  const current=selected(w),done=w.path?.completed!=null
  const choices=known(w).filter(x=>!done||x===current)
  const detail=current?schools[w.species].describePath(w,w.path):''
  return '<section class="practices"><small>'+(optional(w)?'OPTIONAL PRACTICE':'CHAPTER 8')+' · '+(done?'LEARNED':current?'IN TRAINING':'SPECIALIZE')+'</small>'+
    '<h3>'+(current?current.title:locked?'A second worker unlocks training':w.qualified?'What will your workers learn?':'Or teach one practice to every nest')+'</h3>'+
    (detail?'<p class="practice-progress">'+detail+'</p>':'')+
    '<div class="practices-grid">'+choices.map(x=>
      '<article'+(x===current?' class="training"':'')+'><small>Helps with '+title(w.species,x.ending)+'</small>'+
      (done?'':'<b>'+x.title+'</b><p>'+x.goal+'</p>')+
      '<p><strong>Once learned</strong> · '+x.reward+'</p>'+
      (x===current?(play&&!done?'<button class="primary" data-act="'+play[0]+'">'+play[1]+' →</button>':''):
        locked?'':'<button data-act="path:'+x.id+'">'+(current?'Switch to ':'Learn ')+x.title+'</button>')+'</article>'
    ).join('')+'</div>'+
    (done?'<p>All your nests share this practice. Either ending is still open.</p>':
      '<p>'+(w.qualified?'Training is optional.':'Training replaces chapter 8.')+' Switching resets progress. Learned practices are permanent. Either finale remains open.</p>'+
      (current?'<button data-act="path:leave">Stop training</button>':''))+'</section>'
}
