import {relayPicker} from './relay-duty.js'
export function inboundSugar(s){
  const workers=s.ants.filter(a=>!a.rival&&a.load==='sugar'&&!relayPicker(s,a))
  if(!workers.length)return ''
  const more=workers.length-1
  return 'Worker '+String(workers[0].number).padStart(2,'0')+(more?' and '+more+' more carry':' carries')+' sugar. '
}
