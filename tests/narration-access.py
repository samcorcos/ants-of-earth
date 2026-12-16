"""Synthetic microphone only. Block all network traffic, including Frontier."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--dist', type=Path, default=root/'dist')
args = parser.parse_args()
origin = 'http://localhost'
bundle = (args.dist/'Ants-of-Earth.html').read_bytes()

# A synthetic Web Audio track exercises the real MediaRecorder. Never call a
# physical device or let the test rely on saved permission for this origin.
mock = """(()=>{
    const devices=navigator.mediaDevices
    Object.assign(window,{requests:[],tracks:[],mode:'deny',displays:0})
    const synth=new AudioContext()
    const source=synth.createMediaStreamDestination()
    const tone=synth.createOscillator()
    tone.connect(source)
    tone.start()
    if(window.MediaRecorder)window.MediaRecorder=class extends MediaRecorder {
        constructor(...args){
            super(...args)
            window.recorder=this
            window.totalBytes=0
            this.addEventListener('dataavailable',e=>window.totalBytes+=e.data.size)
        }
    }
    const grant=()=>{
        const stream=source.stream.clone()
        tracks.push(...stream.getTracks())
        return stream
    }
    devices.getUserMedia=async opts=>{
        requests.push(opts)
        if(mode==='deny')throw new DOMException('Blocked','NotAllowedError')
        synth.resume()
        if(mode==='wait')return new Promise(resolve=>window.allow=()=>resolve(grant()))
        return grant()
    }
    devices.getDisplayMedia=()=>{displays++;throw Error('unexpected display capture')}
    const capture=HTMLCanvasElement.prototype.captureStream
    HTMLCanvasElement.prototype.captureStream=function(...args){
        const stream=capture.apply(this,args)
        tracks.push(...stream.getTracks())
        return stream
    }
    window.hide=hidden=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
        document.dispatchEvent(new Event('visibilitychange'))
    }
    if(location.search==='?unsupported')window.MediaRecorder=undefined
    if(location.search==='?blocked')Object.defineProperty(window,'indexedDB',{get(){
        throw new DOMException('No storage','SecurityError')
    }})
})()"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),
        args=['--disable-gpu','--use-fake-device-for-media-stream'])
    p = browser.new_page(viewport={'width':1024,'height':720}, service_workers='block')
    p.set_default_timeout(60000)
    expect.set_options(timeout=30000)
    failures, leaks = [], []
    p.on('pageerror',lambda e: failures.append(str(e)))
    p.on('download',lambda _: leaks.append('unexpected download'))
    p.on('websocket',lambda _: leaks.append('unexpected socket'))
    def route(r):
        q = r.request
        if q.method=='GET' and q.url in [origin+'/',origin+'/?blocked',origin+'/?unsupported']:
            return r.fulfill(body=bundle,content_type='text/html')
        if q.method=='GET' and q.url==origin+'/api/state':
            return r.fulfill(status=401,json={})
        leaks.append((q.method,q.resource_type))
        r.abort()
    p.route('**/*',route)
    p.add_init_script(mock)
    chip = p.locator('#voiceChip')
    dialog = p.locator('#voiceNotes')
    record = p.locator('[data-voice=start]')
    message = p.locator('#voiceMessage')
    key = p.keyboard.press
    js = p.evaluate
    def released():
        assert js('tracks.every(t=>t.readyState==="ended")')
        assert js('!displays && requests.every(q=>q.audio===true && q.video===false)')
        assert js('!Object.values(localStorage).some(s=>/blob:http|audio\\/webm|video\\/webm/.test(s))')
        assert not leaks, leaks
    def visible(label,control=chip):
        box = control.evaluate("""el=>{
            const r=el.getBoundingClientRect()
            const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
            return [r.x,r.y,r.right,r.bottom,el.contains(hit)]
        }""")
        if not (box[0]>=0 and box[1]>=0 and box[2]<=1024 and box[3]<=p.viewport_size['height'] and box[4]):
            failures.append((label,box))
        print(label, box, flush=True)
    def start():
        js("mode='grant'")
        record.click()
        expect(chip).to_contain_text('Stop')
        assert js('tracks.some(t=>t.kind==="audio"&&t.readyState==="live")')

    p.goto(origin+'/?unsupported')
    chip.click()
    expect(record).to_be_disabled()
    expect(message).to_contain_text('cannot record')
    assert js('requests.length===0')
    released()
    print('No recorder',flush=True)

    p.goto(origin+'/')
    chip.click()
    assert js('requests.length===0')
    record.click()
    expect(message).to_contain_text('blocked')
    assert js('!tracks.length')
    js("mode='wait'")
    record.click()
    expect(record).to_contain_text('Cancel')
    record.click()
    js('allow()')
    assert js('tracks.length===1')
    released()
    record.click()
    js('hide(true); allow(); hide(false)')
    assert js('tracks.length===2')
    released()
    print('Denied, canceled and hidden requests released',flush=True)

    start()
    visible('Header')
    visible('Menu',p.locator('#clock [data-act=menu]'))
    js("""()=>{const t=tracks.find(t=>t.kind==='audio'&&t.readyState==='live')
        t.stop();t.dispatchEvent(new Event('ended'))}""")
    released()
    expect(dialog).to_be_visible()
    print('Track ended',flush=True)
    p.locator('#voiceScene').uncheck()
    start()
    js('hide(true)')
    released()
    js('hide(false)')
    expect(dialog).to_be_visible()
    print('Hidden session stopped',flush=True)

    # Force an abort after a successful write, then interrupt the recorder.
    # The preview blob must include the saved prefix AND the in-memory tail.
    js("""()=>{
        const put=IDBObjectStore.prototype.put
        window.mediaWrites=0
        IDBObjectStore.prototype.put=function(...args){
            const result=put.apply(this,args)
            if(this.name==='media'&&++mediaWrites===2){
                this.transaction.abort()
                IDBObjectStore.prototype.put=put
            }
            return result
        }
    }""")
    start()
    p.wait_for_function('mediaWrites>=2')
    js("recorder.dispatchEvent(new Event('error'))")
    released()
    expect(message).to_contain_text('Download')
    audio = p.locator('#voiceReview audio')
    expect(audio).to_be_visible()
    assert audio.evaluate("async a=>(await (await fetch(a.src)).blob()).size===totalBytes")
    print('Recorder error and interrupted storage preserved every byte',flush=True)

    # Only the local UI gate is opened. The Frontier session is signed out.
    js('debugGame().history.won=true')
    start()
    p.locator('#brand').click()
    visible('Solo dialog')
    p.locator('#panel [data-act=frontier]').click()
    frontier = p.locator('#frontier')
    expect(frontier).to_be_visible()
    visible('Frontier')
    p.set_viewport_size({'width':1024, 'height':380})
    frontier.evaluate('f=>f.scrollTop=f.scrollHeight')
    if frontier.evaluate('f=>f.scrollTop>50'):
        visible('Scrolled Frontier')
    frontier.evaluate('f=>f.scrollTop=0')
    p.set_viewport_size({'width':1024, 'height':720})
    chip.click()
    expect(dialog).to_be_visible()
    released()
    key('Escape')
    if not frontier.is_visible() or dialog.is_visible():
        failures.append('Escape should dismiss only the voice dialog over Frontier')
    print('After Escape',failures,flush=True)

    p.goto(origin+'/?blocked')
    print('Storage test',flush=True)
    key('Alt+v')
    expect(message).to_contain_text('unavailable')
    p.locator('#voiceScene').uncheck()
    start()
    p.wait_for_function('window.totalBytes>0')
    key('Alt+v')
    expect(dialog).to_be_visible()
    expect(message).to_contain_text('Download')
    expect(p.locator('#voiceFiles section')).to_have_count(1)
    released()
    print('Storage blocked, in-memory download available',flush=True)
    assert not failures, failures
    browser.close()
