"""Use the built-in Creek story, the ordinary launch buttons and the first worker."""
import sys
from pathlib import Path
from shutil import which
from browser_server import game_origin
from playwright.sync_api import sync_playwright,expect

with game_origin(Path(__file__).resolve().parents[1]/'dist') as origin,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'),timeout=120000)
    p=browser.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(150000)
    expect.set_options(timeout=60000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    panel=p.locator('#panel')
    key=p.keyboard.press
    def act(name):
        p.locator('[data-act="'+name+'"]:visible').first.click()
    def capture(name):
        print(name,p.evaluate('[debugWorld().time,debugWorld().active,debugGame().time]'),flush=True)
        if len(sys.argv)>1:p.screenshot(path=Path(sys.argv[1])/(name+'.jpg'))
    try:
        p.goto(origin+'/Ants-of-Earth.html')
        p.wait_for_function("window.debugGame?.()?.time>0")
        key('Escape')
        act('showAll')
        act('turns')
        act('tryTurn:creek')
        expect(panel).to_contain_text('Press Play after choosing')
        before=p.evaluate('debugWorld().tick')
        act('inspectSite:creek')
        expect(panel).to_have_accessible_name('Colony atlas')
        expect(panel.get_by_role('button',name='Close',exact=True)).to_be_focused()
        expect(panel).to_contain_text('Low reserve')
        plans=panel.locator('.flight.plan')
        expect(plans).to_have_count(3)
        expect(plans.nth(0)).to_contain_text('28% higher')
        expect(plans.nth(1)).to_contain_text('5% lower')
        capture('compare')
        for plan in plans.all():
            expect(plan).to_be_in_viewport(ratio=.99)
        act('site:creek')
        expect(p.locator('#earth')).to_be_visible()
        panel.get_by_role('button',name='Compare flights').first.click()
        p.set_viewport_size({'width':1024,'height':768})
        capture('compact')
        for plan in plans.all():
            expect(plan).to_be_in_viewport(ratio=.99)
        p.set_viewport_size({'width':1366,'height':768})
        target=panel.get_by_role('button',name='Follow queen · Canopy walkers')
        for _ in range(18):
            if target.evaluate('el=>document.activeElement===el'):break
            key('Tab')
        expect(target).to_be_focused()
        key('Enter')
        ride=p.locator('#queenRide')
        play=ride.get_by_role('button',name='Play',exact=True)
        expect(play).to_be_focused()
        expect(ride).to_contain_text('Paused')
        capture('queen')
        key('ArrowRight')
        p.wait_for_function('debugWorld().journey.scout===3')
        assert p.evaluate('debugWorld().tick')==before
        key('Enter')
        p.wait_for_function('debugWorld().time>debugWorld().journey.start+1')
        key('x');key('x')
        p.wait_for_function('debugWorld().active==="creek" && !debugWorld().journey && debugGame().foods[3].seen')
        key('Space')
        capture('arrival')
        act('go:3')
        key('Space')
        p.wait_for_function('debugGame().stats.delivered>0')
        key('Escape')
        act('returnHome')
        p.wait_for_function('debugWorld().active==="home" && debugGame().seed===42')
        expect(p.locator('#pauseLabel')).to_be_visible()
        key('Space')
        p.wait_for_function('!document.getElementById("pauseLabel").getClientRects().length')
        assert not errors,errors
        print('PASS comparison, keyboard launch, paused scouting, first delivery and home controls')
    except Exception:
        print(p.locator('body').inner_text()[:1200])
        capture('failure')
        raise
    finally: browser.close()
