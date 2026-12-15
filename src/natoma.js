// Lake Natoma. Public NHD shoreline in the Fair Oaks projection. See
// research/natoma.md for the crop, permissions and fictional drawdown.
export const lakeFrame={x:556.6,y:155.4,scale:.004}
export const lakeSeed=38642723
export const shore=[
  [-475,1350],[225,925],[675,800],[925,725],[1475,725],[1600,775],
  [1100,900],[750,1075],[650,1175],[850,1350],[1325,1225],[1350,1625],
  [1200,1800],[525,2000],[-25,2425]
]

// The NHD lake lies to the left. The edge joining the endpoints is fully
// outside the board. Seasonal recession exposes the margin as sticky mud.
export function muddy(x,y){
  if(x>=1600||y<725)return false
  let wet=false
  for(let i=1;i<shore.length;i++){
    const [a,b]=shore[i-1],[c,d]=shore[i]
    if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))wet=!wet
  }
  return wet
}
export const wetEmpty=.42,wetLoaded=.12
export function marshPace(x,y,loaded){
  return muddy(x,y)?(loaded ? wetLoaded : wetEmpty):1
}

export function prepareNatoma(s){
  s.mode='natoma'
  // Open the turn around the point. Keep the path easy enough to read
  // that a player can choose a dry detour from the aerial projection.
  s.obstacles=s.obstacles.filter(o=>!(o.x===1490&&o.y===810))
  const fall=(id,x,y,n)=>Object.assign(s.foods[id],{x,y,amount:n,max:n})
  fall(0,1460,1060,3)
  fall(3,945,1475,18)
  fall(10,1300,540,32)
}

export function drawSilt(c){
  c.save()
  const edge=new Path2D()
  for(const [x,y] of shore)edge.lineTo(x,y)
  c.lineJoin=c.lineCap='round'
  for(const [color,w] of [['#30291b8c',51],['#d6bb7e',30],['#e5d392',10]]){
    c.strokeStyle=color;c.lineWidth=w;c.stroke(edge)
  }
  c.save()
  c.clip(edge)
  const shade=c.createLinearGradient(1050,750,120,1650)
  shade.addColorStop(0,'#343a2aeb')
  shade.addColorStop(.47,'#34453fe0')
  shade.addColorStop(1,'#1b3834e0')
  c.fillStyle=shade;c.fillRect(0,0,1700,2200)
  for(const [color,w] of [['#b092663b',226],['#cbb38132',117],['#5443248a',34]]){
    c.strokeStyle=color;c.lineWidth=w;c.stroke(edge)
  }
  let seed=784
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<3500;i++){
    const x=random()*1600,y=720+random()*1480
    if(!muddy(x,y))continue
    const a=random()*2-.7,r=random()**4*21+1
    c.beginPath();c.ellipse(x,y,r,r*.5,a,0,2*Math.PI)
    c.fillStyle=i%3?'#12232258':'#bdcf9b32';c.fill()
    c.beginPath();c.ellipse(x,y,r,r*.5,a,0,Math.PI*.77)
    c.lineWidth=r*.07+.3;c.strokeStyle='#ede7c453';c.stroke()
  }
  c.restore()
  // Break the strand line with reeds, cast shadows and seed heads.
  for(let i=1;i<shore.length;i++){
    const [x,y]=shore[i-1],[u,v]=shore[i]
    const n=Math.ceil(Math.hypot(u-x,v-y)/48)
    for(let j=0;j<n;j++){
      const a=(j+random())/n
      const px=x+(u-x)*a,py=y+(v-y)*a
      if(Math.hypot(px-1150,py-1200)<108||Math.hypot(px-1600,py-775)<120||random()<.34)continue
      c.save();c.translate(px,py)
      for(let m=0;m<10;m++){
        const d=random()*90-45,h=12+random()*45
        c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(d*.2,-h*.8,d,-h)
        c.lineWidth=m%2?3:5
        c.strokeStyle=['#59672c','#888034','#9aa455','#344d2c','#daa852'][m%5];c.stroke()
        if(m===7){
          c.beginPath();c.ellipse(d,-h,3,10,d/55,0,2*Math.PI)
          c.fillStyle='#783f22';c.fill()
        }
      }
      c.restore()
    }
  }
  c.restore()
}
