// Equirectangular coordinates in the bundled Natural Earth artwork.
// Travel and the ends of the fine leader lines always use these anchors.
export const point=r=>[(180+r.lon)*2.5,(90-r.lat)*2.5]

// Start the four Sacramento buttons on different sides of their nearly
// coincident anchors. Let neighboring labels share the displacement.
const local=[[-1.12,.10],[.70,-.68],[.67,.59],[-.55,1.05]]
export function placePins(regions,gap,extra=0){
  const inset=gap/2
  const targets=regions.map(r=>{
    const [x,y]=point(r),[u,v]=local[r.id]??[0,0]
    return [x+gap*u,y+gap*v]
  })
  const pins=targets.map(p=>p.slice())
  // Ease toward each anchor, then make the last passes for spacing only.
  // Label positions depend on the public region list, never on ownership.
  for(let round=0;round<120;round++){
    const pull=Math.max(0,.07*(1-1.4*round/120))
    let overlap=0
    for(let i=0;i<pins.length;i++){
      const a=pins[i]
      a[0]+=(targets[i][0]-a[0])*pull
      a[1]+=(targets[i][1]-a[1])*pull
      for(let j=0;j<i;j++){
        const b=pins[j],x=a[0]-b[0],y=a[1]-b[1],s=x*x+y*y
        if(s>=gap*gap)continue
        const d=Math.sqrt(s)
        overlap=Math.max(overlap,gap-d)
        const push=d ? .55*(gap-d)/d : 0
        const dx=d?x*push:inset,dy=y*push
        a[0]+=dx
        a[1]+=dy
        b[0]-=dx
        b[1]-=dy
      }
    }
    for(const p of pins){
      p[0]=Math.min(900-inset,Math.max(inset,p[0]))
      p[1]=Math.min(450+extra-inset,Math.max(inset-extra,p[1]))
    }
    if(!pull&&overlap<.05)break
  }
  return pins
}

let cache
export function worldPins(regions){
  // Polls only change the colors and counts. Cache a single layout,
  // including the smaller variants, and let CSS handle a live resize.
  const key=regions.map(r=>[r.id,r.lat,r.lon].join(',')).join(';')
  if(cache?.key===key)return cache
  const styles=regions.map(()=>'')
  let lines=''
  for(const [mode,gap,extra] of [['wide',48,0],['small',68,0],['tiny',85,44]]){
    const pins=placePins(regions,gap,extra)
    let path=''
    for(const [i,[px,py]] of pins.entries()){
      const [x,y]=point(regions[i])
      styles[i]+='--'+mode+'-x:'+(px/9).toFixed(4)+'%;--'+mode+'-y:'+(py/4.5).toFixed(4)+'%;'
      if(Math.hypot(px-x,py-y)>1)path+='M'+x+' '+y+'L'+px.toFixed(2)+' '+py.toFixed(2)
    }
    lines+='<path class="pins-'+mode+'" d="'+path+'"/>'
  }
  return cache={key,styles,lines}
}
