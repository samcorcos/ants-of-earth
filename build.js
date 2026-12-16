import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {globSync, readFileSync, mkdirSync, writeFileSync} from 'node:fs'
// Keep the one-file client and the cached solo site self-contained.
const painter=await build({entryPoints:['src/yard-worker.js'],bundle:true,write:false,minify:true,target:'es2020',legalComments:'none'})
const bundle=await build({define:{__YARD_WORKER__:JSON.stringify(painter.outputFiles[0].text)},loader:{'.gz':'binary'},entryPoints:['src/game.js'], bundle:true,write:false, minify:true, target:'es2022',format:'esm',legalComments:'none'})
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

// Build the offline solo site and the local multiplayer client from the
// same source. Only the static site installs a service worker.
const files = new Map([
  ['index.html', html.replace('<html ', '<html data-solo ').replace('</head>', () =>
    readFileSync('web/head.html','utf8') + '</head>')],
  ['app.webmanifest', readFileSync('web/app.webmanifest')],
  ['mark.svg', read('mark.svg')],
  ['LICENSE', readFileSync('LICENSE')]
])
const worker = readFileSync('web/worker.js','utf8')
const digest = createHash('sha256').update(worker)
for (const data of files.values()) digest.update(data)
const version = digest.digest('hex').slice(0,20)
files.set('worker.js', worker.replace('__VERSION__', version))
mkdirSync('dist/web', {recursive:true})
for (const [name, data] of files) writeFileSync('dist/web/' + name, data)
console.log('Offline solo site', version, 'in dist/web')
