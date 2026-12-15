// Habitat underpaint. Ecology draws active resources, floodwater, danger and
// the high bank separately. These passive details are never collision geometry.
let cached, key
export function drawBiome(ctx,s){
  if(!s.habitat||s.habitat==='home')return
  const id=(s.groundSeed??s.seed)+'-'+s.habitat+'-'+!!s.rival?.seen
  if(!cached||key!==id){
    const layer=document.createElement('canvas')
    layer.width=2400
    layer.height=1650
    const c=layer.getContext('2d')
    c.scale(.75,.75)
    paintBiome(c,s)
    cached=layer
    key=id
  }
  ctx.drawImage(cached,0,0,3200,2200)
}

function paintBiome(c,s){
  let state=((s.groundSeed??s.seed)|0)^93763
  const random=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
  const turn=Math.PI*2
  function spot(x,y,w,h,fill,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,turn)
    c.fillStyle=fill;c.fill()
  }
  function line(x,y,u,v,color,width=1){
    c.strokeStyle=color;c.lineWidth=width
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function shade(x,y,r,hex){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function wash(color){
    c.fillStyle=color;c.fillRect(0,0,3200,2200)
  }
  function rose(){
    shade(8,12,98,'#300d21e3')
    for(let i=0;i<6;i++){
      c.rotate(turn/6)
      spot(0,-42,24,53,'#224420')
      line(0,0,0,-88,'#749340',2)
    }
    for(let i=0;i<18;i++){
      c.rotate(2.38)
      const r=50-i*2.55
      const pigment=c.createLinearGradient(0,-r*1.42,0,0)
      pigment.addColorStop(0,'#ffaf98')
      pigment.addColorStop(.25,'#e75158')
      pigment.addColorStop(1,'#7d112f')
      spot(0,-r,r*.74,r*.49,pigment)
    }
  }
  function fern(){
    for(let k=0;k<3;k++){
      c.rotate(.82)
      line(0,0,0,-144,'#29431f',4)
      for(let i=1;i<13;i++){
        const length=6+14*Math.sin(Math.PI*i/13)
        for(const side of [-1,1]){
          const x=side*length*.83,y=-i*11
          spot(x+2,y+3,length,6,'#0b28087d',-.55*side)
          spot(x,y,length,5,i%2?'#508449':'#669846',-.55*side)
          line(0,y+6,x*1.9,y-7,'#aec75a96',1.2)
        }
      }
      line(0,0,0,-144,'#b1bd60',1.8)
    }
  }
  function yucca(){
    shade(8,10,106,'#5c260db8')
    for(let i=0;i<24;i++){
      c.rotate(2.4)
      const r=92-i*3.15
      c.beginPath()
      c.moveTo(-4,0);c.lineTo(0,-r);c.lineTo(11,-r*.44);c.lineTo(5,0)
      c.fillStyle=i%2?'#657654':'#889265';c.fill()
      c.beginPath()
      c.moveTo(-6,0);c.lineTo(-10,-r*.41);c.lineTo(0,-r)
      c.fillStyle=i%2?'#aca963':'#cbc887';c.fill()
      line(0,-r,3,0,'#3c432779',2)
    }
  }
  function shell(){
    shade(7,7,46,'#633518cd')
    for(let i=0;i<11;i++){
      c.save()
      c.rotate((i-5)*.185)
      const l=58-1.35*Math.abs(i-5)
      line(0,0,0,-l,'#a36d56',9)
      line(1,-2,1,-l,'#edba88',7)
      line(3,-10,3,-l,'#fff3cf',3)
      c.restore()
    }
    spot(0,0,10,5,'#e7c098')
  }
  function reed(){
    shade(0,0,54,'#153e35ce')
    for(let i=0;i<19;i++){
      c.save()
      c.rotate((random()-.5)*2.2)
      const l=45+random()*132
      spot(9,14-l/2,6,l/2,'#1d282030')
      spot(0,-l/2,5,l/2,i%3?'#74894b':'#a3a740')
      line(0,0,0,-l,'#d9e29275',1.5)
      c.restore()
    }
    line(0,0,4,-108,'#57572c',3)
    line(4,-99,5,-134,'#703814',11)
    line(2,-100,3,-133,'#d68752',3)
  }
  function scatter(draw,n,scale,ymax=2200,ymin=0){
    for(let i=0;i<n;i++){
      const x=random()*3200,y=ymin+random()*(ymax-ymin)
      if(Math.hypot(x-s.home.x,y-s.home.y)<234||s.obstacles.some(o=>Math.hypot(x-o.x,y-o.y)<o.r+40))continue
      if(x>1760&&x<2350)continue
      c.save();c.translate(x,y);c.rotate(random()*turn)
      const size=scale*(.42+random()*.72)
      c.scale(size,size)
      draw();c.restore()
    }
  }
  c.lineCap='round'
  switch(s.habitat){
    case 'garden':
      wash('#47642137')
      scatter(rose,49,1.22)
      for(let i=0;i<380;i++){
        const x=random()*3200,y=random()*2200,a=random()*turn
        spot(x+1,y+2,11,6,'#6f24267a',a)
        spot(x,y,11,6,i%3?'#e66166':'#f79583',a)
      }
      break
    case 'creek':
      wash('#13584e51')
      scatter(reed,63,1.1,1550,1300)
      scatter(reed,55,.75,1250)
      for(let i=0;i<1050;i++){
        const x=random()*3200,y=1280+random()*340,w=1+random()*7
        spot(x,y,w*1.4,w,i%3?'#27404396':'#cfcdafbe')
        spot(x-2,y-1,w*.72,w*.32,'#d6f1e69e')
      }
      break
    case 'forest':
      wash('#153b2c69')
      scatter(fern,127,1.1)
      for(let i=0;i<1300;i++){
        const x=random()*3200,y=random()*2200
        line(x,y,x+38*random()-20,y+50*random()-22,'#d3b7757c',2)
      }
      break
    case 'desert':
    case 'coast':{
      const beach=s.habitat==='coast'
      wash(beach?'#ffe8b3b0':'#eea552ab')
      for(let i=0;i<760;i++){
        const x=random()*3200,y=random()*2200
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+98,y-19,x+118,y-37)
        c.lineWidth=3+random()*14
        c.strokeStyle=i%2?'#ffecb329':'#9e63251d'
        c.stroke()
      }
      for(let i=0;i<17000;i++)spot(random()*3200,random()*2200,.5+2*random(),1,i%2?'#f6f4d384':'#915a334b')
      if(beach){
        scatter(shell,123,.65)
        scatter(shell,74,.8,1560,1350)
      }else scatter(yucca,50,1.25)
      break
    }
    case 'house':
      for(let y=0;y<2200;y+=170){
        const tone=c.createLinearGradient(0,y,0,y+170)
        tone.addColorStop(0,'#573320')
        tone.addColorStop(.045,'#dfac69')
        tone.addColorStop(.66,'#c78d52')
        tone.addColorStop(.97,'#ab713e')
        tone.addColorStop(1,'#4c2817')
        c.fillStyle=tone;c.fillRect(0,y,3200,170)
        for(let j=0;j<280;j++){
          const x=random()*3200,v=y+random()*170
          c.strokeStyle=j%2?'#73431e21':'#ffe2b329'
          c.lineWidth=random()*3+.5
          c.beginPath();c.moveTo(x,v)
          c.bezierCurveTo(x+120,v-21,x+120,v+20,x+320,v)
          c.stroke()
        }
        for(let x=random()*880;x<3200;x+=880){
          line(x,y,x,y+170,'#6b3a23c8',5)
          for(const dy of [30,140]){
            spot(x+31,y+dy,10,10,'#563e32')
            spot(x+30,y+dy-1,8,8,'#7e7a6c')
            line(x+26,y+dy-6,x+34,y+dy+5,'#473e33',3)
          }
        }
      }
      for(let i=0;i<780;i++){
        const x=random()*3200,y=random()*2200
        spot(x,y,3,3,'#69441d')
        spot(x,y-2,3,3,'#ffde93')
      }
      // Oversized brass fasteners replace the exposed stones on the kitchen floor.
      for(const {x,y,r} of s.obstacles){
        shade(x+14,y+18,r*1.55,'#261208ea')
        spot(x+8,y+9,r,r*.97,'#804017')
        const crust=c.createRadialGradient(x-r*.44,y-r*.55,0,x,y,r)
        crust.addColorStop(0,'#ffefc6');crust.addColorStop(.46,'#ccac76');crust.addColorStop(.82,'#987848');crust.addColorStop(.87,'#6c5531');crust.addColorStop(.94,'#cda676');crust.addColorStop(1,'#947147')
        spot(x,y,r,r*.96,crust)
        c.save()
        c.translate(x,y)
        c.rotate(random()*turn)
        c.lineCap='butt'
        for(let i=0;i<2;i++){
          c.rotate(turn/4)
          line(-r*.6,r*.04,r*.6,r*.04,'#e0be87',r*.27)
          line(-r*.6,0,r*.6,0,'#3b2a1f',r*.24)
        }
        c.restore()
      }
      break
    default:return
  }
  // Reveal the actual obstacle faces and entrances, leaving their contact
  // shadows intact. Keep the concrete readable even on the indoor threshold.
  c.globalCompositeOperation='destination-out'
  for(const o of [...(s.habitat==='house'?[]:s.obstacles),{...s.home,r:74},...(s.rival?.seen?[{...s.rival,r:43}]:[])]){
    const radius=o.r*1.32
    const g=c.createRadialGradient(o.x,o.y,o.r*.91,o.x,o.y,radius)
    g.addColorStop(0,'#000');g.addColorStop(1,'#0000')
    c.fillStyle=g
    c.fillRect(o.x-radius,o.y-radius,radius*2,radius*2)
  }
  c.transform(1,0,.054,1,1820.6,0)
  c.fillStyle='#000';c.fillRect(0,0,350,2200)
}
