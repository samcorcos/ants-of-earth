import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {load} from '../src/save.js'
import {site,visit} from '../src/campaign.js'
import {queenOrder,queenHTML} from '../src/queens.js'
import {lineageHTML,inherit} from '../src/lineage.js'
import {nextFamilySeed} from '../src/descent.js'
for(const choice of ['0','1']){
 const {s,realm:w}=load(gunzipSync(readFileSync('src/turns/rose.json.gz')).toString())
 site(w).sim=s
 visit(w,'forest')
 const n=site(w),a=n.sim
 const ancestry=l=>lineageHTML({...a,lineage:l}).split('Ancestry · ')[1].split('</ol>')[0].replace(/<[^>]+>/g,' ')
 console.log('before',a.sugar,a.protein,a.stats,a.lineage.generation,ancestry(a.lineage))
 console.log(queenOrder(w,choice))
 console.log('after',a.sugar,a.protein,ancestry(a.lineage),queenHTML(w,n).includes('Queen replacements'))
 const child=inherit(a.lineage,'creek','mixed',nextFamilySeed(a))
 console.log('hypothetical daughter',child.generation,child.genes.climate,ancestry(child))
}
