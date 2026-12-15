"""Two late arrivals from the same SQLite checkpoint. Build first."""
from contextlib import closing
import json
from pathlib import Path
from shutil import which
from sqlite3 import connect
from tempfile import TemporaryDirectory
from urllib.request import Request,urlopen
from playwright.sync_api import sync_playwright,expect
from frontier import control,frontier,server,order


def populate(port):
    def post(cmd=None):
        api='join' if cmd is None else 'order'
        request=Request(f'http://127.0.0.1:{port}/api/'+api,headers=headers,
                        data=json.dumps(cmd or {}).encode())
        with urlopen(request) as response:
            if cmd is None:headers['Cookie']=response.headers['Set-Cookie'].split(';')[0]
            return json.load(response)['me']['orderKey']
    for to in [13,14,17,18]:
        headers={'Content-Type':'application/json'}
        key=post()
        for action in ['defend','defend','forage','nurse','nurse','nurse']:
            key=post({'type':'yard','action':action,'key':key})
        key=post({'type':'found','to':to,'key':key})
        if to in (13,14):post({'type':'outpost','enabled':True,'key':key})


def play(browser,tmp):
    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')
    def backup(old,new):
        with closing(connect(tmp/old)) as db,closing(connect(tmp/new)) as save:
            db.backup(save)
    errors=[]
    tick(0)
    with server(tmp,seed=152) as port:
        populate(port)
    backup('region.db','shared.db')
    for choice,site in [('found',148),('scouted',153)]:
        tick(1800)
        backup('shared.db','region.db')
        profile=browser.new_context(viewport={'width':1366,'height':768})
        with server(tmp,port,152):
            p=frontier(profile,port,errors)
            order(p,'join')
            for action in ['defend','defend','forage','nurse','nurse','nurse']:
                state=order(p,'yard:'+action)
            assert state['me']['landing']['id']==148
            assert not any(r['to']==148 for r in state['routes'])
            control(p,'landing:148:12').click()
            expect(control(p,'scouted')).to_contain_text('8 stock')
            state=order(p,choice)
            owner=state['me']['id']
            assert state['me']['stock']==12
            assert [n['id'] for n in state['nodes'] if n['owner']==owner]==[site]
            p.close()
        tick(1875)
        with server(tmp,port,152):
            p=frontier(profile,port,errors)
            state=profile.request.get(f'http://127.0.0.1:{port}/api/state').json()
            held=any(n['id']==site and n['owner']==owner for n in state['nodes'])
            print(choice,site,'held after 75s',held,flush=True)
            assert held==(choice=='scouted')
            p.close()
        profile.close()
    assert not errors,errors


with sync_playwright() as pw, TemporaryDirectory() as directory:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    play(browser,Path(directory))
    browser.close()
