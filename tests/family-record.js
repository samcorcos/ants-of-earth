// node tests/family-record.js DIR [ROSE-DIR]
// Use the archives from cohort-field.js and optionally native-arrival.js.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {site} from '../src/campaign.js'
import {lineageHTML} from '../src/lineage.js'
import {inspectorHTML} from '../src/roles.js'
import {restore} from './cultivar-run.js'

const [,,dir,rose]=process.argv
const load=(root,key)=>restore(readFileSync(join(root,key+'.json')))
const page=(w,id,numbers)=>{
  const s=site(w,id).sim,html=lineageHTML(s)
  const list=html.match(/Workers here from this generation’s brood · ([^<]+)/)?.[1]
  assert.equal(list,numbers,id)
  const shown=s.ants.filter(a=>!a.rival&&!a.visiting)
  const rows=html.split('<p class="family-members">').slice(1).map(p=>p.split('</p>')[0])
  for(const a of shown){
    const matching=rows.filter(r=>r.includes('data-act="inspect:'+a.id+'"'))
    assert.equal(matching.length,1,'Expected one family entry for #'+a.number)
    const record=matching[0]
    assert.ok(record.includes('aria-label="Inspect Worker '+a.number+'">#'+a.number+'</button>'))
    const inspection=inspectorHTML(s,a,()=>'',()=>'')
    if(a.career.frame?.genes){
      const [m,p]=a.career.frame.genes.map(h=>h.toString(2).padStart(4,'0'))
      assert.ok(record.includes(m+' / '+p))
      assert.ok(inspection.includes('Maternal '+m+' · paternal '+p))
    }
    if(a.origin&&a.career.homeSeed!==s.seed)assert.ok(record.includes('Migrant from '+a.origin))
    if(record.includes('This family')){
      assert.equal(a.career.inherited?.generation??s.lineage.generation,s.lineage.generation)
      assert.ok(!a.origin||a.career.homeSeed===s.seed)
    }
  }
  console.log(Math.round(w.time),id,s.lineage.generation,'local births still here',list)
  return html.replace(/<[^>]+>/g,'')
}

const first=load(dir,'open-choose')
const a=page(first,'home','none')
assert.match(a,/0% small · 75% large by inheritance/)
assert.match(a,/Queen 1111 \/ 1001 · sire 1101/)
assert.match(a,/#11 · Migrant from Rose Garden · Gen 1 · 0011 \/ 1110/)

const after=load(dir,'close-pair')
page(after,'home','#17, #18')
page(after,'creek','#8')
page(after,'forest','#2, #3')

const again=load(dir,'close-local-1260')
const b=page(again,'home','none')
assert.match(b,/0% small · 0% large by inheritance/)
assert.match(b,/Queen 1101 \/ 1101 · sire 1001/)
assert.match(b,/#26 · Earlier family · Gen 1 · 1101 \/ 1101/)
assert.match(b,/Large residents #17, #18, #20, #21, #22, #24, #25, #26/)
if(rose){
  page(load(rose,'native-shade-0'),'garden','#1, #2, #3')
  page(load(rose,'native-shade-1'),'garden','#1, #2, #4')
  page(load(rose,'native-shade-3'),'garden','#1, #2, #6')
}
