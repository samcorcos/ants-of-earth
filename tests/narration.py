"""Chromium fake microphone only. Save an optional synthetic review clip with --evidence DIR."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect
from browser_server import game_origin

root = Path(__file__).resolve().parents[1]
parser = ArgumentParser()
parser.add_argument('--evidence', type=Path)
args = parser.parse_args()
if args.evidence:
    args.evidence.mkdir(parents=True, exist_ok=True)


def run(pw, origin):
    browser = pw.chromium.launch(executable_path=which('chromium'),
        args=['--disable-gpu', '--use-fake-device-for-media-stream'])
    p = browser.new_page(viewport={'width': 1280, 'height': 720}, accept_downloads=True)
    p.set_default_timeout(90000)
    p.context.grant_permissions(['microphone'], origin=origin)
    failures = []
    requests = []
    p.on('pageerror', lambda e: failures.append(str(e)))
    p.on('request', lambda r: requests.append((r.method, r.url)))
    p.add_init_script("""{
        const devices=navigator.mediaDevices
        const mic=devices.getUserMedia.bind(devices)
        window.inputs=[]
        devices.getUserMedia=async opts=>{
            if(opts.video||!opts.audio)throw Error('audio only expected')
            const stream=await mic(opts)
            inputs.push(...stream.getTracks())
            return stream
        }
        devices.getDisplayMedia=()=>{throw Error('screen capture request')}
    }""")
    p.goto(origin+'/web/')
    chip = p.locator('#voiceChip')
    dialog = p.locator('#voiceNotes')
    record = dialog.locator('[data-voice=start]')
    files = p.locator('#voiceFiles section')
    def shot(name):
        if args.evidence:
            p.screenshot(path=args.evidence/(name+'.png'))
    def wait_for_data(count=1):
        p.wait_for_function("""async count => {
            const db=await new Promise(resolve=>{
                const q=indexedDB.open('ants-of-earth.voice',1)
                q.onsuccess=()=>resolve(q.result)
            })
            return new Promise(resolve=>{
                const q=db.transaction('media').objectStore('media').count()
                q.onsuccess=()=>{db.close();resolve(q.result>=count)}
            })
        }""", arg=count)

    def start():
        record.click()
        expect(chip).to_contain_text('Recording mic', timeout=60000)
        assert p.evaluate('inputs.length===1&&inputs[0].kind==="audio"&&inputs[0].readyState==="live"')

    def end():
        chip.click()
        expect(files.first).to_be_visible(timeout=30000)
        assert p.evaluate('inputs.every(t=>t.readyState==="ended")')

    assert p.evaluate('inputs.length===0')
    chip.click()
    expect(dialog).to_be_visible()
    assert p.evaluate('inputs.length===0')
    shot('01-intro')
    start()
    print('Started with a simulated microphone', flush=True)
    p.mouse.move(271, 188)
    wait_for_data()
    shot('02-visible')
    p.keyboard.press('Escape')
    expect(p.locator('#shade')).to_be_visible()
    expect(chip).to_be_visible()
    wait_for_data(3)
    shot('03-menu')
    end()
    p.wait_for_function("document.querySelector('#voiceReview video')?.readyState>=1")
    assert p.locator('#voiceReview video').evaluate('v=>v.videoWidth>900&&v.videoHeight>500')
    p.locator('#voiceReview video').evaluate('v=>{v.muted=true;return v.play()}')
    p.wait_for_function("document.querySelector('#voiceReview video').currentTime>0.2")
    shot('04-review')
    with TemporaryDirectory() as tmp, p.expect_download() as info:
        files.first.get_by_text('Download').click()
        download = info.value
        clip = (args.evidence or Path(tmp))/download.suggested_filename
        download.save_as(clip)
        assert clip.stat().st_size>2000
        print('Saved', clip.name, clip.stat().st_size, flush=True)
    p.reload()
    assert p.evaluate('inputs.length===0')
    p.keyboard.press('Alt+v')
    expect(files).to_have_count(1, timeout=30000)
    p.locator('#voiceScene').uncheck()
    start()
    wait_for_data(1+int(p.evaluate("""async () => {
        const db=await new Promise(r=>{const q=indexedDB.open('ants-of-earth.voice');q.onsuccess=()=>r(q.result)})
        return new Promise(r=>{const q=db.transaction('media').objectStore('media').count();q.onsuccess=()=>{db.close();r(q.result)}})
    }""")))
    p.keyboard.press('Alt+v')
    expect(files).to_have_count(2, timeout=30000)
    expect(p.locator('#voiceReview audio')).to_have_count(1, timeout=30000)
    assert p.evaluate('inputs.every(t=>t.readyState==="ended")')
    for count in [1, 0]:
        files.first.get_by_text('Delete', exact=True).click()
        files.first.get_by_text('Confirm delete').click()
        expect(files).to_have_count(count, timeout=30000)
    assert p.evaluate("localStorage.getItem('ants-of-earth.1')!==null")
    assert not [r for r in requests if r[0]!='GET' or not r[1].startswith((origin,'blob:','data:'))], requests
    assert not failures, failures
    print('Audio-only, keyboard stop, independent clips, reload and deletion passed', flush=True)
    browser.close()

with sync_playwright() as pw, game_origin(root/'dist') as base:
    run(pw, base)
