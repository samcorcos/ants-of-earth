// One commitment on a particular egg or larva. A second meal comes out of
// ordinary stores only when a nurse reaches her. No persistent breeding order.
export function nutrition(s,key){
  if(s.over||s.lineage?.species!=='fungus')return 'Only leafcutters can plan a second meal here'
  const pending=s.brood.find(b=>b.extra)
  if(key==='ordinary'){
    if(!pending)return 'No extra meal planned'
    delete pending.extra
    if(pending.nurses?.length){
      pending.stage='pupa'
      pending.progress=0
      s.stats.fed++
      s.larvae--
      s.pupae++
    }
    return 'One meal per larva'
  }
  if(pending)return 'Already raising a large sister'
  const b=s.brood.find(b=>b.stage==='larva')||s.brood.find(b=>b.stage==='egg')
  if(!b||key!=='large')return 'Wait for an egg or hungry larva'
  b.extra=true
  return 'Feed the marked larva twice'
}
// Career counts portions served. Colony history counts completed larvae.
export function meal(c,a,b){
  if(!a.rival)(b.nurses??=[]).push({number:a.number,hand:!a.auto})
  if(b.extra&&b.nurses?.length===1)return 'First meal · feed again for a large sister'
  c.stats.fed++
  b.stage=b.extra?'growing':'pupa'
  b.progress=0
  if(b.extra){
    delete b.extra
    b.major=true
    return 'Second meal · 45s of larval growth before pupation'
  }
  return 'Larva fed · pupation begins'
}
export function rememberMeal(a,b){
  if(!b.nurses)return
  a.career.nurses=b.nurses
  if(b.major)a.career.frame={...a.career.frame,raised:true,size:1}
}

export function fedBy(record){
  if(!record?.nurses?.length)return ''
  const ids=[...new Set(record.nurses.map(n=>String(n.number).padStart(2,'0')))]
  return 'Fed by '+(ids.length===1?'Worker ':'Workers ')+ids.join(' & ')
}

export function nurseryHTML(s,row){
  const marked=s.brood.find(b=>b.extra)
  const hungry=s.brood.find(b=>b.stage==='larva')
  const option=s.lineage?.species==='fungus'&&(hungry||s.brood.some(b=>b.stage==='egg'))
  const list=s.brood.map(b=>{
    const title=b.major?(b.stage==='growing'?'Growing larva':'Large pupa'):
      b.stage==='egg'?'Egg':b.stage==='pupa'?'Pupa':'Larva'
    const remaining=Math.ceil((1-b.progress)*(b.stage==='egg'?55:b.stage==='growing'?45:240))
    const next=b.stage==='egg'?' to hatch':b.stage==='growing'?' to pupate':' to emerge'
    const label=b.stage==='larva'?(b.nurses?.length?'1 more meal':b.extra?'2 meals':'Needs protein'):remaining+'s'+next
    return row(title+(b.extra?' · extra meal':'')+(b.nurses?.length?'<br>'+fedBy(b):''),label)
  }).join('')
  return '<h2>Nursery</h2>'+list+
    (hungry&&s.protein?'<button data-act="feed">Feed '+(marked===hungry&&marked.nurses?.length?'again':'a larva')+' · 1 protein</button>':'')+
    (option?'<p>In leafcutters, larval nutrition helps determine worker size. Here a second meal adds 45s of growth. A large sister lifts beetles alone but needs 22% more sugar.</p>'+
      (marked?'<p>'+(marked.nurses?.length?'One meal served. Keep it at one to pupate now.':'Auto or Feed will serve both meals as protein arrives.')+'</p><button data-act="nutrition:ordinary">Keep to one meal</button>':
      '<button data-act="nutrition:large">Raise a large sister · 2 meals</button><p>The same two protein could feed two larvae. A second meal changes her size, never her genes.</p>'):
    '<p>Larvae need protein. Pupae develop without eating.</p>')
}
