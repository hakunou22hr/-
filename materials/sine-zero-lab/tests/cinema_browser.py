from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import math,json,shutil,sys
ROOT=Path(__file__).resolve().parents[3];TMP=ROOT/'work/cinema-upgrade';TMP.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  if path.startswith('/-/'):path=path[2:]
  path=path.split('?')[0].lstrip('/');path=path+'index.html' if not path or path.endswith('/') else path;built=ROOT/'dist'/path;return str(built if built.is_file() else ROOT/'public'/path)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('0.0.0.0',4187),Handler);Thread(target=server.serve_forever,daemon=True).start();errors=[];records=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for duration in ([] if '--lab-only' in sys.argv else [90,30]):
  view={'width':1920,'height':1080} if duration==90 else {'width':1080,'height':1920};page=browser.new_page(viewport=view);page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:4187/-/materials/sine-zero-lab/?export&duration={duration}');page.wait_for_function('window.filmReady',timeout=60000)
  times=[8,21,29.5,32,34,39,47,49,52,60.5,64,78,84,89] if duration==90 else [1.8,5.8,10,17.5,22,28]
  for t in times:
   state=page.evaluate('(t)=>window.seekFilm(t)',t);a=state['theta']*math.pi/180;actual=state['world']['renderedPoint'];assert abs(actual[0]-math.cos(a))<1e-9 and abs(actual[1]-math.sin(a))<1e-9;assert state['world']['triangleVisible']==state['triangle'];assert 0<=state['theta']<360;assert all(abs(h['y']-state['k'])<1e-9 for h in state['hits']);assert page.locator('.katex-error').count()==0
   glyph=page.locator('.cinema-main-equation .katex');bounds=glyph.bounding_box() if glyph.count() and glyph.is_visible() else None
   if bounds:assert bounds['x']>=-1 and bounds['x']+bounds['width']<=view['width']+1
   records.append({'duration':duration,'t':t,'theta':state['theta'],'renderedPoint':actual,'triangle':state['triangle'],'camera':state['world']['camera']})
  page.screenshot(path=str(TMP/f'cinema-final-{duration}.jpg'),type='jpeg',quality=90);page.close()
 for name,options in [('desktop',{'viewport':{'width':1440,'height':1000}}),('iPhone',p.devices['iPhone 13']),('iPad',p.devices['iPad (gen 7)'])]:
  ctx=browser.new_context(**{k:v for k,v in options.items() if k!='default_browser_type'});page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:4187/-/materials/sine-zero-lab/');page.get_by_role('button',name='動かして探究',exact=True).click();page.get_by_label('発光・軌跡を止める',exact=True).check();page.get_by_role('button',name='3D 回転して探究',exact=True).click();page.wait_for_function('window.__lab3d',timeout=60000)
  page.get_by_role('button',name='解説と4つの解を表示',exact=True).click()
  for i,a in enumerate([0,math.pi,7*math.pi/6,11*math.pi/6]):
   page.get_by_role('button',name=f'解{i+1}へ移動',exact=True).click();page.wait_for_function('(a)=>Math.abs(window.__lab3d.theta-a)<1e-7',arg=a);point=page.evaluate('window.__lab3d.world.renderedPoint');assert abs(point[0]-math.cos(a))<1e-8 and abs(point[1]-math.sin(a))<1e-8
  canvas=page.locator('#lab-3d-world canvas');canvas.scroll_into_view_if_needed();box=canvas.bounding_box();before=page.evaluate('window.__lab3d.world.camera')
  if options.get('has_touch'):
   cdp=ctx.new_cdp_session(page);x=box['x']+box['width']*.5;y=box['y']+box['height']*.5;cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+55,'y':y+25}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:
   page.mouse.move(box['x']+box['width']*.5,box['y']+box['height']*.5);page.mouse.down();page.mouse.move(box['x']+box['width']*.5+65,box['y']+box['height']*.5+30,steps=6);page.mouse.up()
  page.wait_for_function('(a)=>window.__lab3d.world.camera.some((x,i)=>Math.abs(x-a[i])>.01)',arg=before)
  zoom_before=page.evaluate('Math.hypot(...window.__lab3d.world.camera)')
  if options.get('has_touch'):
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x-25,'y':y,'id':1},{'x':x+25,'y':y,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-55,'y':y,'id':1},{'x':x+55,'y':y,'id':2}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:page.mouse.wheel(0,-140)
  page.wait_for_function('(n)=>Math.hypot(...window.__lab3d.world.camera)<n-.01',arg=zoom_before)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.screenshot(path=str(TMP/f'lab3d-{name}.jpg'),type='jpeg',quality=90,full_page=True);page.get_by_role('button',name='2D 正面と波',exact=True).click();assert page.locator('#scene').is_visible();ctx.close()
 browser.close()
server.shutdown();report={'movieSamples':records,'labDevices':['desktop','iPhone','iPad'],'errors':errors,'realDevices':'Windows/iPhone/iPad実機およびSafariは未検証','result':'PASS' if not errors else 'FAIL'};(TMP/('cinema-lab-gestures.json' if '--lab-only' in sys.argv else 'cinema-browser.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'samples':len(records),'devices':report['labDevices'],'errors':errors,'result':report['result']},ensure_ascii=False));assert not errors
