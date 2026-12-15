// Conditional inheritance only. No simulated food, growth or travel.
import {createLineage,inherit} from '../src/lineage.js'
import {broodOdds,hatchFrame,nextFamilySeed,strong} from '../src/descent.js'

for(const choice of ['single','light','strong','many']){
  const result={choice,firstLarge:0,firstThreeLarge:0,firstThreeSmall:0,largeImpossible:0}
  for(let i=0;i<1024;i++){
    const seed=(42+7919*i)%100000
    const mother=createLineage('trail',seed)
    if(choice!=='single')mother.investment=choice
    const draw=nextFamilySeed({seed})
    const lineage=inherit(mother,'garden','shade',draw)
    const family={seed:(draw+0x85ebca6b)>>>0,lineage} // Garden is destination 1
    const sisters=[1,2,3].map(number=>{
      const a={number,career:{}}
      hatchFrame(family,a)
      return a
    })
    if(strong(sisters[0]))result.firstLarge++
    if(sisters.some(strong))result.firstThreeLarge++
    if(sisters.some(a=>a.career.frame.size===-1))result.firstThreeSmall++
    if(!broodOdds(lineage.family).large)result.largeImpossible++
  }
  console.log(result)
}
