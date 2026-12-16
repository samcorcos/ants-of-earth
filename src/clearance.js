// Read the fixed cards after layout, not once per label or worker. The
// handoff is mounted on demand. Other cards use the hidden attribute.
const fixed=['goal','opening','distress','birth','trip','status','dock','radar']
let cards=[],observer,live
function measure(){
  cards=[]
  for(const id of fixed){
    const rect=document.getElementById(id).getBoundingClientRect()
    if(rect.width&&rect.height)cards.push(rect)
  }
  const inset=live?.getBoundingClientRect()
  if(inset?.width&&inset.height)cards.push(inset)
}
export function watchCards(){
  if(!observer){
    observer=new ResizeObserver(measure)
    observer.observe(document.getElementById('game'))
    for(const id of fixed)observer.observe(document.getElementById(id))
  }
  const next=document.getElementById('handoff')||document.getElementById('welcome')
  if(next!==live){
    if(live)observer.unobserve(live)
    live=next
    if(live)observer.observe(live)
    else measure()
  }
}
export function covered(x,y,rx,ry,areas=cards){
  return areas.some(b=>x+rx>b.left&&y+ry>b.top&&x-rx<b.right&&y-ry<b.bottom)
}

// Only move labels that land beneath a card. Keep the chamber itself
// and its entrance in place. Pointer and drawing share the same result.
export function clearNestCards(targets,w,h,k,areas=cards){
  if(!areas.length)return
  for(const p of targets){
    const rx=(p.type==='exit'?76:94)*k,ry=(p.progress!=null?32:26)*k
    if(!covered(p.x,p.y,rx,ry,areas))continue
    const free=(x,y)=>x>rx&&x<w-rx&&y>ry+(h<=520?50:w<=900?60:76)&&y<h-ry&&
      !covered(x,y,rx,ry,areas)&&!targets.some(q=>q!==p&&(
        Math.abs(x-q.x)<rx+82*k&&Math.abs(y-q.y)<ry+27*k||
        Math.hypot(x-q.cx,(y-q.cy)*1.65)<q.r))
    search:for(let d=8;d<=300;d+=8){
      for(const [x,y] of [[p.x,p.y+d],[p.x+d,p.y],[p.x-d,p.y],[p.x,p.y-d],
        [p.x+d,p.y+d],[p.x-d,p.y+d],[p.x+d,p.y-d],[p.x-d,p.y-d]]){
        if(free(x,y)){
          p.x=x
          p.y=y
          break search
        }
      }
    }
  }
}

// In Survey the source may be visible even when a remote alarm covers its
// name. Only use the opposite side if the whole label has room there.
export function surveyLabel(x,y,offset,width,w,h,labels,areas=cards){
  const top=y+offset,bottom=y-offset,rx=width/2+4
  if(offset>=0||x<rx||x>w-rx||y<74||bottom>h-18||
     !covered(x,top,rx,18,areas)||covered(x,y,0,0,areas)||
     covered(x,bottom,rx,18,areas))return top
  if(labels.some(l=>Math.abs(x-l.x)<rx+l.width/2&&Math.abs(bottom-l.y)<34))return top
  return bottom
}
