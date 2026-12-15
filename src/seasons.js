// Three views of one yard. Drawn with a common horizon and distinct foregrounds.
const openings = [
  ['oak', 'Beneath the oak', 'Follow the peach scent and raise your first workers.'],
  ['lean', 'A lean summer', 'Fruit is scarce near home. Scout west for sugar.'],
  ['crossing', 'At the crossing', 'Rivals forage near the slab. Find a safe passage.']
]

function view(id) {
  const oak = id === 'oak', lean = id === 'lean'
  const [sky,light,ridge,grass,ink] = oak
    ? ['#6dada8','#ffe4a4','#7c925d','#c6ac54','#223e2b']
    : lean ? ['#d97547','#ffde80','#b96036','#d99740','#482e25']
      : ['#84658b','#ffad85','#935a5a','#895341','#302534']
  const shape = (fill,d) => `<path fill="${fill}" d="${d}"/>`
  const disc = (fill,x,y,r) => `<circle fill="${fill}" cx="${x}" cy="${y}" r="${r}"/>`
  const patch = (x,y,size) => `<g transform="translate(${x} ${y}) scale(${size})">`+
    shape(ink,'M0 0l-7-10 6 6-2-12 5 13 3-9-1 9 7-4-6 8Z')+'</g>'
  const sun = lean ? 42 : 93
  let scene = `<defs><linearGradient id="sky-${id}" x2="0" y2="1">
    <stop stop-color="${sky}"/><stop offset=".7" stop-color="${light}"/></linearGradient></defs>
    <rect width="128" height="72" fill="url(#sky-${id})"/>`
  scene += disc('#fff2c8',sun,lean ? 32 : 22,lean ? 14 : 9)
  scene += shape(ridge,'M0 31Q21 24 49 37Q69 43 86 34T128 30V72H0Z')
  scene += shape(grass,'M0 46Q40 34 80 43T128 39V72H0Z')
  scene += shape(ink,'M0 52Q29 47 65 54T128 47V72H0Z')

  if (oak) {
    scene += shape(ink,'M24 55Q42 50 36 39L22 28 35 34 29 21 41 34 54 19 47 33 66 27 47 39Q43 49 58 55Z')
    for (const [x,y,r] of [[17,22,10],[29,14,12],[38,10,9],[53,16,12],[67,25,7],[34,21,13],[53,26,8]]){
      scene += disc('#768440',x+2,y-2,r)+disc(ink,x,y,r)
    }
    scene += shape('#e9c368','M75 72Q117 55 78 47Q134 52 94 72Z')
    scene += patch(8,55,1.1)+patch(120,58,1.2)+patch(54,72,1.1)
  } else if (lean) {
    scene += shape(ink,'M65 0H128V24L103 11 85 14 78 27 79 13 62 18 55 28 58 15 73 8 44 7Z')
    scene += shape('#704524','M80 22Q96 6 109 26Q96 34 80 22Z')
    scene += disc('#7d3327',80,34,12)+disc('#e25027',78,32,11)+disc('#ffae42',72,28,3)
    for(let i=0;i<7;i++) scene += patch(8+10*i,61+i%3,1+i%3*.34)
    scene += patch(117,55,1.5)
  } else {
    scene += shape('#cc9683','M56 43L69 43 127 72H1Z')
    scene += shape(ink,'M75 72L61 61 68 56 58 50 63 44 62 50 74 56 68 61 94 72Z')
    scene += patch(8,55,1.6)+patch(116,54,1.5)
    for(const facing of [1,-1]){
      const shell = facing===1 ? '#1a2525' : '#802324'
      scene += `<g transform="translate(${facing===1?41:83} 56) scale(${facing} 1)">
        <path fill="none" stroke="${shell}" stroke-width="1.7" d="M-11 0H8M-3 1l-9 5-5 7M0 1l-2 6 1 5M3 1l6 4 4 8M10-1l5-8 5-1M9-2l2-9 4-3"/>
        ${disc(shell,-10,0,5)+disc(shell,0,0,3)+disc(shell,8,-1,4)}</g>`
    }
  }
  return `<svg aria-hidden="true" viewBox="0 0 128 72">${scene}</svg>`
}

const scenes = openings.map(([id,title,description])=>[
  'season:'+id, view(id)+'<span><b>'+title+'</b><span class="detail">'+description+'</span></span>'
])

export function seasonsHTML(s, button) {
  const {delivered,fed} = s.stats
  const record = delivered+' '+(delivered===1?'load':'loads')+' delivered · '+fed+' '+(fed===1?'larva':'larvae')+' fed'
  return `<section class="seasons">
    <span class="detail">${record}</span>
    <p>Starting over replaces only your active autosave.</p>
    <div class="row">${button('retry','Same yard','auto','primary')}<span class="detail">Replay seed ${Number(s.seed)}</span></div>
    <h2>Try a fresh season</h2>
    ${scenes.map(([action,content])=>button(action,content,null,'season')).join('')}
  </section>`
}
