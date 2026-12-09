from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[3]
(ROOT/"work/cinema-v3").mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT/'dist'),**k)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('0.0.0.0',4182),Handler);Thread(target=server.serve_forever,daemon=True).start();records=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for duration,w,h,raw in [(90,1920,1080,80),(30,1080,1920,27)]:
  page=b.new_page(viewport={'width':w,'height':h});page.goto(f'http://127.0.0.1:4182/materials/sine-zero-lab/?export&duration={duration}');page.wait_for_function('window.filmReady',timeout=60000);page.evaluate('(t)=>window.seekFilm(t)',raw)
  data=page.evaluate('''()=>{const p=document.querySelector('.cinema-conversions');return {font:parseFloat(getComputedStyle(p).fontSize),rows:[...p.children].map(x=>{const b=x.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom}})}}''');data['duration']=duration
  box=page.locator('.cinema-main-equation').bounding_box();assert box['y']+box['height']<min(r['top'] for r in data['rows']), (box,data)
  expected=2*(min(31,max(15,w*.0155)) if duration==90 else w*.032);assert abs(data['font']-expected)<.1,(data,expected)
  for r in data['rows']:assert r['left']>=0 and r['right']<=w
  page.screenshot(path=str(ROOT/f'work/cinema-v3/conversion-{duration}s.jpg'),type='jpeg',quality=92)
  motions=[]
  for t in [0,2,4,6,8,10,11.5]:
   raw=t if duration==90 else t/4;state=page.evaluate('(t)=>window.seekFilm(t)',raw);motions.append(state);assert state['world']['backgroundMotionClock']==0;assert state['world']['gridZ']==0;assert state['world']['orbitRotation']==0;assert state['world']['diskRotation']==0
  assert all(a['world']['camera'][2]>c['world']['camera'][2] for a,c in zip(motions,motions[1:]));assert len({round(s['world']['camera'][0],8) for s in motions})==1;assert len({round(s['world']['camera'][1],8) for s in motions})==1
  data['introSamples']=[{'camera':s['world']['camera'],'clock':s['world']['backgroundMotionClock']} for s in motions];records.append(data);page.close()
 b.close()
server.shutdown();(ROOT/'work/cinema-v3/layout-motion.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n');print(json.dumps(records,ensure_ascii=False,indent=2))
