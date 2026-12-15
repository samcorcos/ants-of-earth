// Parse a local gameplay record. Never execute recorded controls.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const labels={
  delivery:'First delivery',dig:'First dig started',death:'First worker lost',
  rival:'First rival sighting',solo:'Worker 02 started an autonomous forage',
  attention:'Worker 02 followed or inspected',offLine:'Direct trip off the peach line',
  idle:'First minute without control input while unpaused'
}

export function timeline(data){
  if(data?.version!==1||!Array.isArray(data.events)||data.events[0]?.kind!=='start')
    throw Error('Expected an Ants of Earth recorder export')
  const rows=['Session elapsed | Nest age | Observation']
  let run=0,first,solo
  const observed=()=>{
    if(!first)return
    const absent=Object.keys(labels).filter(k=>!first.has(k))
    if(absent.length)rows.push('Unobserved in segment · '+absent.map(k=>labels[k]).join(', '))
  }
  for(const e of data.events){
    if(!Number.isFinite(e?.wall)||!Number.isInteger(e.tick))throw Error('Missing event time')
    const print=msg=>rows.push(clock(e.wall)+' | '+clock(e.tick/30)+' | '+msg)
    if(['start','restart','visit','restore'].includes(e.kind)){
      observed()
      first=new Set()
      solo=null
      const label=e.kind==='visit'?'Nest change':e.kind==='restore'?'Restored save':'Attempt '+(++run)
      print(label+' · seed '+Number(e.seed))
      continue
    }
    if(e.kind==='pause')print('Pause ended after '+clock(e.seconds))
    if(e.kind==='stop')print('Recording stopped')
    if(e.kind==='limit')print('Event limit reached. Subsequent events missing.')
    if(e.kind==='solo')solo=e
    if(e.kind==='offLine'&&e.afterSolo&&solo){
      print('Off line '+clock(e.wall-solo.wall)+' after solo departure ('+clock((e.tick-solo.tick)/30)+' game time)')
      solo=null
    }
    if(!Object.hasOwn(labels,e.kind)||first.has(e.kind))continue
    first.add(e.kind)
    print(labels[e.kind])
  }
  observed()
  rows.push('Follow, Inspect and walking away are cues for review. Confirm intent from observation.')
  return rows.join('\n')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    if(!process.argv[2])throw Error('Usage: node tests/replay.js session.json')
    console.log(timeline(JSON.parse(readFileSync(process.argv[2],'utf8'))))
  }catch(error){
    console.error('Cannot read session. '+error.message)
    process.exitCode=1
  }
}
