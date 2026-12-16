import {dist} from './terrain.js'

// Physical loads leave immediately. A worker needs a fresh view before
// the colony can revise its account or cancel the last collection.
export const cacheCount=r=>r.loads.length+(r.unseen||0)
export const cacheSeen=(s,r,thief)=>s.ants.some(a=>!a.rival&&!a.inside&&
  dist(a,r.cache)<380&&(!thief||dist(a,thief)<380))
