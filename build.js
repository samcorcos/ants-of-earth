import {build} from 'esbuild'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
const bundle=await build({loader:{'.gz':'binary'},entryPoints:['src/game.js'], bundle:true,write:false, minify:true, target:'es2020',legalComments:'none'})
const read=name=>readFileSync('src/'+name,'utf8')
const license=readFileSync('node_modules/three/LICENSE','utf8')
const html=read('index.html').replace('data:,','data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64')).replace('/*style*/',()=>read('style.css')+'\n'+read('roles.css')+'\n'+read('seasons.css')+'\n'+['turns','pacific','earth','expedition','lineage','frontier','frontier-field','orchard','welcome','distress','documentary','groups','endings','archive','tracememory','place','ancestry','opening','handoff','touch'].map(x=>read(x+'.css')).join('\n')).replace('/*game*/',()=> '/* Three.js\n'+license+'*/\n'+bundle.outputFiles[0].text)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Ants-of-Earth.html',html)
writeFileSync('dist/index.html',html)
