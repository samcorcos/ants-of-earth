// Original vector plates in the style of a naturalist's pocket sketchbook.
import {visibleWeb,passages} from './webs.js'

function sketch(path, color = '#403421', width = 1.5, fill = 'none') {
  return `<path d="${path}" fill="${fill}" stroke="${color}" stroke-width="${width}"/>`
}
function repeat(count, draw) {
  return Array.from({length: count}, (_,i) => draw(i)).join('')
}
const ink = '#403421', fern = '#486551', rust = '#9c4b2e'
const ant = (x, y, size, rotation, color = ink) =>
  `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${size})" stroke="${color}" stroke-width="1.6" fill="${color}">` +
  `<path fill="none" d="M-21 0H14M18-4l9-7 11-1m-20 16 8 5 10 6
    M4 0l6-10 5-6 4-1M1 0l-5-12-8-6m9 18-11-9-8-8-5-1
    M4 0l6 12 6 5 5-1M1 0l-3 11-4 8m3-19-9 8-8 8-7 2"/>
    <path d="M-11 0q-3-12-21 0 16 13 21 0M-5 0Q1-7 8 0 1 7-5 0"/>
    <path d="M12 5q-5-6 0-10 9-2 9 4l3 1-3 1q-1 5-9 4"/>
    <circle cx="-7" cy="0" r="1"/><circle cx="-10" cy="0" r="1"/>
    <path fill="none" stroke="#e7cd96" stroke-width=".85" d="M-25-4q-3 4 0 8m5-9q-4 5 0 10m4-10q-4 4 0 10m32-8h1M-2-2h4"/>
  </g>`

function plate(name, art) {
  return `<svg role="img" aria-label="${name}" viewBox="0 0 340 100" style="width:100%;height:auto;margin:8px 0 14px;background:linear-gradient(123deg,#f3e6c6,#e7d6ad);border-radius:7px" stroke-linecap="round" stroke-linejoin="round">
    ${repeat(34,i=>sketch('M'+(i*10)+' 0v100','#74543014',.6))}
    ${repeat(10,i=>sketch('M0 '+(i*10)+'h340','#74543014',.6))}
    ${art}
  </svg>`
}

function meal(seed=false) {
  const food=seed
    ? sketch('M33 70 Q18 43 66 28 L91 19 Q97 38 78 62 Q51 87 33 70Z',ink,1.6,'#e1af69')+
      sketch('M36 66 Q71 62 90 21 M29 58 Q54 31 88 23 M31 60 Q50 59 65 44 M48 75 Q79 60 90 28',rust,1.2)
    : sketch('M36 32Q11 54 47 81Q83 91 90 48Q84 21 59 30Q52 37 36 32Z',rust,1.6,'#e1af69')+
    sketch('M54 38Q56 23 44 15M58 29Q62 9 88 12Q77 29 58 29ZM58 28L79 16',fern,1.8)+
    repeat(13,i=>sketch('M'+(40+i*3.5)+' '+(70+7*Math.sin(i/4))+' l6 -10',rust,.7))
  return plate((seed?'A seed':'Fruit')+', a foraging worker and a curled larva',
    food+ant(154,55,1.65,-166)+
    sketch('M276 21Q310 25 301 58Q295 87 254 82Q232 70 242 50Q250 42 259 55Q277 65 270 44Q245 36 264 22Z',ink,1.6,'#fff3d5')+
    sketch('M262 22Q275 30 263 41M273 23Q286 39 270 44M282 25Q298 42 271 48M291 30Q303 51 272 52M298 42Q299 56 272 55M301 55Q295 66 269 57M298 65Q285 72 265 58M293 72Q275 80 262 58M277 80Q260 79 258 55M261 81Q246 76 251 52M247 76Q239 67 245 55',rust,1.1))
}
function trail() {
  return plate('A winding trail around a stone',
    sketch('M135 52L149 20 186 15 215 37 201 60 155 68Z',fern,1.6,'#87957244')+
    repeat(12,i=>sketch('M'+(142+i*5)+' '+(53+i/3)+'l7-24',fern,.8))+
    '<path d="M13 71Q63-7 133 63T317 24" stroke="#993e27" fill="none" stroke-width="3" stroke-dasharray="1 7"/>'+
    ant(65,39,1.04,-6)+ant(146,73,.62,23)+ant(264,58,.98,-31))
}
function brood() {
  return plate('Egg, larva, pupa and adult worker',
    sketch('M30 38a8 13 24 1 0 1 0ZM81 33Q107 25 114 43T91 71Q69 69 79 57Q109 50 84 46Q75 43 81 33Z',ink,1.5,'#fff4d6')+
    sketch('M88 33Q99 40 94 48M102 35Q112 48 96 51M114 47L96 54M112 58L94 55M104 66L91 56M92 69L86 58',rust,1.1)+
    sketch('M173 25Q207 21 200 62Q196 92 173 75Q146 47 173 25Z',ink,1.5,'#fff4d6')+
    sketch('M170 34Q187 43 194 32M165 39L179 53 169 63M169 38L184 52 174 67M195 37L187 52 189 70M198 46L191 53 193 61M178 66L185 67M178 71L188 73',rust,1.1)+
    sketch('M48 49h13m-4-4 4 4-4 4M130 49h13m-4-4 4 4-4 4M216 49h13m-4-4 4 4-4 4',fern)+
    ant(279,50,1.36,-19))
}
function labor() {
  return plate('Two workers tending a beetle carcass',
    ant(76,54,1.41,6)+ant(260,50,1.42,171)+
    sketch('M148 38l-9-14-11-4m18 28-16-7-8 3m27 20-14 8-1 7m57-44 9-14 11-2m-16 25 17-8 6 4m-28 26 14 6 4 8',ink,2.5)+
    sketch('M159 30Q156 6 178 17Q186 24 181 30Q207 64 172 85Q130 73 159 30Z',ink,2,'#9fa67d')+
    sketch('M157 31Q169 37 183 31M149 44Q171 39 190 44M170 44L172 85',ink)+
    repeat(10,i=>sketch('M'+(152+i*4)+' 48l1 '+(17+12*Math.sin(i/3)),fern,.9)))
}
function hot() {
  return plate('A shaded crack through a sunlit slab',
    '<circle cx="67" cy="42" r="16" fill="#e7ae5a" stroke="#ad5327" stroke-width="1.7"/>'+
    repeat(14,i=>`<path transform="translate(67 42) rotate(${i*360/14})" stroke="#ad5327" stroke-width="1.3" d="M0 21v12"/>`)+
    sketch('M0 90L126 74 190 16 219 21 275 0M0 100L139 91 193 40 227 47 306 0',fern,2.1)+
    repeat(11,i=>sketch('M'+(20+8*i)+' '+(88-i)+'l-8 10',fern,.9))+
    ant(160,59,.87,-42,fern)+
    repeat(3,i=>sketch('M'+(246+26*i)+' 82q12-10 4-21t0-21',rust,1.8)))
}
function frontier() {
  return plate('Two workers meeting antenna to antenna',ant(95,50,1.89,0)+ant(245,50,1.89,180,rust))
}

// A reading beside the existing yard plates. An old observation can
// explain a rule without identifying today's host or proving a hatch.
function hatchNote(s){
  if(!s.hunt)return ''
  const art=plate('A split peach, a moth with open wings and a worker ant',
    sketch('M41 32Q14 24 13 53T52 89Q87 94 93 60Q101 20 63 28L53 32L45 55L58 71L50 84',rust,1.8,'#e5aa60')+
    sketch('M53 32Q52 20 39 10M52 25Q71 3 96 16Q85 29 52 25M53 32Q66 58 58 71',fern,1.7)+
    repeat(5,i=>sketch('M'+(23+i*3)+' 64l5 -14',rust,.9))+
    '<g transform="translate(178 50) rotate(-12)">'+
    repeat(2,i=>'<g transform="scale('+(i?-1:1)+' 1)">'+
      sketch('M3 2Q67 -22 46 18Q35 51 5 17Z',ink,1.5,'#c88953')+
      sketch('M2 -10Q44 -44 62 -23L53 6Q31 16 5 5Z',ink,1.7,'#aa7954')+
      sketch('M30 -25Q20 -7 33 9M42 -30Q33 -8 44 7M4 -13Q8 -33 21 -33',ink,1.4)+
      sketch('M7 11L29 22M9 10L38 16M46 -22Q57 -24 52 -10Q44 -12 46 -22',ink,1,'#f7dfa2')+'</g>')+
    sketch('M-4 -11Q0 -25 4 -11Q9 9 0 26Q-9 9 -4 -11Z',ink,1.3,ink)+'</g>'+
    ant(292,59,1.06,-164))
  return '<details><summary>What drew the moths?</summary>'+art+
    '<p>Some adult moths drink at split, fermenting fruit. Foraging ants also use those sugars. Emptying the fruit can take away a reason for other insects to gather.</p>'+
    '<p class="detail">Here a hatch represents a second wave of prey. The game chooses the nearest ripe fruit when the insects arrive. Leave one insect and two loads on that same fruit until the estimate. Another fruit can be closer by the time you look. A rose with four aphids can also support a wave. The 3:30 timer and exact counts are game rules.</p></details>'
}

// Use cumulative colony evidence so a spent patch or lost worker keeps its plate.
function observations(s) {
  const born = s.ants.filter(a=>!a.rival).length + s.stats.lost > 1
  return [
    s.lineage?.species==='fungus'
      ? [true,meal,'Who feeds the garden?', 'Leafcutters harvest plant fragments for their fungus. Their larvae depend on food from this living crop.', 'Sugar tracks energy here. Each sugar trip also brings a clipping. A Nurse grows fungal servings. Protein counts extra nursery supplies. Real leafcutters can raise brood without hunting.']
      : s.lineage?.species==='seed'
      ? [true,()=>meal(true),'What is inside a seed?', 'Red harvesters collect seeds. Seeds can supply both energy and protein. Growing larvae need protein to build new tissue.', 'Sugar tracks energy here. Stored seeds fuel workers. Bring an insect portion to feed a larva. Watch the reserve on cool trips.']
      : [true,meal,'Who eats the peach?', 'Fruit sugars fuel working adults. Growing larvae need protein, abundant in insect tissue. A well-fed forager can come home to a hungry nursery.', 'Real meals mix nutrients. Many ants carry liquid inside a storage organ called the crop. The colored load shows what your worker found. Watch which store empties first.'],
    [s.stats.delivered>0,trail,'A message on the ground', 'Fruit gives off an odor. A returning worker can leave a different signal, a pheromone trail. In many species, repeated trips refresh a promising route.', 'Colored scents lead to food. Pale green dots mark loaded trips. Your map keeps discoveries after dots fade. Choose Old trail in Orders to see fresh scent draw recruits.'],
    [s.stats.fed>0,brood,'The last meal before change', 'An ant passes through egg, larva and pupa before adulthood. Only the larva eats during these immature stages. A pupa can finish developing while a younger sibling waits for food.', 'A typical larva here pupates after one meal. Real larvae feed repeatedly. We compress development so you can watch a brood mature in minutes.'],
    [born,labor,'A sister at work', 'A worker can switch jobs during her lifetime. A forager helping lift prey still has the same body and belongs to the same caste.', 'Call a sister to a beetle. Two ordinary workers meet to open it. Each can carry a portion home while supplies last. A large sister can take one alone.'],
    [s.heat>=.4 || s.time>=480,hot,'A road through the shade', 'A sunlit slab can be much hotter than the air above it. Some ants change their foraging times or paths as surfaces heat up.', 'Heat slows crossings here. Compare the shaded crack at peak heat with a straight crossing once the slab cools. Our heat cycle is illustrative.'],
    [s.contact||s.rival.seen,frontier,'Whose trail is this?', 'Ants often use chemical signatures on the body to recognize nestmates. Two colonies of the same species can compete over a single fruit.', 'Red marks another colony. Keep some distance and follow a returning carrier to learn where the trail ends.']
  ]
}

export function noteCount(s) {
  return observations(s).filter(([found])=>found).length
}

// Example study localities, never an occurrence claim about the selected map.
const harvestStudy='shelmscahan/HelmsCahan_Pogonomyrmex_pop-gen'
const studies={
  trail:['Tetramorium immigrans','Denmark',
    'Citizen scientists helped detect this introduced ant. Researchers compared where it lives with the range of a lookalike, <i>T. caespitum</i>.',
    'In Orders, have one worker repeat a peach run. Watch what happens to the trail when she stops.',
    'JKSheard/tetramorium-DK'],
  guard:['Formica rufa','southern England',
    'In England, this wood ant lives mainly in the south. Another wood ant, <i>F. lugubris</i>, lives farther north.',
    'Assign a Guard to escort a loaded worker across the slab.',
    'jwiethase/Ant_ENM_England_2025'],
  seed:['Pogonomyrmex barbatus','Texas and Mexico',
    'Red harvesters collect seeds. Other workers carry refuse away from the nest.',
    'Save grain on cool trips. Watch the reserve open as sugar runs low in the heat.',
    'dasbillu/02_bead_data'],
  fungus:['Atta cephalotes','Santander, Colombia',
    'A leafcutter queen carries living fungus from her old nest. Her daughters feed it plant fragments.',
    'Bring fruit home for clippings. Assign a Nurse to grow fungal servings for the larvae.',
    'fernandoGarcia21/Atta-Realized-Niche-Breadth']
}
export const studySite=id=>studies[id]?.[1]
export function introduction(id,site){
  if(id!=='guard'&&id!=='fungus')return ''
  return 'At '+site+', <i>'+studies[id][0]+'</i> is a simulated introduction.'
}
const source=(repo,label)=>`<a style="color:var(--gold)" href="https://github.com/${repo}" target="_blank" rel="noopener noreferrer">${label}</a>`
function fieldGuide(id){
  const [animal,place,observation,tip,repo]=studies[id]||studies.trail
  return `<p><i>${animal}</i> · Studied in ${place}<br>${observation}</p>
    <p class="detail"><strong>Try it here</strong> · ${tip}</p>
    <details><summary style="cursor:pointer;color:var(--gold)">Real ranges and hybrid families</summary>
    <p>We play all four species on the same California map. These are real study locations. Your yard is imagined. ${source(repo,id==='fungus'?'Colombian nest survey':'Study archive')}</p>
    <p>DNA suggests some harvester ant lineages began when different species interbred in several places. In Lineage, a split means mating flights no longer overlap with the ancestors’ season. Real species boundaries can be less clear. ${source(harvestStudy,'Harvester genetics')}</p></details>`
}

export function notesHTML(s,w) {
  const all = observations(s)
  const unlocked = all.filter(([found])=>found)
  const last = unlocked.at(-1)
  const entries = all.map((entry,i)=>{
    const [found,art,title,bio,rule] = entry
    if (!found) return ''
    const number = String(i+1).padStart(2,'0')
    return `<details style="border-top:1px solid var(--line)" ${entry===last?'open':''}>
      <summary style="cursor:pointer;font:19px/1.3 Georgia,serif;padding:14px 0;color:var(--gold)"><span style="font:12px Georgia,serif;letter-spacing:2px">${number}</span> ${title}</summary>
      ${art()}<p>${bio}</p><p class="detail"><strong>In this yard</strong> · ${rule}</p>
    </details>`
  })
  return fieldGuide(s.lineage?.species??w?.species)+hatchNote(s)+fieldBook(w)+`<p><strong>${unlocked.length} of ${all.length} plates</strong> · ${unlocked.length===all.length ? 'Yard plates complete. New encounters can add notes across your colonies.' : 'Explore, feed the brood and watch the colony to fill this notebook.'}</p>
    ${entries.join('')}`
}

// Beyond the first yard, keep the observed event even after the parent
// colony disappears. Numbers refer to that occasion, never to a new nest.
function honeydewPlate(){
  return plate('A tending ant, sap-feeding aphids and a ladybird on a rose stem',
    sketch('M0 82Q175 58 340 72L340 81Q173 68 0 92Z',fern,1.6,'#8b9d60')+
    sketch('M157 69Q180 5 250 12Q240 66 157 69ZM157 69L249 13M181 54l12-23m10 9 23-1',fern,1.4,'#a1ab65')+
    repeat(3,i=>'<g transform="translate('+(114+i*32)+' '+(53-i*2)+')">'+
      sketch('M-8 6l-8 10M0 8l-2 9M8 3l8 13M8-4l5-12M4-7l3-12',ink,1.5)+
      sketch('M-10 0Q-6-14 7-9Q19-3 10 7Q0 15-10 6Z',ink,1.3,'#94a546')+
      '<circle cx="-10" cy="3" r="4" fill="#645533"/></g>')+
    ant(57,57,1.12,-12)+sketch('M93 43q-10-7 0-16 10 13 0 16',rust,1,'#d19224')+
    '<g transform="rotate(12 287 48)"><ellipse cx="267" cy="48" rx="12" ry="14" fill="#403421"/>'+
    '<ellipse cx="291" cy="48" rx="27" ry="21" stroke="#403421" stroke-width="2" fill="#b54424"/>'+
    sketch('M264 48H318M263 39l-7-8m7 26-7 8M281 29l-5-8m6 46-7 8M302 29l9-6m-9 43 9 7')+
    repeat(6,i=>'<circle cx="'+(276+14*(i%3))+'" cy="'+(i<3?39:57)+'" r="4" fill="#33271b"/>')+'</g>')
}
function silkPlate(){
  return plate('A tangle of silk crosses the busiest trail',
    repeat(11,i=>sketch('M'+(85+17*i)+' 5 Q'+(121+14*i)+' '+(30+4*i)+' '+(207+7*i)+' 95','#796146',.9))+
    repeat(7,i=>sketch('M100 '+(9+6*i)+' Q187 '+(16+13*i)+' 259 '+(10+13*i),'#796146',.8))+
    ant(43,67,.88,-14)+ant(119,54,.9,2)+ant(298,76,.95,21)+
    '<g transform="translate(199 32) rotate(-24)">'+
    repeat(2,i=>'<g transform="scale(1 '+(i?-1:1)+')">'+
      sketch('M6 0L31 10 41 4M4 0L22 18 41 24M1 0L1 24 16 32M0 0L-22 20 -31 35',ink,2.1)+'</g>')+
    '<ellipse cx="-11" cy="0" rx="15" ry="11" fill="#77462a"/><circle cx="7" r="8" fill="#403421"/>'+
    sketch('M-22 0l6-5 6 5 5-6','#edcb89',2)+'</g>')
}
const discoveries={
  aphids:['A trade in droplets',honeydewPlate,
    'Aphids tap plant sap and excrete sugar-rich honeydew. Some ants defend aphids in exchange. This mutualism can benefit both. Here all four species can guard the stem. Watch for a fresh drop before sending a carrier.',
    r=>r.count+' aphids were on the stem during a ladybird visit. One tender can chase a single beetle here. Watch for a pair when honeydew sits uncollected.'],
  silk:['Where the carriers converge',silkPlate,
    'Some spiders attach sticky silk to the ground. An ant can blunder into it even without walking into a visible sheet of webbing.',
    ()=>passages+' or more loaded passages can draw the spider. Both colonies leave tracks, even far from your scouts. A snagged Red carrier can warn her nest. Reroute your loads or clear the silk for both sides.'],
  sisters:['Same nest, new queen',()=>plate('Three workers of different sizes',ant(76,62,1.54,-15)+ant(189,47,1.04,15)+ant(265,65,.88,-20)),
    'After a daughter queen takes over, workers from the previous queen can help rear her brood. Genes and nutrition both shape worker size.',
    r=>'Worker '+String(r.count).padStart(2,'0')+' kept her original traits. Compare food needs in Workers. The four size loci and exact sugar costs are game rules.'],
  delay:['The waiting brood',brood,
    'Adults can keep running on sugar while larvae lack the protein they need to grow. Even a thriving trail can hide a failing nursery.',
    r=>r.count+' larvae were waiting after 90 seconds with no protein in store. Check Alerts for a one-time delivery. For a lasting fix, teach a line from a colony that brings prey home.']
}
export function recordFieldNotes(w,n){
  const s=n.sim
  if(n.owner!=='us'||!s||s.over)return
  const capture=(key,count)=>{
    const book=w.observations??={}
    book[key]??={id:n.id,seed:s.seed,time:Math.floor(w.time),count}
  }
  const rose=s.ecology?.rose
  if(rose?.beetle&&!w.observations?.aphids)capture('aphids',rose.aphids)
  if(!w.observations?.silk&&visibleWeb(s))capture('silk',passages)
  if(s.shortSince!=null&&w.time-s.shortSince>=90&&!w.observations?.delay)capture('delay',s.larvae)
  // Moving nests and projecting a population can also freeze worker
  // traits. Look for two local cohorts after a recorded queen change.
  const change=s.lineage?.successionLog?.at(-1)
  if(change&&change.generation===s.lineage.generation&&!w.observations?.sisters){
    const local=a=>!a.rival&&!a.visiting&&!a.origin&&a.career&&a.career.homeSeed==null
    const earlier=s.ants.find(a=>local(a)&&a.career.inherited?.generation<change.generation)
    if(earlier&&s.ants.some(a=>local(a)&&!a.career.inherited))capture('sisters',earlier.number)
  }
}
function fieldBook(w){
  const rows=Object.entries(w?.observations||{}).filter(([k])=>Object.hasOwn(discoveries,k))
  if(!rows.length)return ''
  return '<h2>Across your colonies</h2>'+rows.reverse().map(([key,r],i)=>{
    const [title,art,biology,example]=discoveries[key]
    const n=w.nodes.find(n=>n.id===r.id)
    if(!n)return ''
    const stamp=Math.floor(r.time/60)+':'+String(r.time%60).padStart(2,'0')
    const link=n?.sim?.seed===r.seed&&n.owner==='us'?'<button data-act="site:'+n.id+'">Find '+n.name+' in Atlas</button>':''
    return '<details '+(i?'':'open')+'><summary style="color:var(--gold);padding:10px 0;cursor:pointer">'+title+'</summary>'+
      '<small>'+n.name+' · '+stamp+'</small>'+art()+'<p>'+biology+'</p><p class="detail">'+example(r)+'</p>'+link+'</details>'
  }).join('')+'<h2>In this yard</h2>'
}
