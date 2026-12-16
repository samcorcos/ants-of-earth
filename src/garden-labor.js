// A General covering an emergency crop keeps her job. Only assigned
// Nurses can tend deep beds and earn the trained planting discount.
const available=a=>!a.rival&&!a.visiting&&a.auto&&!a.haul&&a.inside
const nurse=a=>available(a)&&a.role==='nurse'
export const helping=a=>a.tending&&a.task==='idle'&&a.role==='general'&&available(a)
export const gardenDuty=(s,a)=>s.lineage?.species==='fungus'&&!s.lineage.economy.deep&&helping(a)
export const workingBed=(s,a)=>nurse(a)||gardenDuty(s,a)
export const nurses=s=>s.ants.filter(nurse).length
export const bedWorkers=s=>s.ants.filter(a=>workingBed(s,a)).length
// Older gardens were always established. Only a new planting starts a wait.
export function awaitingCrop(s){
  const e=s.lineage.economy
  return e.harvestAtPlanting!=null&&e.harvest===e.harvestAtPlanting
}
