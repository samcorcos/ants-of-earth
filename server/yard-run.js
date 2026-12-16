// The private practice map uses no coordinates or resources from solo play.
// Replay just nine clicks. The same trace must survive the server's rules
// for this colony regardless of what the browser displays.
const routes={a:'afan',b:'bpbn'}
const links={n:'nab',a:'naf',b:'nbp',f:'a',p:'b'}
export function yardRun(id,path){
  if(typeof path!=='string'||path.length>9)return null
  const variant=(id-1)%4
  const value=variant<2?{f:4,p:3}:{f:3,p:4}
  const lane=path[0],route=routes[lane]
  if(path&&(!route||!route.startsWith(path.slice(0,4))))return null
  const red=variant%2?lane:'n'
  const state={value,red,at:'n',sugar:0,load:0,choices:'ab',step:0}
  if(!path)return state
  const crop=route[1]
  state.route=route
  const first=value[crop]
  if(path.length<=4){
    state.at=path.at(-1)
    if(path.length===4)state.sugar=first
    else if(path.length>=2)state.load=first
    state.choices=route[path.length]??'t'
    return state
  }
  if(path[4]!=='t')return null
  state.sugar=first
  state.sister='n'
  state.carry=0
  for(const point of path.slice(5)){
    const prev=state.at
    if(point===crop||!links[prev].includes(point))return null
    state.at=point
    state.sister=route[state.step++]
    // The last few drops along the stem take a full step to gather.
    if(!state.load&&point===prev&&(point==='a'||point==='b'))state.load=1
    if(!state.load&&point!==crop&&value[point])state.load=value[point]
    if(point==='n'){
      state.sugar+=state.load
      state.load=0
    }
    if(state.step===2){
      state.carry=first
      state.blocked=red===point
      if(!state.blocked){
        if(red==='n'){
          state.lost=Math.min(4,state.sugar)
          state.sugar-=state.lost
        }else{
          state.lost=state.carry
          state.carry=0
        }
      }
    }
    if(state.step===4){
      state.delivered=state.carry
      state.sugar+=state.carry
      state.carry=0
      state.won=state.sugar>=7&&state.delivered>0
    }
  }
  state.choices=state.step===4?'':links[state.at].replace(crop,'')
  return state
}
