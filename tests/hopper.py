"""python3 tests/hopper.py /tmp/wrack.json [screenshot_directory] after hopper-run.js"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
from sys import argv

url='http://localhost'
state={'cookies':[], 'origins':[{'origin':url,'localStorage':[{'name':'ants-of-earth.1','value':Path(argv[1]).read_text()}]}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    for width,height in [(1536,864),(1280,720)]:
        mouse=width==1536
        page=browser.new_page(viewport={'width':width,'height':height},storage_state=state)
        page.route(url+'/',lambda r:r.fulfill(path='dist/Ants-of-Earth.html'))
        page.set_default_timeout(60000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        # Read only the label locations. Catch moves with the following camera.
        page.add_init_script("""
          window.targets={}
          const fill=CanvasRenderingContext2D.prototype.fillText
          CanvasRenderingContext2D.prototype.fillText=function(label,x,y,...args){
            if(typeof label==='string') {
              if(label==='Rustling kelp')targets.kelp=[x,y]
              if(label.startsWith('Catch ·'))targets.catch=[x,y]
            }
            return fill.call(this,label,x,y,...args)
          }
        """)
        page.goto(url)
        def snap(name):
            if len(argv)>2:
                page.screenshot(path=Path(argv[2])/f'hopper-{name}-{width}.jpg')
        def pause():
            if mouse:
                page.locator('#pause').click()
            else:
                page.keyboard.press('Space')
        def flush(label):
            if mouse:
                page.wait_for_function('window.targets.'+label)
                page.mouse.click(*page.evaluate('window.targets.'+label))
            else:
                page.keyboard.press('l')
        snap('begin')
        flush('kelp')
        page.wait_for_function('debugGame().ecology.hopper?.id>=0')
        pause()
        page.wait_for_function('debugGame().ecology.hopper?.flight>0.2')
        pause()
        snap('jump')
        flush('catch')
        page.wait_for_function('debugGame().ecology.hopper?.chase')
        pause()
        page.wait_for_function('debugGame().ecology.hopper?.caught')
        snap('catch')
        for action,key in [('auto','t'),('speed','x'),('speed','x')]:
            if mouse:
                page.locator(f'[data-act="{action}"]:visible').first.click()
            else:
                page.keyboard.press(key)
        page.wait_for_function('debugGame().ecology.success')
        snap('paid')
        assert not errors,errors
        print(width,'success',flush=True)
        page.close()
    browser.close()
