"""Orders at 01:00 and in an earned 10-worker save, desktop mouse and keyboard."""
from pathlib import Path
from shutil import which
from subprocess import check_output
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
young=check_output(['node','--input-type=module','-e',"""
import {createGame,step,command} from './src/sim.js'
import {initHistory,recordHistory} from './src/history.js'
const s=createGame(42)
initHistory(s)
for(let i=0;i<=60*30;i++){
 if(!i)command(s,{type:'move',x:1460,y:1060})
 if(i===8*30)command(s,{type:'food',id:0})
 if(i===20*30)command(s,{type:'dig'})
 step(s,1/30)
 recordHistory(s)
}
console.log(JSON.stringify({s,muted:true,scents:true}))
"""],cwd=root,text=True)
mature=check_output(['node','tests/mature.js'],cwd=root,text=True)
origin='http://localhost'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu'])
    for save in [young,mature]:
        errors=[]
        state={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':'ants-of-earth.1','value':save}]}]}
        p=browser.new_page(storage_state=state,viewport={'width':1280,'height':720})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route(origin+'/',lambda r:r.fulfill(path=root/'dist/Ants-of-Earth.html'))
        p.goto(origin)
        press=p.keyboard.press
        press('o')
        panel=p.locator('#panel')
        rows=p.locator('#sites .site')
        expect(rows.first).to_be_visible()
        for row in rows.all():
            assert row.locator('button:not(.editTrail)').count()<=2
        if save==young:
            assert p.evaluate('Math.floor(debugGame().time)===60&&debugGame().issued===1&&debugGame().rooms===1')
            assert not panel.locator('.first-trip,[data-act^=errand]').count()
            assert 'Worker 02' not in panel.text_content()
            assert 'Recruitment' not in panel.text_content()
            queued=panel.locator('[data-act="focus:0"]')
            expect(queued).to_contain_text('Queue colony')
            expect(queued).to_contain_text('After emergence')
            expect(panel.locator('.orderCost')).to_contain_text('Use Send me')
            expect(panel.locator('.orderCost')).to_contain_text('through alarms')
            expect(panel.locator('.orderCost')).not_to_contain_text('set in Brood')
            assert queued.evaluate('e=>e.scrollWidth<=e.clientWidth&&e.closest(".site").scrollWidth<=e.closest(".site").clientWidth+1')
            press('Escape')
            p.locator('#stores [data-act=stores]').last.click()
            p.locator('[data-act="errand:0"]').click()
            assert p.evaluate('debugGame().firstTrip.source===0')
            press('o')
            expect(panel.locator('.orderCost')).to_contain_text('set in Brood')
            queued.click()
            assert p.evaluate('debugGame().focus===0&&debugGame().firstTrip.source===0')
            print('01:00 · first trip saved from Brood, colony queued',flush=True)
        else:
            assert p.evaluate('debugGame().ants.filter(a=>!a.rival).length===10')
            assert panel.evaluate('p=>p.scrollTop===0')
            for row in rows.all()[:3]:
                expect(row).to_be_in_viewport(ratio=1)
            assert rows.count()>=3
            expect(panel.locator('.orderCost')).to_be_in_viewport(ratio=1)
            expect(panel.locator('.orderCost')).to_contain_text('stop scouting and escorting')
            expect(panel.locator('.dispatchColony').first).to_contain_text('Ignores alarms')
            expect(panel.locator('.pantryLine')).to_contain_text('Auto target 36 sugar')
            p.locator('#standing:not([open])>summary').click()
            p.locator('summary',has_text='Recruitment').click()
            p.locator('[data-act="recruit:old"]').click()
            expect(p.locator('[data-act="recruit:old"]')).to_have_attribute('aria-pressed','true')
            solo=p.locator('#sites [data-repeat^="repeat:"] .dispatchSelf').first
            expected=int(solo.get_attribute('data-act').split(':')[1])
            solo.click(delay=550)
            assert p.evaluate('debugGame().ants.find(a=>a.id===debugGame().player).haul.source')==expected
            print('10 workers · first three full rows visible, changed recruitment and held to repeat',flush=True)
            press('b')
            fixed=panel.locator('[data-act="reserve:home"]')
            auto=panel.locator('[data-act="autoReserve:home"]')
            expect(fixed).to_contain_text('Fix at 32 sugar · Less buffer')
            fixed.click()
            expect(fixed).to_contain_text('Fix at 12 sugar · Less buffer')
            expect(auto).to_contain_text('Resume Auto (36) · More trips')
            fixed.click()
            expect(fixed).to_contain_text('Fix at 32 sugar · More trips')
            auto.click()
            expect(panel).to_contain_text('Auto target 36 sugar')
            assert p.evaluate('debugGame().reserve==null')
            press('b')
            press('Escape')
            panel.locator('[data-act="turns"]').click()
            panel.locator('[data-act="tryTurn:heat"]').click()
            cost=panel.locator('.orderCost')
            expect(cost).to_contain_text('Red raid in 36s')
            expect(cost).to_contain_text('8 workers can switch now')
            expect(cost).to_contain_text('leave the gate open')
            expect(cost).to_be_in_viewport(ratio=1)
            print('Fixed 32 → 12 → Auto and a 36s warning before committing to the peach',flush=True)
        assert not errors,errors
        p.close()
    browser.close()
