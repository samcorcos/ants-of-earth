// node tests/perf-top.js path/to/CPU.*.cpuprofile
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
const profile=JSON.parse(readFileSync(process.argv[2],'utf8'))
const counts=new Map()
for(const {callFrame:f,hitCount=0} of profile.nodes){
  const key=[basename(f.url),f.functionName||'<anonymous>',f.lineNumber+1].join(' ')
  counts.set(key,(counts.get(key)||0)+hitCount)
}
console.log('Self samples of '+profile.samples.length+' total, grouped across callers')
for(const [key,count] of [...counts].sort((a,b)=>b[1]-a[1]).slice(0,25)){
  console.log((100*count/profile.samples.length).toFixed(1).padStart(5)+'% '+key)
}
