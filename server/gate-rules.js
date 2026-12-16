// Pure rules shared with the field panel. They use only visible values.
// Count the owner's other nests separately before offering a last rally.
export const claimSize=5, rallyStock=12, richYield=3, guardReserve=5
export const nextHarvestAt=tick=>15*(Math.floor(tick/15)+1)
export function canRally(p,n,tick,remaining=n.guard){
  return p.policy==='guard' && n.mustered && !(n.readyAt>tick) && remaining<claimSize &&
    (p.relief??2)>0 && p.stock>=rallyStock
}

export const shift=Object.freeze({start:12,pair:5,reserve:12,below:9})
export function nurseCost(p,n,tick,stock) {
  return p.duty?.to===n.id && p.duty.until>tick && n.siegeUntil>tick &&
    n.guard<shift.below && stock>=shift.reserve+shift.pair?shift.pair:0
}

// Germination follows the regional clock, even if a nearby hollow gets
// wet at a different time. A seed arriving exactly on the pulse waits.
export function rainAfter(tick,region,latitude){
  const period=region<4?120:600
  const rain=region<4?60:latitude<0?300:0
  return tick+period-((tick+period-rain)%period)
}
