"""Three Chromium profiles, a loaded crossing, restart and last-second relief."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import which,copyfile
from tempfile import TemporaryDirectory
from playwright.sync_api import expect,sync_playwright
from frontier import control,frontier,order,qualify,server


def play(browser,tmp,shots,repeat):
    profiles=[browser.new_context(viewport={'width':1280,'height':780}) for _ in range(3)]
    errors=[]

    def tick(t):
        (tmp/'next').write_text(str(1_000_000+t))
        (tmp/'next').replace(tmp/'clock')

    def capture(page,name):
        if shots:
            page.screenshot(path=shots/(name+'.png'))

    def enter(i):
        return frontier(profiles[i],port,errors)

    def dispatch(page,kind='claim'):
        control(page,'site:3').click()
        return order(page,kind)

    def observe(page,t):
        with page.expect_response('**/api/state') as reply:
            tick(t)
        state=reply.value.json()
        if state['tick']<t:
            with page.expect_response('**/api/state') as reply:
                pass
            state=reply.value.json()
        assert state['tick']==t
        return next(n for n in state['nodes'] if n['id']==3)

    tick(0)
    with server(tmp) as port:
        a,b,c=[enter(i) for i in range(3)]
        for page,site in [(a,4),(b,3),(c,7)]:
            me=qualify(page,site)
            if page is b:
                defender=me['id']
        control(b,'field:3').first.click()
        control(b,'switchTrip').click()
        tick(60)
        dispatch(a)
        dispatch(a)
        tick(65)
        dispatch(a,'watch')
        assert observe(b,71)['guard']==2
        expect(b.locator('.ff-live')).to_contain_text('Scout approaching')
        capture(b,'launch')
        order(b,'scout:4')
        assert observe(b,73)['guard']==1
        capture(b,'pebbles')
        assert observe(a,75).get('detour') is None
        assert observe(b,76)['detour']['rootClosedUntil']==151
        capture(b,'threat')
        for page in [a,b,c]:
            page.close()
    copyfile(tmp/'region.db',tmp/'return.db')
    for road in ['root','moss']:
        copyfile(tmp/'return.db',tmp/'region.db')
        tick(76)
        with server(tmp,port):
            c,b=enter(2),enter(1)
            control(b,'field:3').first.click()
            expect(b.locator('.ff-live')).to_contain_text('Stores in 1s')
            order(b,'scout:5' if road=='root' else 'scout:3')
            tick(78)
            dispatch(c)
            dispatch(c)
            gate=observe(b,80)
            assert gate['detour']['freight']['run']['load']==8
            capture(b,road+'-loaded')
            gate=observe(b,83)
            if road=='root':
                expect(b.locator('.ff-live')).to_contain_text('Lost one guard')
                capture(b,'intercepted')
                assert observe(b,90)['owner']!=defender
            else:
                assert gate['guard']==1
                gate=observe(b,89)
                assert gate['guard']==10
                capture(b,'delivery')
                gate=observe(b,90)
                assert gate['owner']==defender and gate['guard']==0
                order(b,'carrier:teach')
                capture(b,'held')
            c.close()
            b.close()
    with server(tmp,port):
        b=enter(1)
        gate=observe(b,90)
        assert gate['detour']['freight']['auto']=={'out':'root','back':'moss'}
        assert gate['detour']['uses']==1
        b.close()
    if repeat:
        # Same trip, but only one claim reaches the defender at 135.
        # The resulting garrison permits a repeat after the scout leaves.
        copyfile(tmp/'return.db',tmp/'region.db')
        tick(76)
        with server(tmp,port):
            b,c=enter(1),enter(2)
            control(b,'field:3').first.click()
            order(b,'carrier:return:moss')
            assert observe(b,89)['guard']==10
            order(b,'carrier:teach')
            control(b,'fieldBack').first.click()
            tick(120)
            order(b,'policy:harvest')
            tick(123)
            dispatch(c)
            state=observe(b,165)
            assert state['guard']==4 and state['detour']['freight']['run']['auto']
            b.close()
            c.close()
        copyfile(tmp/'region.db',tmp/'repeat.db')
        for hits,drop in [(1,False),(1,True),(2,False)]:
            copyfile(tmp/'repeat.db',tmp/'region.db')
            tick(165)
            with server(tmp,port):
                a,b=enter(0),enter(1)
                control(b,'field:3').first.click()
                at=182 if hits==1 else 184
                tick(at-11)
                for _ in range(hits):
                    dispatch(a)
                assert observe(b,at-11)['guard']==4
                capture(b,'choice-'+str(hits))
                if drop:
                    order(b,'carrier:drop')
                state=observe(b,at)
                assert (state['owner']==defender)==(drop or hits==2)
                if drop:
                    assert state['guard']==0 and state['detour']['uses']==1
                if hits==2:
                    assert state['guard']==2 and state['detour']['uses']==2
                a.close()
                b.close()
        print('One early claim requires dropping the paid load. Two later claims require bringing it home.')
    for profile in profiles:
        profile.close()
    assert not errors,errors
    print('Carrier intercepted via Root, saved Rose gate via Moss. Same verified lesson after restart.')


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--repeat',action='store_true')
    options=parser.parse_args()
    shots=options.screenshots
    if shots:
        shots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        play(browser,Path(folder),shots,options.repeat)
        browser.close()
