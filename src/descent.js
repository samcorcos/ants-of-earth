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
export const scoutNote='Scouting keeps the free size odds. The queen’s brood inherits a search pattern. Later queens can pass it on. At four workers, Orders → Search can change one nest for free. Real mating can’t guarantee a pattern.'

// A local order can mask a family's search pattern. Use the same public
// sire alternative as the flight itself, without sampling a future worker.
export function flightSearch(s){
  const l=s.lineage
  const paid=l.investment==='scout'&&alternative(l,nextFamilySeed(s))
  const inherited=paid||l.search||'classic'
  if(!paid&&!s.searchPolicy&&inherited==='classic')return ''
  const name=scouting[inherited]?.[0]
  const local=s.searchPolicy==='adapt'?'Adapt':scouting[s.searchPolicy]?.[0]
  return name?' Her workers would inherit '+name+'.'+(local&&local!==name?' '+local+' stays at this nest.':''):''
}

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
// Display numbers include arrivals from other nests. Their adoption does
// not change the next draw for the queen's own brood. Count emergences
// instead, including local workers who have since left or died.
function birthNumber(s,a){
  const f=s.founding
  let number
  if(f)number=f.adults+f.emerged+f.local+1
  else if(s.habitat==='home'){
    // Oak starts with an adult and a pupa. Each completed larval meal
    // adds a future worker. The current pupa is already marked born.
    const pending=s.brood.filter(b=>b.stage==='pupa'||b.stage==='growing').length
    number=2+s.stats.fed-pending
  }
  return Number.isSafeInteger(number)&&number>0&&number<=a.number?number:a.number
}
export function hatchFrame(s,a,family=s.lineage?.family,brood){
  if(!family||a.rival||a.career.frame)return
  const number=brood?birthNumber(s,a):a.number
  const genes=daughter(family,draw(s.seed^Math.imul(number,0x495f7a3)))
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
const text=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function flightNote(f){
  const before=Number.isInteger(f.before)?f.before+' → ':''
  const mate=f.source?.name?'Sire from '+text(f.source.name):choices[f.choice]?.[0]||
    (f.sires.length===1?'One sire':f.sires.length+' sires')
  return mate+' · '+(f.local?'local':'open')+' · variable loci '+before+varying(f)+'/4'
}
const parents=f=>'Queen '+f.queen.map(code).join(' / ')+' · '+(f.sires.length===1?'sire ':'sires ')+f.sires.map(code).join(' + ')
const list=workers=>workers.map(a=>'#'+a.number).join(', ')||'none'
export const returnedHome=(s,a)=>a.career?.homeSeed!=null&&a.career.homeSeed===s.seed

// A matching generation or genotype alone cannot identify a local birth.
// At a change of queen or projection, recordCohort marks the first birth
// from a new egg. A returning worker must qualify by her original number.
function sample(s,a){
  const l=s.lineage,c=a.career,gen=c?.inherited?.generation
  const returned=returnedHome(s,a)
  const migrant=!returned&&(a.origin||c?.homeSeed!=null)
  const number=returned?c.originNumber:a.number
  let source,current=false
  if(migrant)source='Migrant'+(a.origin?' from '+text(a.origin):'')
  else if(Number.isInteger(gen)&&gen<l.generation)source='Earlier family'
  else if(c&&(gen===l.generation||!returned&&!c.inherited)){
    const first=l.cohort
    const last=l.history.at(-1)
    if(first?.generation===l.generation)current=Number.isInteger(number)&&number>=first.number
    else if(!l.replacements&&!last?.breeding){
      if(s.founding&&last?.generation===l.generation){
        current=c.brood==='local'||c.brood==='founding'
        if(!current&&number<=s.founding.adults)source='Founding adult'
      }else if(!l.generation&&s.habitat==='home'){
        current=number>1
        if(number===1)source='Founding adult'
      }
    }
  }
  if(current)source='This family'
  const generation=gen??(source&&!migrant?l.generation:null)
  const line=(returned?'Returned · ':'')+(source||'Origin unconfirmed')+
    (generation==null?'':' · Gen '+generation)+' · '+(c?.frame?.genes?.map(code).join(' / ')||'No size genes recorded')+
    (c?.frame?.raised?' · Raised on two meals':'')
  return {a,current,line}
}

// Keep each worker reachable while folding repeated records into one row.
// Same size or generation alone doesn't mean two sisters share an origin.
function roster(samples){
  if(!samples.length)return ''
  const groups=new Map()
  for(const {a,line} of samples){
    if(!groups.has(line))groups.set(line,[])
    groups.get(line).push(a)
  }
  const inspect=a=>'<button data-act="inspect:'+a.id+'" aria-label="Inspect Worker '+a.number+'">#'+a.number+'</button>'
  return '<p>Pick a number to inspect a worker. Choose Follow to watch her work.</p>'+
    [...groups].map(([line,crew])=>'<p class="family-members">'+crew.map(inspect).join(' ')+' · '+line+'</p>').join('')
}

export function familyHTML(s,records=s.lineage?.history||[]){
  const l=s.lineage,f=l?.family
  if(!l)return ''
  const workers=s.ants?.filter(a=>!a.rival&&!a.visiting)??[]
  const paid=l.investment
  if(!f&&!paid&&workers.length<6)return ''
  const bySize=size=>list(workers.filter(a=>a.career?.frame?.size===size))
  const samples=workers.map(a=>sample(s,a))
  const emerged=list(workers.filter((_,i)=>samples[i].current))
  const odds=f&&broodOdds(f)
  const current='<b>Current family · Model Gen '+l.generation+'</b><br>'+(f?'New eggs · '+
    Math.round(100*odds.small)+'% small · '+Math.round(100*odds.large)+'% large by inheritance':'No size genes recorded')+
    (l.species==='fungus'?'<br>Two meals make a worker large regardless of genes.':'')+
    '<br>Workers here from this generation’s brood · '+emerged
  const offer=scoutOffer(s)
  const buttons=Object.entries(choices).map(([id,[title,detail]])=>{
    const scout=id==='scout'
    const disabled=(scout&&offer.closed)||(!paid&&(workers.length<6||s.protein<2))
    return '<button data-act="lineage:mate-'+id+'" aria-pressed="'+(id===paid)+'" '+(disabled?'disabled':'')+'>'+
      '<b>'+(scout?offer.label:title)+'</b><span>'+(scout?offer.detail:detail)+'</span></button>'
  })
  const history=records.filter(h=>h.successor||h.family&&h.generation!==l.generation).map(h=>{
    const label=h.successor?text(h.name)+' · New queen · '+text(h.queen):flightNote(h.family)
    return '<li>Model Gen '+h.generation+' · '+label+(h.family?'<span>'+parents(h.family)+'</span>':'')+
      (h.cross?'<span>'+text(h.cross)+'</span>':'')+'</li>'
  }).join('')
  return (f?'<p>'+current+'<br>Small residents '+bySize(-1)+'<br>Large residents '+bySize(1)+'</p>':'')+
    '<h2>Next mating flight</h2>'+
    '<p>Small sisters need 22% less sugar and walk 22% slower with a load. Large sisters need 22% more sugar and lift beetles alone. Other workers keep ordinary rates.</p>'+
    '<p>'+(paid?'Paid · '+(paid==='scout'?offer.label:choices[paid][0])+'. Change freely until launch.':
      'One random sire is free. Spend 2 protein now to widen the search for the next flight. Launch costs still apply. Traits depend on both parents.')+'</p>'+
    '<p>'+scoutNote+'</p>'+
    '<div class="lineage-policies">'+buttons.join('')+'</div>'+
    '<details><summary>Family record · how size passes down</summary>'+
    '<p>'+(f?'<b>Model Gen '+l.generation+'</b> · '+parents(f)+'<br>'+flightNote(f):current)+'</p>'+
    roster(samples)+
    '<p>A daughter queen carries a sample of her mother’s genes and one sire’s full set. Her workers inherit the same way. Isolation from the ancestral population limits founding flights to local mates. A neighbor with overlapping flights can still contribute a male at succession if both nests allow it. This model omits mutation. If the whole family has the same variant at one locus, only incoming genes can restore variation there.</p>'+
    '<p>Count the ones in a worker’s two sets. At most two gives a small sister and at least six gives a large one. Mates influence the odds. A leafcutter raised on two meals grows large regardless of the count. The four loci, mating options and work rates are game rules. Real size also depends on larval development. Evidence for paternal effects comes from some leafcutters and varies by species.</p>'+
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
