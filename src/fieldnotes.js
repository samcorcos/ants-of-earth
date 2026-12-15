// Original vector plates in the style of a naturalist's pocket sketchbook.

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

function meal() {
  return plate('Fruit, a foraging worker and a curled larva',
    sketch('M36 32Q11 54 47 81Q83 91 90 48Q84 21 59 30Q52 37 36 32Z',rust,1.6,'#e1af69')+
    sketch('M54 38Q56 23 44 15M58 29Q62 9 88 12Q77 29 58 29ZM58 28L79 16',fern,1.8)+
    repeat(13,i=>sketch('M'+(40+i*3.5)+' '+(70+7*Math.sin(i/4))+' l6 -10',rust,.7))+
    ant(154,55,1.65,-166)+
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

// Use cumulative colony evidence so a spent patch or lost worker keeps its plate.
function observations(s) {
  const born = s.ants.filter(a=>!a.rival).length + s.stats.lost > 1
  return [
    [true,meal,'Who eats the peach?', 'Fruit sugars fuel working adults. Growing larvae need protein, abundant in insect tissue. A well-fed forager can come home to a hungry nursery.', 'Real meals contain mixtures. Here each source adds just one nutrient. Watch which store empties first.'],
    [s.stats.delivered>0,trail,'A message on the ground', 'Fruit gives off an odor. A returning worker can leave a different signal, a pheromone trail. In many species, repeated trips refresh a promising route.', 'Colored scent leads to food. Pale green dots trace returning carriers. The colony remembers a delivered route for longer than its dots last.'],
    [s.stats.fed>0,brood,'The last meal before change', 'An ant passes through egg, larva and pupa before adulthood. Only the larva eats during these immature stages. A pupa can finish developing while a younger sibling waits for food.', 'One feeding starts pupation here. We compress development so you can watch a generation within one sitting.'],
    [born,labor,'A sister at work', 'A worker can switch jobs during her lifetime. A forager helping lift prey still has the same body and belongs to the same caste.', 'Try calling a sister to a beetle. Every extra pair of mandibles here means one less worker elsewhere. Two carriers is our rule for heavy prey.'],
    [s.heat>=.4 || s.time>=480,hot,'A road through the shade', 'A sunlit slab can be much hotter than the air above it. Some ants change their foraging times or paths as surfaces heat up.', 'Heat slows crossings here. Compare the shaded crack at peak heat with a straight crossing once the slab cools. Our heat cycle is illustrative.'],
    [s.contact||s.rival.seen,frontier,'Whose trail is this?', 'Ants often use chemical signatures on the body to recognize nestmates. Two colonies of the same species can compete over a single fruit.', 'Red marks another colony. Keep some distance and follow a returning carrier to learn where the trail ends.']
  ]
}

export function noteCount(s) {
  return observations(s).filter(([found])=>found).length
}

export function notesHTML(s) {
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
  return `<p><strong>${unlocked.length} of ${all.length} plates</strong> · ${unlocked.length===all.length ? 'Collection complete. Open any plate to revisit it.' : 'Explore, feed the brood and watch the colony to fill this notebook.'}</p>
    ${entries.join('')}
    <p class="detail" style="border-top:1px solid var(--line);padding-top:12px"><em>Pavement ants</em> inspired this colony. Its behavior draws on several species. The setting is imagined, and the local species identification is unconfirmed.</p>`
}
