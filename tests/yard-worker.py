"""Check the standalone sketch, radar refresh and full fallback in a built Chromium client."""
from base64 import b64decode
from browser_server import game_origin
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

BUILD = Path(__file__).resolve().parents[1] / 'dist' / 'Ants-of-Earth.html'

# Observe the source of each actual ground draw, before transient labels and
# workers appear. A radar refresh must sample the same source as the yard.
TRACE = """
const terrainLog = globalThis.terrainLog = {yard: [], radar: [], events: []}
const draw = CanvasRenderingContext2D.prototype.drawImage
CanvasRenderingContext2D.prototype.drawImage = function(image,...args){
    if((image.width===800&&image.height===550)||(image.width===3200&&image.height===2200)){
        const target=this.canvas.id==='game'?'yard':
            this.canvas.width===360&&this.canvas.height===248?'radar':null
        if(target&&!terrainLog[target].includes(image)){
            terrainLog[target].push(image)
            terrainLog.events.push([target,image.constructor.name,image.width,Math.round(performance.now())])
        }
    }
    return draw.call(this,image,...args)
}
"""

def check(browser,build=BUILD):
    with game_origin(build.parent) as origin:
        compare(browser,origin+'/'+build.name)

def compare(browser,url):
    images=[]
    for worker in (True,False):
        context=browser.new_context(viewport={'width':1366,'height':768})
        page=context.new_page()
        page.set_default_timeout(120000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(TRACE)
        if not worker:
            page.add_init_script("Object.defineProperty(window,'Worker',{value:undefined})")
        # Serve the actual one-file build, deny independent asset downloads.
        page.route('**/*',lambda route: route.continue_() if route.request.url==url or route.request.url.startswith('blob:') else route.abort())
        page.goto(url)
        page.wait_for_function("""() => terrainLog.yard.some(i=>i.width===3200&&terrainLog.radar.includes(i))""")
        events=page.evaluate('terrainLog.events')
        print('standalone',worker,events,flush=True)
        assert not errors,errors
        expected=[800,3200] if worker else [3200]
        for source in ('yard','radar'):
            assert [w for t,kind,w,ms in events if t==source][:len(expected)]==expected
        assert page.evaluate('terrainLog.yard.every(i=>terrainLog.radar.includes(i))')
        assert page.evaluate('terrainLog.yard.some(i=>i instanceof ImageBitmap)')==worker
        sample=page.evaluate("""()=>{
            const c=document.createElement('canvas')
            c.width=160;c.height=110
            const g=c.getContext('2d')
            g.drawImage(terrainLog.yard.find(i=>i.width===3200),0,0,c.width,c.height)
            return btoa(String.fromCharCode(...g.getImageData(0,0,c.width,c.height).data))
        }""")
        images.append(b64decode(sample))
        context.close()
    delta=sum(abs(x-y) for x,y in zip(*images))/len(images[0])
    print('mean absolute channel difference',delta,flush=True)
    assert delta<1

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser)
        browser.close()
