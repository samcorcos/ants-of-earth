// Public 2019 National Bridge Inventory points in the same California
// zone II projection as the local map. See tests/hazel-data.py.
import {isWindow,windowAnchor} from './cover.js'

export const crossings=[
  {id:'24C0100',name:'American River',short:'River S',button:'River south',x:505.9979,y:210.6796},
  {id:'24C0189',name:'Folsom South Canal',short:'Canal',x:530.5989,y:223.7187},
  {id:'24 0168',name:'US 50',short:'US 50',x:542.0899,y:238.5938}
]

// A pin identifies the containing window. The nest is the center of its
// western cell, not the listed position of the bridge.
export function hazel(seed){
  if(!isWindow(seed))return
  const [x,y]=windowAnchor(seed)
  return crossings.find(q=>q.x>=x-1&&q.x<x+11&&q.y>=y-3&&q.y<y+5)
}

// The nearer grid window directly above Hazel straddles the river.
// Use the nearest window with both routes entirely north of the line.
// This is a yard near the crossing, never an additional inventory pin.
const north={name:'American River · north side',short:'River N',button:'River north',x:493,y:203}
export const approaches=[north,...crossings]
export function landmark(seed){
  if(!isWindow(seed))return
  const [x,y]=windowAnchor(seed)
  return x===north.x&&y===north.y?north:hazel(seed)
}
