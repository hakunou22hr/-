from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[3];records=[]
(ROOT/"work/cinema-v5").mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT/'dist'),**k)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('0.0.0.0',4185),Handler);Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for d,w,h in [(90,1920,1080),(30,1080,1920)]:
  page=b.new_page(viewport={'width':w,'height':h});page.goto(f'http://127.0.0.1:4185/materials/sine-zero-lab/?export&duration={d}');page.wait_for_function('window.filmReady',timeout=60000)
  for norm in [9,10.5,80,84]:
   raw=norm if d==90 else norm/4 if norm<12 else 24+(norm-70)*.3
   s=page.evaluate('(t)=>window.seekFilm(t)',raw)
   if norm<12:assert s['world']['mathScale']==1;assert s['world']['backgroundMotionClock']==0
   data=page.evaluate('''()=>{const p=document.querySelector('.cinema-caption');return {fractionCount:p.querySelectorAll('.mfrac').length,formulas:[...p.querySelectorAll('[data-tex]')].map(x=>x.dataset.tex),captionBounds:p.getBoundingClientRect().toJSON()}}''')
   if norm>=80:assert data['fractionCount']==2;assert data['formulas']==['\\frac{7\\pi}{6}','\\frac{11\\pi}{6}'];assert data['captionBounds']['bottom']<=h
   page.screenshot(path=str(ROOT/f'work/cinema-v5/{d}s-{norm}.jpg'),type='jpeg',quality=92);records.append({'duration':d,'normalizedTime':norm,'mathScale':s['world']['mathScale'],**data})
  page.close()
 b.close()
server.shutdown();(ROOT/'work/cinema-v5/check.json').write_text(json.dumps(records,ensure_ascii=False,indent=2));print('PASS',len(records),'samples')
