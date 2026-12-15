"""Run under Playwright from repo root after building. Only the render clock is controlled."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
import math
from statistics import pstdev, mean
import argparse, hashlib
parser=argparse.ArgumentParser()
parser.add_argument('--dist',type=Path,default=Path('dist'))
parser.add_argument('--screens',type=Path)
parser.add_argument('--measure',action='store_true')
args=parser.parse_args()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--disable-gpu','--num-raster-threads=1'])
 p=b.new_page(viewport={'width':1440,'height':900})
 p.add_init_script("""(()=>{
 let t=1,n=0,queue=new Map
 window.requestAnimationFrame=f=>{queue.set(++n,f);return n}
 window.cancelAnimationFrame=id=>queue.delete(id)
 Object.defineProperty(performance,'now',{value:()=>t})
 // Locate selected worker's gold ring in canvas draw commands.
 const proto=CanvasRenderingContext2D.prototype, arc=proto.arc
 // Measure the six tarsal tips directly, in world coordinates, not
 // animation parameters. One tripod should stay still as the body moves.
 let center,foot,feet=[]
 const line=proto.lineTo,stroke=proto.stroke
 proto.lineTo=function(x,y){
   if(this.canvas.id==='game')foot=[x,y]
   return line.call(this,x,y)
 }
 proto.stroke=function(...args){
   if(this.canvas.id==='game'&&Math.abs(this.lineWidth-.96)<.001&&this.strokeStyle==='#170e0c'){
     const p=this.getTransform().transformPoint({x:foot[0],y:foot[1]})
     feet.push([p.x,p.y])
   }
   return stroke.apply(this,args)
 }
 proto.arc=function(x,y,r,...args){
   if(r===28&&this.canvas.id==='game')center=this.getTransform().transformPoint({x,y})
   return arc.call(this,x,y,r,...args)
 }
 window.frame=()=>{
    feet=[]
    t+=1000/60
    for(const [id,fn] of [...queue])if(queue.delete(id))fn(t)
    let origin=worldToScreen({x:0,y:0}),z=(worldToScreen({x:1000,y:0}).x-origin.x)/1000
    return [center?.x,center?.y,z,origin.x,feet.map(([x,y])=>[(x-origin.x)/z,(y-origin.y)/z])]
 }
 })()""")
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('http://localhost/',lambda route:route.fulfill(body=(args.dist/'index.html').read_bytes(),content_type='text/html'))
 p.goto('http://localhost/')
 def shot(name):
    if args.screens:
        args.screens.mkdir(exist_ok=True,parents=True)
        p.screenshot(path=args.screens/(name+'.jpg'),quality=91)
 def frames(n):
    return p.evaluate('n=>Array.from({length:n},frame)',n)
 def wheel(delta,x=980,y=440):
    p.locator('#game').dispatch_event('wheel',dict(deltaY=delta,clientX=x,clientY=y))
 frames(5)
 shot('start')
 wheel(-820)
 frames(25)
 p.keyboard.down('d')
 frames(16)
 moves=frames(30)
 shot('walk')
 p.keyboard.up('d')
 frames(16)
 # Inspect a zoomed-in position. V now opens at the whole-yard zoom floor.
 p.mouse.move(900,405)
 p.mouse.click(900,405,button='middle')
 x,y,z,ox,*_=frames(2)[-1]
 point=(980-ox)/z
 wheel(650)
 zoom=frames(25)
 shot('zoom')
 dx=[a[0]-b[0] for a,b in zip(moves,moves[1:])]
 assert all(len(a[4])==6 for a in moves)
 planted=[sorted(math.dist(x,y) for x,y in zip(a[4],b[4]))[2] for a,b in zip(moves,moves[1:])]
 print(f'Mean slip of third planted foot {mean(planted):.4f} world units/frame')
 deviation=pstdev(dx)
 drift=max(abs(a[3]+a[2]*point-980) for a in zoom)
 data=p.evaluate('JSON.stringify(debugWorld())')
 print(f"60Hz follow jitter stddev {deviation:.2f} px/frame, survey drift {drift:.1f} px, state {hashlib.sha256(data.encode()).hexdigest()[:16]}")
 if not args.measure:
    assert mean(planted)<.005 and deviation<.6 and drift<1
    p.mouse.move(900,405)
    p.mouse.down(button='middle')
    p.mouse.move(750,440,steps=5)
    p.mouse.up(button='middle')
    x,y,z,ox,*_=frames(2)[-1]
    assert abs((ox-zoom[-1][3])+150)<1
    assert p.evaluate('!debugGame().ants.find(a=>a.id===debugGame().player).target')
    p.keyboard.press('f')
    x,y,*_=frames(60)[-1]
    assert abs(x-720)<1 and abs(y-450)<1
 assert not errors,errors
 b.close()
