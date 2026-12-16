"""Run python tests/server-landings-browser.py after building.

254 independent HTTP sessions occupy the frontier in batches. Two new Chromium profiles
choose neighboring sites, grant reciprocal access and send real relief.
"""
from pathlib import Path
from shutil import which
from subprocess import run
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from frontier import ROOT, server, frontier, control, order

POPULATE = """
import assert from 'node:assert/strict'
const url='http://127.0.0.1:'+process.argv[1]+'/api/'
const people=Array.from({length:254},()=>({}))
async function post(p,body) {
  const response=await fetch(url+(body?'order':'join'),{
    method:'POST',headers:{Connection:'close',Cookie:p.cookie??'','Content-Type':'application/json'},
    body:JSON.stringify({...body,key:p.key})})
  const state=await response.json()
  assert.equal(response.status,200,state.error)
  p.cookie??=response.headers.get('set-cookie').split(';')[0]
  p.key=state.me.orderKey
  return state
}
// Test placement in an occupied world. Keep the 254 independent cookie
// jars, without sharing 254 idle keep-alives under four-way browser load.
// tests/load-frontier.js 256 still runs all-at-once registration bursts.
async function train(p) {
  await post(p)
  for(const action of ['defend','defend','forage','nurse','nurse','nurse'])
    await post(p,{type:'yard',action})
  return post(p,{type:'outpost',enabled:true})
}
const states=[]
for(let i=0;i<people.length;i+=16)
  states.push(...await Promise.all(people.slice(i,i+16).map(train)))
assert.equal(new Set(states.map(s=>s.me.id)).size,254)
const open=states[0].nodes.filter(n=>!n.owner)
await Promise.all(people.slice(0,open.length).map((p,i)=>post(p,{type:'found',to:open[i].id})))
for(const p of people.slice(open.length)){
  const s=await post(p,{type:'policy',policy:'guard'})
  await post(p,{type:'found',to:s.nodes.find(n=>!n.owner).id})
}
"""


def train(page):
    for action in ['defend', 'defend', 'forage', 'nurse', 'nurse', 'nurse']:
        state = order(page, 'yard:'+action)
    return state


def play(browser, folder):
    def tick(seconds):
        path = folder/'next'
        path.write_text(str(1000000 + seconds))
        path.replace(folder/'clock')

    tick(0)
    errors = []
    profiles = [browser.new_context(viewport={'width': 1300, 'height': 800}) for _ in range(2)]
    with server(folder) as port:
        run(['node', '--input-type=module', '-e', POPULATE, str(port)], check=True, cwd=ROOT)
        a, b = [frontier(context, port, errors) for context in profiles]
        first = train(a)
        candidate = first['me']['landing']
        assert candidate['expand'] and candidate['region'] >= 16, candidate
        control(a, f"landing:{candidate['id']}:{candidate['region']}").click()
        state = order(a, 'found')
        home = next(n for n in state['nodes'] if n['id'] == candidate['id'])
        neighbor = next(n for n in state['nodes'] if n['id'] in home['links']
                        and n['region'] == home['region'] and not n['owner'])
        second = train(b)
        control(b, 'atlas').click()
        index = b.locator('.f-index')
        expect(index.locator('button')).to_have_count(len(second['regions']))
        index.locator(f"[data-front='region:{home['region']}']").click()
        control(b, f"site:{neighbor['id']}").click()
        settled = order(b, 'found')
        assert settled['me']['name'] == 'Grove 256'
        order(a, f"offer:{second['me']['id']}")
        order(b, f"accept:{first['me']['id']}")
        tick(15)
        control(a, f"site:{neighbor['id']}").click()
        supplied = order(a, 'supply')
        route = next(r for r in supplied['routes'] if r['owner'] == first['me']['id'] and r['type'] == 'supply')
        tick(route['arrival'])
        expect(b.locator('.f-grid')).to_contain_text('Reinforcements arrived.')
        print('Profiles 255 and 256 linked', home['name'], 'and', neighbor['name'],
              'in a world with', len(second['regions']), 'regions.', flush=True)
        for context in profiles:
            context.close()
        assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        with TemporaryDirectory() as directory:
            play(browser, Path(directory))
        browser.close()
