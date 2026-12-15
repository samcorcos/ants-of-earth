"""Launch the release at a subpath. Verify a saved colony survives network loss."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which,copytree
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import expect,sync_playwright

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
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:requests.append(r.url))
    p.goto(url)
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
    response=p.goto(url+'?return=1')
    assert response.from_service_worker
    expect(p.locator('#pauseLabel')).to_be_visible()
    assert p.evaluate('debugGame().stats.delivered')==1
    p.keyboard.press('Space')
    p.wait_for_function('debugGame().time>20')
    p.keyboard.press('b')
    expect(p.locator('#earth')).to_be_visible()
    assert p.evaluate('fetch("/api/state").then(()=>false,()=>true)')
    assert all(x.startswith(url) or x.startswith('data:') for x in requests),requests
    assert not errors,errors
    b.close()
    http.shutdown()
    print('PASS solo subpath, no external requests, first delivery, offline reopen, restored save, Atlas and API isolation')
