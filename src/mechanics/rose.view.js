// A serrated leaflet, with darker veins on the lower face. Backdrop is
// cached once. Only the insects, droplets and small warning ring animate.
let leaves
function leafShade(){
  if(leaves)return leaves
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1080
  const c=canvas.getContext('2d')
  c.translate(540,540);c.scale(3,3)
  c.lineCap='round'
  const branch=new Path2D('M-138 167Q-20 1 36 -39T136 -166')
  for(const [color,width] of [['#12200c',13],['#4c6329',10],['#8e9c3c',5]]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(branch)
    c.translate(-.8,-.9)
  }
  for(const [x,y,a,l] of [[-55,70,2.8,112],[-43,48,.61,127],[53,-58,-2.69,104],[47,-49,-.21,123],[5,2,2.91,138],[-9,6,.13,140]]){
    c.save();c.translate(x,y);c.rotate(a);c.scale(l/138,l/138)
    const outline=new Path2D()
    const edge=i=>41*Math.sin(Math.PI*i/17)**.88
    for(const direction of [-1,1]){
      outline.moveTo(0,0)
      for(let i=1;i<=17;i++){
        outline.lineTo(8*i-3,direction*(edge(i-1)-2))
        outline.lineTo(8*i,direction*edge(i))
      }
      outline.lineTo(0,0)
    }
    c.save()
    c.shadowBlur=23;c.shadowColor='#081304bc';c.shadowOffsetY=14
    c.fillStyle='#223319';c.fill(outline);c.restore()
    const g=c.createLinearGradient(0,-45,5,43)
    g.addColorStop(0,'#486129');g.addColorStop(.36,'#71963f')
    g.addColorStop(.49,'#536d2d');g.addColorStop(.5,'#374921')
    g.addColorStop(.81,'#45652b');g.addColorStop(1,'#263e1e')
    c.fillStyle=g;c.fill(outline);c.strokeStyle='#c8c66173';c.lineWidth=.8;c.stroke(outline)
    for(const dir of [-1,1])for(let i=3;i<17;i++){
      c.beginPath();c.moveTo(8*i-24,0)
      c.quadraticCurveTo(8*i-6,dir*edge(i)*.58,8*i,dir*edge(i))
      c.strokeStyle=i%2?'#d1d76b65':'#8ab65661';c.lineWidth=.75;c.stroke()
    }
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(85,2,134,0)
    c.lineWidth=1.65;c.strokeStyle='#afbf62';c.stroke()
    c.restore()
  }
  leaves=canvas
  return canvas
}
function hunter(c,b,t,side,travel,held){
  c.save()
  const d=held?Math.max(58,travel):travel
  const x=(d*.64+33+Math.sin(d*.052)*5)*side,y=(-d*.77-24+Math.sin(t*2)*3)*side
  c.translate(x,y)
  c.rotate((side===1?2.19:-.95)+(b.retreat?Math.PI:0)+Math.cos(t*5)*.09)
  function spot(x,y,rx,ry,color){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  spot(-2,-2,20,15,'#0f180bbb')
  c.lineWidth=1.6;c.strokeStyle='#21150a'
  for(const dir of [-1,1]){
    for(let i=0;i<3;i++){
      const step=Math.sin(t*17+Math.PI*i)*dir
      c.beginPath();c.moveTo(i*8-8,dir*5);c.lineTo(i*11-10+step,dir*13)
      c.lineTo(i*16-14+3*step,dir*(15+step));c.stroke()
    }
    c.beginPath();c.moveTo(15,dir*2);c.lineTo(22,dir*7);c.stroke()
  }
  spot(15,0,5,6,'#251912');spot(10,0,8,11,'#251912')
  for(const dir of [-1,1])spot(12,dir*6,3.1,3,'#fff5ca')
  const g=c.createRadialGradient(-7,-5,1,-4,0,16)
  g.addColorStop(0,'#ffad66');g.addColorStop(.53,side===1?'#ff4428':'#f48224');g.addColorStop(1,'#891b0e')
  spot(-4,0,14,12,g)
  c.fillStyle='#60160a';c.fillRect(-18,-.6,27,1.25)
  spot(5,0,3.4,3.4,'#251812')
  for(const d of [-1,1])for(const [x,y] of [[2,7],[-6,4],[-11,8]])spot(x,y*d,2.35,2.35,'#21160c')
  spot(-9,-6,3,1.65,'#fff0b68f')
  c.restore()
}

export function drawRose(c,s){
  const e=s.ecology,r=e.rose,stem=s.foods[3],b=r?.beetle,t=s.time
  c.save()
  c.translate(stem.x,stem.y)
  c.drawImage(leafShade(),-180,-180,360,360)
  function oval(x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  const positions=[[-36,11],[43,13],[-23,-28],[25,35],[-23,37],[34,-21]]
  for(let i=0;i<positions.length;i++){
    const [x,y]=positions[i]
    c.save()
    c.translate(x,y)
    c.rotate((x>0?Math.PI:0)+Math.sin(t*.67+i*3)*.14)
    if(i<(r?.aphids??4)){
      oval(0,2,9,6,'#202214bb')
      c.strokeStyle='#31281b';c.lineWidth=1
      for(const dir of [-1,1]){
        for(const [a,b] of [[7,12],[3,5],[1,-1],[-3,-7],[-6,-10]]){
          c.beginPath();c.moveTo(a,dir*2);c.lineTo(b+Math.sin(t*3+i),dir*(a===-6?5:8));c.stroke()
        }
      }
      oval(-2,0,7,5.3,i%2?'#a6c743':'#b7d360')
      oval(-3,-1.8,4.8,2,'#e7ee87')
      oval(5.5,0,3.5,3.4,'#8eae3a')
      for(const d of [-1,1])oval(6.4,d*2.1,.9,.95,'#241b10')
    }
    if(i<stem.amount){
      const size=4.7+Math.sin(t*2+i)*.5
      if(i<r?.fresh){
        c.beginPath();c.arc(-15,0,size+2.5,0,Math.PI*2)
        c.lineWidth=1.55;c.strokeStyle='#fffad0';c.stroke()
      }
      oval(-15,1,size+1,size+1,'#512d1270')
      oval(-15,0,size,size,'#eaa127')
      oval(-16,-1,size*.76,size*.8,'#ffe775')
      oval(-17,-2,1.47,1.34,'#ffffe8')
    }
    c.restore()
  }
  if(b){
    const travel=Math.max(0,b.distance+(b.retreat?17:-13)*(e.fraction||0))
    hunter(c,b,t,1,travel,b.pair&&e.guarded)
    if(b.pair){
      hunter(c,b,t,-1,travel,false)
      if(!b.retreat&&r.guards<2){
        c.beginPath();c.arc(-73,6,11+2*Math.sin(t*4),0,Math.PI*2)
        c.strokeStyle='#fff2ad';c.lineWidth=2.2;c.stroke()
        c.fillStyle='#152617ef';c.beginPath();c.roundRect(-103,25,60,19,9);c.fill()
        c.fillStyle='#fff3be';c.textAlign='center';c.textBaseline='middle'
        c.font='bold 12px Arial';c.fillText('Guard',-73,35)
      }
    }
  }
  c.restore()
}
