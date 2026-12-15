import {build} from 'esbuild'
import {globSync, readFileSync, mkdirSync, writeFileSync} from 'node:fs'
const bundle=await build({loader:{'.gz':'binary'},entryPoints:['src/game.js'], bundle:true,write:false, minify:true, target:'es2020',legalComments:'none'})
const read=name=>readFileSync('src/'+name,'utf8')
const license=readFileSync('node_modules/three/LICENSE','utf8')
// Preserve cascade precedence. New stylesheets join in filename order,
// with the final responsive overrides still last.
const precedence = [
  'style', 'roles', 'seasons', 'turns', 'pacific', 'earth', 'expedition', 'lineage',
  'frontier', 'frontier-field', 'orchard', 'welcome', 'distress', 'documentary',
  'groups', 'endings', 'archive', 'tracememory', 'place', 'ancestry', 'opening', 'handoff'
]
const rank = name => {
  if (name === 'touch.css') return precedence.length + 1
  const index = precedence.indexOf(name.slice(0, -4))
  return index < 0 ? precedence.length : index
}
const css = globSync('*.css', {cwd: 'src'}).sort()
  .sort((a,b) => rank(a) - rank(b)).map(read).join('\n')
const html=read('index.html')
  .replace('data:,','data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64'))
  .replace('/*style*/',()=>css)
  .replace('/*game*/',()=> '/* Three.js\n'+license+'*/\n'+bundle.outputFiles[0].text)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Ants-of-Earth.html',html)
writeFileSync('dist/index.html',html)
