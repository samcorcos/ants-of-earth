import {drawRose} from './rose.view.js'

export function drawWatch(c,s){
  const m=s.mesquite
  if(!m?.report||m.report.at!==m.age)return
  drawRose(c,{time:s.time,ecology:m,foods:{3:s.foods[m.id]}})
}
