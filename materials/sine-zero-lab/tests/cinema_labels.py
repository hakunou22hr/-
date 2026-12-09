from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
ROOT=Path(__file__).resolve().parents[3];records=[]
(ROOT/"work/cinema-v4").mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT/'dist'),**k)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('0.0.0.0',4185),Handler);Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for d,w,h in [(90,1920,1080),(30,1080,1920)]:
  page=b.new_page(viewport={'width':w,'height':h});page.goto(f'http://127.0.0.1:4185/materials/sine-zero-lab/?export&duration={d}');page.wait_for_function('window.filmReady',timeout=60000)
  for norm in [21,23.5,45,60]:
   raw=norm if d==90 else (3+(norm-12)/3.25 if norm<25 else 13+(norm-43)*11/27)
   page.evaluate('(t)=>window.seekFilm(t)',raw)
   data=page.evaluate('''()=>{const q=s=>document.querySelector(s);return {factor:q('.cinema-factor-main').dataset.tex,rootA:getComputedStyle(q('[data-root-a]')).fontSize,factorA:getComputedStyle(q('[data-factor-a]')).fontSize,rootB:getComputedStyle(q('[data-root-b]')).fontSize,factorB:getComputedStyle(q('[data-factor-b]')).fontSize,caption:q('.cinema-caption').textContent,captionFraction:!!q('.cinema-caption .mfrac'),triangle:q('.cinema-triangle').dataset.tex}}''')
   assert 'underbrace' not in data['factor'];assert data['rootA']==data['factorA'];assert data['rootB']==data['factorB'];assert '底辺' not in (data['triangle'] or '');assert '解を落' not in data['caption']
   if norm==45:assert data['captionFraction'],data
   page.screenshot(path=str(ROOT/f'work/cinema-v4/{d}s-{norm}.jpg'),type='jpeg',quality=92);records.append({'duration':d,'normalizedTime':norm,**data})
  page.close()
 b.close()
server.shutdown();(ROOT/'work/cinema-v4/check.json').write_text(json.dumps(records,ensure_ascii=False,indent=2));print('PASS',len(records),'samples')
