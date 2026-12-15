// Monterey Bay from Point Pinos to Santa Cruz, north right, ocean below.
// Natural Earth 1:10m, public domain. Projection and edits in research/site.md.
// End segments join the mapped coast to the board edges. Keep the inlet and
// headlands as folds in the polygon, since a single y per x erases them.
export const coast=[
  [0,1750],[381,1674],[371,1655],[335,1636],[297,1634],[261,1617],
  [232,1591],[166,1577],[80,1557],[85,1537],[122,1516],[222,1479],
  [352,1442],[518,1416],[736,1386],[1024,1376],[1177,1366],[1121,1336],
  [1050,1269],[1116,1263],[1156,1275],[1187,1284],[1175,1295],[1179,1315],
  [1209,1330],[1246,1341],[1279,1361],[1517,1349],[1730,1329],[1971,1363],
  [2709,1493],[2931,1556],[3046,1599],[3120,1673],[3061,1709],[2968,1734],
  [2933,1759],[2971,1805],[2991,1835],[2994,1869],[2969,1878],[2940,1875],
  [2899,1878],[2917,1900],[2876,1928],[3200,1975]
]

// Odd crossings from the dry top edge imply tidal exposure. The same
// geometry defines the band of seaweed, surf, shell wall and food bonuses.
export function beach({x,y}){
  if(y<1263)return false
  let wet=false
  for(let i=1;i<coast.length;i++){
    const [u,v]=coast[i-1], [a,b]=coast[i]
    if((u>x)!==(a>x)&&y>v+(b-v)*(x-u)/(a-u))wet=!wet
  }
  return wet
}

export const rim=[]
for(let i=1;i<coast.length;i++){
  const [x,y]=coast[i-1],[u,v]=coast[i]
  const n=Math.ceil(Math.hypot(u-x,v-y)/14)
  for(let j=0;j<n;j++)rim.push([x+(u-x)*j/n,y+(v-y)*j/n,Math.atan2(v-y,u-x)])
}
rim.push([...coast.at(-1),0])

export function drawTide(ctx,s,rise){
  ctx.save()
  const offset=210*(1-rise)
  const surf=()=>{
    ctx.beginPath()
    for(const [x,y] of coast)ctx.lineTo(x,y+offset)
  }
  surf()
  ctx.lineTo(3200,2200)
  ctx.lineTo(0,2200)
  ctx.closePath()
  ctx.fillStyle='#20667e88'
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.lineJoin='round'
  for(const [width,color] of [[128,'#41bcbb44'],[55,'#81e4d444'],[18,'#90ece84d']]){
    surf()
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  ctx.beginPath()
  for(let i=0;i<200;i++){
    const x=i*329%3200,y=1260+i*147%940
    ctx.moveTo(x,y)
    ctx.lineTo(x+19+10*Math.sin(s.time+i),y)
  }
  ctx.lineWidth=2
  ctx.strokeStyle='#c4eced77'
  ctx.stroke()
  ctx.restore()
  ctx.beginPath()
  for(const [x,y] of rim)ctx.lineTo(x,y+offset+4*Math.sin(.036*x+s.time*2))
  ctx.strokeStyle='#d4fff9aa'
  ctx.lineWidth=3
  ctx.stroke()
  // The permanent wrack marks the high-water boundary even at low tide.
  if(s.ecology.secured){
    for(const [x,y,angle] of rim){
      ctx.beginPath()
      ctx.ellipse(x,y,10,7,angle,0,2*Math.PI)
      ctx.fillStyle='#695648'
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(x,y-2,8,5,angle,0,2*Math.PI)
      ctx.fillStyle='#ffdeac'
      ctx.fill()
    }
  }else{
    for(const [i,[x,y,angle]] of rim.entries()){
      ctx.beginPath()
      ctx.ellipse(x,y+3*Math.sin(i*21),8,2+i%3,angle+.3*Math.sin(i),0,2*Math.PI)
      ctx.fillStyle=i%3?'#595327af':'#7c5c30ae'
      ctx.fill()
    }
  }
  ctx.restore()
}
