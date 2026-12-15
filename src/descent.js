// Four independent, biallelic loci. Each integer is one haploid chromosome
// set. Founders and sisters carry two sets, drones pass on their single set.
const ancestral={queen:[5,10],sires:[3,12,6,9]}
const copyCount=Array.from({length:16},(_,i)=>i.toString(2).replaceAll('0','').length)
const choices={
  light:['Light sires','Favor lower upkeep'],
  strong:['Heavy sires','Favor solo lifts'],
  many:['Three sires','Keep more variation'],
  scout:['Search tendency','Favor a different search pattern']
}
function draw(seed){
  let x=seed|0
  return n=>{
    x=(x+0x9e3779b9)|0
    let y=Math.imul(x^(x>>>16),0x21f0aaad)
    y=Math.imul(y^(y>>>15),0x735a2d97)
    return Math.floor(((y^(y>>>15))>>>0)/4294967296*n)
  }
}
function segregate([a,b],rng){
  const mask=rng(16)
  return (a&mask)|(b&~mask)
}
function daughter(family,rng){
  return [segregate(family.queen,rng),family.sires[rng(family.sires.length)]]
}
export function varying({queen,sires}){
  return copyCount[[...queen,...sires].reduce((mask,h)=>mask|(h^queen[0]),0)]
}

export function nextFamilySeed(s){
  return (Math.imul(s.seed+1,0x27d4eb2d)+Math.imul((s.queensSent||0)+1,0x9e3779b9))>>>0
}

// Scouting is a modeled family tendency independent of the four size loci.
// The same queen always meets the same alternative. No route data is copied.
const scouting={
  classic:['Roam','Short loops can miss distant food.'],
  fan:['Fan out','Seek fresh ground. Revisit old patches later.'],
  return:['Retrace','Revisit productive directions. New patches may go unseen.']
}
function alternative(parent,seed){
  if(parent.speciated||parent.corridor===false)return
  const family=parent.search||'classic'
  return Object.keys(scouting).filter(id=>id!==family)[(seed>>>8)&1]
}
export function scoutOffer(s){
  const key=alternative(s.lineage,nextFamilySeed(s))
  const from=(scouting[s.lineage.search]||scouting.classic)[0]
  return key?{label:from+' → '+scouting[key][0],detail:scouting[key][1]}:
    {label:'Isolated · '+from,detail:'Local mates only. Choose another investment.',closed:true}
}
export const scoutNote='Choose scouting instead of targeting size. One sire keeps the free size odds. This model lets you select a tendency that real mating can’t guarantee. Sisters learn food locations locally. Orders override their preference.'

export function foundFamily(parent,child,seed){
  const origin=parent.family??ancestral
  const rng=draw(seed^0xb187ec07)
  const queen=daughter(origin,rng)
  let choice=parent.investment
  if(choice==='scout'){
    const tendency=alternative(parent,seed)
    if(tendency)child.search=tendency
    else choice='single'
  }
  const local=parent.speciated||parent.corridor===false
  // Same flight, same queen and candidate pool regardless of investment.
  // In isolation, males draw only from variants still present in the branch.
  const pool=Array.from({length:12},()=>local?segregate(daughter(origin,rng),rng):rng(16))
  const sires=pool.slice(0,1)
  if(choice==='many'){
    pool.shift()
    while(sires.length<3){
      const score=h=>varying({queen,sires:[...sires,h]})*2+Number(!sires.includes(h))
      const winner=pool.reduce((a,b)=>score(b)>score(a)?b:a)
      sires.push(...pool.splice(pool.indexOf(winner),1))
    }
  }else if(choice==='light'||choice==='strong'){
    const sign=choice==='light'?-1:1
    sires[0]=pool.reduce((a,b)=>sign*(copyCount[b]-copyCount[a])>0?b:a)
  }
  child.family={queen,sires,choice:choice||'single',local,before:varying(origin)}
  const record=child.history.at(-1)
  if(record)record.family=child.family
}

function frameSize(maternal,paternal){
  const dose=copyCount[maternal]+copyCount[paternal]
  return dose>=6?1:dose<=2?-1:0
}

// Enumerate independent maternal assortment, weighting sires equally as
// daughter() does. Never draw from the simulation or reveal a future worker.
export function broodOdds({queen,sires}){
  let small=0,large=0
  for(const sire of sires)for(let mask=0;mask<16;mask++){
    const size=frameSize(segregate(queen,()=>mask),sire)
    if(size<0)small++
    if(size>0)large++
  }
  const total=16*sires.length
  return {small:small/total,large:large/total,adjustment:22*(large-small)/total}
}

// Sons arise from unfertilized eggs. No paternal copy is sampled.
export function son(queen,seed){
  return segregate(queen,draw(seed))
}
export function hatchFrame(s,a,family=s.lineage?.family){
  if(!family||a.rival||a.career.frame)return
  const genes=daughter(family,draw(s.seed^Math.imul(a.number,0x495f7a3)))
  a.career.frame={genes,size:frameSize(...genes)}
}
export function strong(a){return a.career?.frame?.size===1}
export function carryPace(a){return a.career?.frame?.size===-1 ? .78 : 1}
export const frameLoad=size=>size*.22
export function frameCost(workers=[]){
  let diff=0
  for(const a of workers)if(!a.rival&&!a.visiting)diff+=a.career?.frame?.size||0
  return frameLoad(diff)
}

export function matingOrder(s,action){
  const key=action.slice(5),l=s.lineage
  if(!l||s.over||!Object.hasOwn(choices,key))return 'Choose a mating flight'
  if(key==='scout'&&scoutOffer(s).closed)return 'Isolated · only local mates'
  if(!l.investment){
    if(s.ants.filter(a=>!a.rival).length<6)return 'Raise six workers before investing'
    if(s.protein<2)return 'Stock two protein for the flight'
    s.protein-=2
  }
  l.investment=key
  return (key==='scout'?scoutOffer(s).label:choices[key][0])+' · next flight funded'
}

const code=h=>h.toString(2).padStart(4,'0')
function flightNote(f){
  return (choices[f.choice]?.[0]||'One sire')+' · '+(f.local?'local':'open')+' · variable loci '+f.before+' → '+varying(f)+'/4'
}
export function familyHTML(s){
  const l=s.lineage,f=l?.family
  if(!l)return ''
  const workers=s.ants?.filter(a=>!a.rival)??[]
  const paid=l.investment
  if(!f&&!paid&&workers.length<6)return ''
  const list=size=>workers.filter(a=>a.career?.frame?.size===size).map(a=>'#'+a.number).join(', ')||'none'
  const samples=workers.filter(a=>a.career?.frame?.genes).map(a=>'#'+a.number+' · '+a.career.frame.genes.map(code).join(' / ')).join('<br>')
  const offer=scoutOffer(s)
  const buttons=Object.entries(choices).map(([id,[title,detail]])=>{
    const scout=id==='scout'
    const disabled=(scout&&offer.closed)||(!paid&&(workers.length<6||s.protein<2))
    return '<button data-act="lineage:mate-'+id+'" aria-pressed="'+(id===paid)+'" '+(disabled?'disabled':'')+'>'+
      '<b>'+(scout?offer.label:title)+'</b><span>'+(scout?offer.detail:detail)+'</span></button>'
  })
  const history=l.history.filter(h=>h.family).map(h=>'<li>Model Gen '+h.generation+' · '+flightNote(h.family)+
    '<span>Queen '+h.family.queen.map(code).join(' / ')+' · sires '+h.family.sires.map(code).join(' + ')+'</span></li>').join('')
  return '<h2>Next mating flight</h2>'+
    (f?'<p>'+flightNote(f)+'<br>Small sisters '+list(-1)+'<br>Large sisters '+list(1)+'</p>':'')+
    '<p>Small sisters need 22% less sugar and walk 22% slower with a load. Large sisters need 22% more sugar and lift beetles alone. Other workers keep ordinary rates.</p>'+
    '<p>'+(paid?'Paid · '+(paid==='scout'?offer.label:choices[paid][0])+'. Change freely until launch.':
      'One random sire is free. Spend 2 protein now to widen the search for the next flight. Launch costs still apply. Traits depend on both parents.')+'</p>'+
    '<p>'+scoutNote+'</p>'+
    '<div class="lineage-policies">'+buttons.join('')+'</div>'+
    '<details><summary>Family record · how size passes down</summary>'+
    '<p>A daughter queen carries a sample of her mother’s genes and one sire’s full set. Her workers inherit the same way. Isolation from the ancestral population limits founding flights to local mates. A neighbor with overlapping flights can still contribute a male at succession if both nests allow it. This model omits mutation. If the whole family has the same variant at one locus, only incoming genes can restore variation there.</p>'+
    '<p>Count the ones in a worker’s two sets. At most two gives a small sister and at least six gives a large one. Mates influence the odds. A leafcutter raised on two meals grows large regardless of the count. The four loci, mating options and work rates are game rules. Real size also depends on larval development. Evidence for paternal effects comes from some leafcutters and varies by species.</p>'+
    (samples?'<p>'+samples+'</p>':'')+
    (history?'<ol>'+history+'</ol>':'')+'</details>'
}

export function frameScale(a){return 1+.17*(a.career?.frame?.size||0)}
export function frameLabel(a){
  const size=a.career?.frame?.size
  return size===1?' · Large':size===-1?' · Small':''
}
export function frameHTML(a){
  const f=a.career?.frame
  if(!f)return ''
  const note=f.size===1?'Large · can lift beetles alone. Needs 22% more sugar.':
    f.size===-1?'Small · needs 22% less sugar. Walks 22% slower with a load.':
    'Medium · ordinary sugar use. Needs help with beetles.'
  const genes=f.genes?'<br>Maternal '+code(f.genes[0])+' · paternal '+code(f.genes[1]):''
  return '<div class="worker-history">'+note+(f.raised?' Raised on two meals.':'')+genes+'</div>'
}
