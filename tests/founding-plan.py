"""Test teaching a nursery without sharing the private save.
Pass a campaign-run.js output from a completed seed-42 trail campaign.
"""
from pathlib import Path
from sys import argv
from tempfile import TemporaryDirectory
from shutil import which
from playwright.sync_api import expect,sync_playwright
from frontier import server,frontier,control,order

with TemporaryDirectory() as folder, sync_playwright() as pw:
    tmp=Path(folder)
    (tmp/'clock').write_text('1000000')
    with server(tmp) as port:
        origin=f'http://127.0.0.1:{port}'
        storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':Path(argv[1]).read_text()}]}]}
        b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
        context=b.new_context(storage_state=storage,viewport={'width':1280,'height':800})
        errors=[]
        p=frontier(context,port,errors,invite=True)
        p.set_default_timeout(40000)
        commands=[]
        p.on('request',lambda req:commands.append(req.post_data_json) if req.url.endswith('/api/order') else None)
        before=p.evaluate('JSON.stringify(debugWorld())')
        order(p,'manual')
        expect(control(p,'mentor')).to_be_visible()
        if len(argv)>2:p.screenshot(path=argv[2])
        with p.expect_response(lambda r:r.url.endswith('/api/order') and r.request.post_data_json['type']=='charter') as end:
            control(p,'mentor').click()
        assert end.value.ok
        me=end.value.json()['me']
        assert me['stock']==20 and me['qualified'] and me['charter']=='trail'
        assert [cmd.get('action') for cmd in commands]==['forage','defend','defend','nurse','nurse','nurse',None]
        assert all(sorted(cmd)==['action','key','type'] for cmd in commands[:-1])
        assert sorted(commands[-1])==['key','species','type']
        control(p,'site:3').click()
        assert order(p,'found')['me']['stock']==12
        control(p,'leave').click()
        assert p.evaluate('JSON.stringify(debugWorld())')==before
        assert not errors,errors
        print('PASS six authorized orders, ordinary starting stock, one charter, explicit landing and unchanged solo world')
        b.close()
