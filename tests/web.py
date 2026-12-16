"""Launch the release at a subpath. Verify a saved colony survives network loss."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which,copytree
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import expect,sync_playwright
from frontier import prepare_yard

root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as folder, sync_playwright() as pw:
    game=Path(folder)/'ants-of-earth'
    copytree(root/'dist'/'web',game)
    http=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=folder))
    Thread(target=http.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{http.server_port}'
    url=origin+'/ants-of-earth/'
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    context=b.new_context(viewport={'width':1280,'height':720})
    p=context.new_page()
    errors=[]
    requests=[]
    painters=set()
    def watch(page):
        page.on('request',lambda r:requests.append(r.url))
        page.on('worker',lambda w:painters.add(w.url))
    def local(x):
        # The bundled terrain painter runs from an object URL. It belongs
        # to this exact origin and must be an actual observed web worker.
        return x.startswith((url,'data:')) or x.startswith('blob:'+origin+'/') and x in painters
    assert not any(local(x) for x in (origin+'/api/state','https://outside.invalid/', 'blob:'+origin+'/unknown'))

    p.on('pageerror',lambda e:errors.append(str(e)))
    watch(p)
    p.goto(url,timeout=90000)
    expect(p.locator('#goal')).to_be_visible()
    p.wait_for_function('navigator.serviceWorker.controller && document.documentElement.dataset.offlineReady==="yes"')
    assert p.evaluate('navigator.serviceWorker.ready.then(r=>r.scope)')==url
    p.mouse.click(1032,183)
    p.keyboard.press('x')
    p.keyboard.press('x')
    p.wait_for_function('debugGame().stats.delivered===1',timeout=60000)
    p.keyboard.press('Space')
    p.keyboard.press('Escape')
    expect(p.locator('#panel [data-act=frontier]')).to_be_hidden()
    p.locator('#panel [data-act=showAll]').click()
    p.get_by_role('button',name='Save here').click()
    context.set_offline(True)
    p.close()
    p=context.new_page()
    p.on('pageerror',lambda e:errors.append(str(e)))
    response=p.goto(url+'?return=1',timeout=90000)
    assert response.from_service_worker
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().stats.delivered')==1
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().time>20')
    p.keyboard.press('b')
    expect(p.locator('#earth')).to_be_visible()
    assert p.evaluate('fetch("/api/state").then(()=>false,()=>true)')
    assert all(map(local,requests)),requests
    assert not errors,errors
    # A returning summer winner used to see a flight into a nonexistent
    # shared world on static hosting, even with the menu hidden by CSS.
    veteran=b.new_page(viewport={'width':1280,'height':720})
    watch(veteran)
    prepare_yard(veteran)
    veteran.goto(url,timeout=90000)
    veteran.wait_for_function('debugGame().history.won')
    veteran.keyboard.press('Escape')
    expect(veteran.locator('#panel [data-act="missions"]')).to_be_visible()
    expect(veteran.locator('[data-act="frontier"]')).to_have_count(0)
    veteran.keyboard.press('Escape')
    veteran.keyboard.press('b')
    expect(veteran.locator('#earth')).to_be_visible()
    expect(veteran.locator('[data-act="frontier"],[data-act="sharedFlight"]')).to_have_count(0)
    assert all(map(local,requests)),requests
    assert (game/'LICENSE').read_bytes()==(root/'LICENSE').read_bytes()
    b.close()
    http.shutdown()
    print('PASS solo subpath, no external requests, first delivery, offline reopen, restored save, Atlas and API isolation')
