"""Build an offline-capable solo site from the packaged game, at any subpath."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

parser=ArgumentParser(description=__doc__)
parser.add_argument('--from-build',action='store_true',help='Use the latest local browser build without replacing the release ZIP')
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
output=root/'dist'/'web'
output.mkdir(parents=True,exist_ok=True)
if args.from_build:
    page=(root/'dist'/'Ants-of-Earth.html').read_text(encoding='utf-8')
else:
    with ZipFile(root/'play'/'Ants-of-Earth.zip') as package:
        page=package.read('Ants of Earth/Ants-of-Earth.html').decode()
head='''<meta name="theme-color" content="#162c21">
<link rel="manifest" href="./app.webmanifest">
<style>[data-act="frontier"]{display:none!important}</style>
<script>
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./worker.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready)
    .then(()=>document.documentElement.dataset.offlineReady='yes')
    .catch(()=>{})
}
</script>'''
files={'index.html':page.replace('</head>',head+'</head>',1).encode(),
       'app.webmanifest':(root/'web'/'app.webmanifest').read_bytes(),
       'mark.svg':(root/'src'/'mark.svg').read_bytes()}
worker=(root/'web'/'worker.js').read_bytes()
key=sha256(worker+b''.join(files.values())).hexdigest()[:20]
files['worker.js']=worker.replace(b'__VERSION__',key.encode())
for file,data in files.items():
    tmp=output/(file+'.tmp')
    tmp.write_bytes(data)
    tmp.replace(output/file)
print('Solo site',key,sum(map(len,files.values())),'bytes',output)
