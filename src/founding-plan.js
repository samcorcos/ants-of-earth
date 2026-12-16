// The browser may recommend a charter based on the current campaign. The
// server receives only ordinary legal moves and the explicitly selected
// charter. Never submit a colony, its address, identifiers or event log.
const kinds={trail:'Pavement ant',guard:'Red wood ant',seed:'Red harvester',fungus:'Leafcutter'}
export function veterans(w){
  const s=w?.nodes.find(n=>n.id==='home')?.sim
  if(!s?.history?.won||s.over||!Object.hasOwn(kinds,w.species))return null
  return {species:w.species,label:kinds[w.species]}
}
const scripts={
  trail:['forage','defend','defend','nurse','nurse','nurse'],
  guard:['defend','defend','nurse','forage','nurse','nurse'],
  seed:['defend','forage','defend','nurse','nurse','nurse'],
  fungus:['nurse','defend','defend','forage','nurse','nurse']
}
const verbs={forage:'Forage',defend:'Defend',nurse:'Nurse'}
export function mentorHTML(mentor,s,button,following){
  if(!mentor)return ''
  const charter=s.me.charters?.find(c=>c.species===mentor.species)
  if(!charter)return ''
  const steps=scripts[mentor.species]
  if(following)return '<p>Checking six nursery actions and the charter.</p>'
  if(s.me.home.turn)return ''
  return '<section class="f-report"><small>FROM YOUR SUMMER SURVIVORS</small><h3>'+mentor.label+' · '+charter.title+'</h3>'+
    '<p>'+charter.hint+'</p><p>'+steps.map(x=>verbs[x]).join(' → ')+'</p>'+
    button('mentor','Delegate all six turns and choose this charter')+
    '<p>The shared server checks each order. Only these six moves and the charter go to the server. Your workers, stores and location stay private. You choose where to land.</p></section>'
}
// Receipt order, guard count and stores must match. If another tab changes
// a turn, stop recommending instead of spending blindly.
export function firstLesson(mentor,me){
  if(!nextLesson(mentor,me,0))return null
  return {type:'lesson',actions:[...scripts[mentor.species]],species:mentor.species,key:me.orderKey}
}
export function nextLesson(mentor,me,turn){
  if(!mentor||!Object.hasOwn(scripts,mentor.species)||turn<0||turn>6||!me?.orderKey)return null
  if(turn===6)return me.qualified?{type:'charter',species:mentor.species,key:me.orderKey}:null
  if(me.qualified||me.home?.turn!==turn)return null
  let sugar=5,brood=0,guards=0
  for(const step of scripts[mentor.species].slice(0,turn)){
    if(step==='forage')sugar+=3
    else if(step==='nurse'){brood++;sugar-=2}
    else{guards++;sugar--}
  }
  if(me.home.sugar!==sugar||me.home.brood!==brood||me.home.guards!==guards)return null
  return {type:'yard',action:scripts[mentor.species][turn],key:me.orderKey}
}
