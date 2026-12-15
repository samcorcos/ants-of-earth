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

export function drawSea(ctx,s,rise){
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
  ctx.restore()
}

export function drawTide(ctx,s,rise){
  drawSea(ctx,s,rise)
  ctx.save()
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

// Lower American River, north up. Projected NHD centerline from the
// Bureau of Reclamation. Banks, flood width and driftwood are imagined.
export const river=[
  [272,2340],[241,2270],[218,2220],[242,2047],[314,1874],[372,1786],
  [417,1753],[560,1632],[691,1541],[803,1445],[860,1416],[938,1404],
  [1013,1397],[1088,1368],[1133,1379],[1173,1421],[1200,1469],
  [1207,1502],[1194,1567],[1145,1671],[1121,1780],[1130,1885],
  [1166,1973],[1280,2079],[1352,2096],[1416,2095],[1423,2059],
  [1511,1999],[1605,1864],[1656,1776],[1688,1741],[1718,1698],
  [1752,1632],[1771,1602],[1788,1590],[1811,1577],[1838,1541],
  [1851,1501],[1876,1467],[1912,1451],[1954,1421],[2022,1372],
  [2171,1234],[2235,1197],[2312,1147],[2340,1112],[2368,1054],
  [2631,890],[2697,856],[2798,830],[2861,820],[2895,817],
  [2950,810],[2996,795],[3054,801],[3076,834],[3190,891],[3284,911],[3342,933]
]
const log={x:910,y:1410,width:76,length:360}
const bends=river.slice(1).map(([x,y],i)=>{
  const [u,v]=river[i]
  return {u,v,dx:x-u,dy:y-v,d2:(x-u)**2+(y-v)**2,
    left:Math.min(u,x)-106,right:Math.max(u,x)+106,
    top:Math.min(v,y)-106,bottom:Math.max(v,y)+106}
})
export const riverWidth=rise=>62+150*rise
export const onBridge=({x,y})=>Math.abs(x-log.x)<=log.width/2&&Math.abs(y-log.y)<=log.length/2
export function riverWet({x,y},rise=1){
  if(y<689||onBridge({x,y}))return false
  const r2=(riverWidth(rise)/2)**2
  for(const b of bends){
    if(x<b.left||x>b.right||y<b.top||y>b.bottom)continue
    const u=x-b.u,v=y-b.v
    const t=Math.max(0,Math.min(1,(u*b.dx+v*b.dy)/b.d2))
    if((u-t*b.dx)**2+(v-t*b.dy)**2<=r2)return true
  }
  return false
}

export function drawRiver(ctx,s,rise){
  const width=riverWidth(rise)
  ctx.save()
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.beginPath()
  for(const [x,y] of river)ctx.lineTo(x,y)
  for(const [w,color] of [[width+12,'#403b2870'],[width+5,'#b3ddd287'],[width,'#3b8e8ebd'],[width*.72,'#17506666']]){
    ctx.lineWidth=w
    ctx.strokeStyle=color
    ctx.stroke()
  }
  // Short ripples follow the direction of flow, right to left.
  ctx.beginPath()
  for(const [i,b] of bends.entries()){
    const length=Math.sqrt(b.d2)
    const count=Math.ceil(length*width/2700)
    for(let j=0;j<count;j++){
      const t=1-(s.time*38/length+(i*37+j*61)%101/101)%1
      const side=width*(.36*Math.sin(i*17+j*41))/length
      const x=b.u+b.dx*t+b.dy*side,y=b.v+b.dy*t-b.dx*side
      ctx.moveTo(x,y)
      ctx.lineTo(x+b.dx*14/length,y+b.dy*14/length)
    }
  }
  ctx.lineWidth=2
  ctx.strokeStyle='#d2fbef80'
  ctx.stroke()
  ctx.translate(log.x,log.y)
  const bark=ctx.createLinearGradient(-log.width/2,0,log.width/2,0)
  bark.addColorStop(0,'#5a371d')
  bark.addColorStop(.35,'#c39353')
  bark.addColorStop(1,'#6d4226')
  ctx.beginPath()
  ctx.roundRect(-log.width/2,-log.length/2,log.width,log.length,10)
  ctx.fillStyle=bark
  ctx.fill()
  ctx.strokeStyle='#382215'
  ctx.lineWidth=4
  ctx.stroke()
  ctx.beginPath()
  for(let i=0;i<38;i++){
    const x=i*29%65-32,y=i*83%260-170
    ctx.moveTo(x,y)
    ctx.quadraticCurveTo(x+5,y+23,x,y+45+i%50)
  }
  ctx.lineWidth=1.5
  ctx.strokeStyle='#4a240997'
  ctx.stroke()
  for(const y of [-146,146]){
    ctx.beginPath()
    ctx.ellipse(0,y,10,17,.25,0,2*Math.PI)
    ctx.strokeStyle='#734121'
    ctx.fillStyle='#5c361b'
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}
