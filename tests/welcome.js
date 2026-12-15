// A real post-heat colony and daughter. The first founder has just landed.
import {pathToFileURL} from 'node:url'
import {campaign,advance,launch,site,visit} from '../src/campaign.js'
import {step} from '../src/sim.js'
import {recordHistory} from '../src/history.js'
import {mature} from './mature.js'

export function run(w,seconds){
  for(let i=0;i<seconds*30;i++){
    const s=site(w).sim
    step(s)
    recordHistory(s)
    advance(w,1/30)
  }
}
export function daughter(){
  const w=campaign(mature().s)
  launch(w,'house',0)
  run(w,36)
  if(!visit(w,'house'))throw Error('No receiving nest')
  return w
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const realm=daughter(), here=site(realm)
  const s=here.sim
  delete here.sim
  console.log(JSON.stringify({s,realm,muted:true,scents:true}))
}
