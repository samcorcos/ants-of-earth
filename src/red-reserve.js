// Foraging response, not a second pantry. Close arrivals under local
// weather stress stimulate further trips. Ants still have to find, carry
// and defend every load. Replacement queens inherit no local reports.
const ordinary = 12
const ceiling = 44

export function redReceipt(s,a){
  if(!a.rival||a.visiting||a.load!=='sugar'||!s.climate?.level)return
  const intel=s.rival.intel
  const signal=intel.reserve??={goal:ordinary,last:-100}
  const quick=s.time-signal.last<=20
  signal.last=s.time
  signal.goal=Math.max(ordinary,Math.min(ceiling,signal.goal+(quick?4:-2)))
}

export function redGoal(s){
  const base=s.rival.intel?.reserve?.goal??(s.rival.reserve||ordinary)
  const report=s.border&&!s.border.done&&s.rival.intel?.board?.[s.border.food]
  if(s.rival.flight)return Math.max(base,18)
  return report?.foreign&&s.time-report.at<120?Math.max(base,18):base
}

export function redReserveNote(s){
  // Report visible traffic only. A recently seen nest is no license to
  // disclose its stores, reports or the locations of its scouts.
  if(!s.climate?.level)return ''
  let carriers=0
  for(const a of s.ants){
    if(a.rival&&!a.visiting&&a.visible&&!a.inside&&a.load==='sugar'&&++carriers===2)
      return 'Two Red carriers. Fast returns encourage stockpiling. Guard the fruit to slow them down.'
  }
  return ''
}
