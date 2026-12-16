// Keep the usual Node summary. On Actions, point to the failed case
// even if the job log is not downloadable. Never publish a request,
// assertion payload, seed state or dynamically generated title here.
import {spec} from 'node:test/reporters'
import {Readable} from 'node:stream'
import {relative} from 'node:path'

export function location({type,data}){
  if(type!=='test:fail'||data.todo||!data.file)return
  const file=relative(process.cwd(),data.file)
  if(!/^tests\/[a-z0-9_.-]+\.test\.js$/.test(file))return
  const line=Number.isSafeInteger(data.line)&&data.line>0?data.line:1
  return '::error file='+file+',line='+line+'::Node case failed at '+file+':'+line+'\n'
}

export default async function* report(events){
  // Process one stream so that the ordinary verdict and the annotation
  // always describe the very same run.
  async function* annotate(){
    for await(const event of events){
      const line=location(event)
      if(line)process.stdout.write(line)
      yield event
    }
  }
  const source=process.env.GITHUB_ACTIONS==='true'?annotate():events
  yield* Readable.from(source).pipe(spec())
}
