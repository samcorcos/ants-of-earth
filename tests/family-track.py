"""Earn a mixed checkpoint with tests/queen-witness.js <campaign> forest /tmp/family.
After npm run build, python tests/family-track.py /tmp/family-mixed.json
"""
from pathlib import Path
from argparse import ArgumentParser
from shutil import which
from playwright.sync_api import sync_playwright

parser=ArgumentParser()
parser.add_argument('checkpoint',type=Path)
parser.add_argument('--screens',type=Path)
options=parser.parse_args()
if options.screens:options.screens.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
origin='http://localhost'
storage={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':options.checkpoint.read_text()}]}]}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])
    for width,height in [(1024,720),(1440,900)]:
        p=b.new_page(viewport={'width':width,'height':height},storage_state=storage)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/index.html'))
        p.goto(origin+'/')
        p.set_default_timeout(45000)
        def act(key):
            p.locator(f'#panel [data-act="{key}"]:visible').first.click()
        def snap(label):
            if options.screens:p.screenshot(path=options.screens/f'{width}-{label}.jpg',quality=94)
        p.keyboard.press('b')
        act('site:forest')
        act('visit:forest')
        p.keyboard.press('b')
        act('lineages')
        panel=p.locator('.living-family')
        panel.wait_for()
        chart=panel.locator('svg').text_content()
        assert 'Oak Hollow' in chart and 'Sierra Grove' in chart
        for name in p.evaluate('debugGame().lineage.history.slice(-3).map(h=>debugWorld().nodes.find(n=>n.id===h.habitat).name)'):
            assert name in chart
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().bottom<=innerHeight')
        snap('family')
        cards=panel.locator('button')
        assert cards.count()==2
        id=int(cards.first.get_attribute('data-act').split(':')[-1])
        worker=lambda:p.evaluate('id=>debugGame().ants.find(a=>a.id===id)',id)
        before=worker()
        old=before['career']['inherited']
        assert 'Gen '+str(old['generation']) in cards.first.inner_text()
        assert 'Gen '+str(p.evaluate('debugGame().lineage.generation')) in cards.last.inner_text()
        cards.first.click()
        note=p.locator('.worker-history',has_text='Climate model · generation' if old['generation']>=250 else 'Raised in generation')
        assert 'generation '+str(old['generation']) in note.inner_text()
        snap('inspection')
        role='general' if before['role']=='carrier' else 'carrier'
        act('role:'+str(id)+':'+role)
        assert worker()['role']==role
        assert worker()['career']['inherited']==old
        print('PASS',width,'worker',before['number'],'assigned',role,'retains Gen',old['generation'])
        assert not errors,errors
        p.close()
    b.close()
