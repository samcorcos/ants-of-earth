import bytes from './heat.json.gz'

export const heat={
  id:'heat',bytes,place:'Oak Hollow',title:'Three plums before the raid',
  label:'2 minutes · foraging orders',panel:'orders',
  story:'Red enters in 16s and can steal sugar at 36s. Keep 8 workers and 3 sugar through the heat. The plum has 3 loads, the peach 29 across hot pavement. Send me → Once commits one worker. Send colony calls free carriers.'
}

export function heatResult(run,w){
  const s=w.nodes.find(n=>n.id==='home').sim
  if(!s||s.over)return 'Oak Hollow fell. Rewind to change who leaves the nest.'
  if(s.history.won)return 'The slab cooled with '+s.sugar+' sugar left. Oak Hollow held through the raid and the heat.'
  const lost=s.history.firsts.setback
  if(!lost||lost.time<run.start)return
  if(s.ants.filter(a=>!a.rival).length<8)return 'Fewer than eight workers remained during the heat.'
  const theft=w.log.find(e=>e.id==='home'&&Math.abs(e.time-lost.time)<1&&e.text.startsWith('Red took '))
  if(theft)return theft.text+'. The pantry fell below 3. Who can stay to guard the entrance?'
  if(w.time-run.start<10&&w.nodes.find(n=>n.id==='home').defense)
    return 'A guard post cost four sugar. The next meal brought the pantry below 3.'
  return 'Sugar fell below 3 before the slab cooled. Try getting a load home sooner.'
}
