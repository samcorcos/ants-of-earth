"""Use Chromium's audio engine and compare actual left and right samples."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page()
    def serve(route):
        path=route.request.url.split('/')[-1]
        if path.split('?')[0] in ('field-sound.js','sound.js','locality.js'):
            route.fulfill(path=root/'src'/path.split('?')[0],content_type='text/javascript')
        else:
            route.fulfill(body='<title>Audio test</title>',content_type='text/html')
    page.route('http://localhost/**',serve)
    page.goto('http://localhost/')
    page.mouse.click(40,40)
    data=page.evaluate("""async ()=>{
      let ctx
      // Replace just the output with a buffer. Render the actual synth.
      window.AudioContext=class extends OfflineAudioContext{
        constructor(){super(2,48000,48000);ctx=this}
        get state(){return 'running'}
      }
      const sample=async (bearing,mode)=>{
        const {sound,listen}=await import('/sound.js?'+mode+bearing)
        sound('unlock')
        const s={habitat:'house',ecology:{age:81,kitchen:{next:'north',at:82}}}
        if(mode==='river'){s.habitat='creek';s.ecology.age=104}
        if(mode==='pause')sound('pause')
        if(mode==='nest')sound('nest')
        listen(s,{x:1040,y:880},bearing,true)
        if(mode==='mute')sound('mute')
        const out=await ctx.startRendering()
        sound('pause')
        return [0,1].map(i=>{
          const a=out.getChannelData(i).slice(1000,13500)
          return Math.sqrt(a.reduce((x,y)=>x+y*y,0)/a.length)
        })
      }
      return {right:await sample(0,'step'),left:await sample(Math.PI,'step'),
        muted:await sample(0,'mute'),paused:await sample(0,'pause'),
        nest:await sample(0,'nest'),river:await sample(0,'river')}
    }""")
    print(data)
    assert data['right'][1]>1.5*data['right'][0]
    assert data['left'][0]>1.5*data['left'][1]
    assert data['paused']==data['muted']==[0,0]
    assert data['nest'][0]==data['nest'][1]
    assert max(data['river'])>0 and max(data['river'])<.1
    browser.close()
