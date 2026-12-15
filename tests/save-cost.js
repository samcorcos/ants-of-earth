// node tests/save-cost.js /tmp/late.json
import {readFileSync} from 'node:fs'
import {dump,load} from '../src/save.js'
const d=load(readFileSync(process.argv[2],'utf8'))
const sites=d.realm.nodes.filter(n=>n.owner==='us').length
if(sites!==7)throw Error('Expected a seven-nest campaign')
const samples=[]
let size
for(let i=0;i<65;i++){
  const start=process.cpuUsage()
  const raw=dump(d)
  const {user,system}=process.cpuUsage(start)
  if(i>=5)samples.push((user+system)/1000)
  size=Buffer.byteLength(raw)
}
samples.sort((a,b)=>a-b)
console.log({sites,size,medianCpuMs:samples[30],p95CpuMs:samples[56]})
