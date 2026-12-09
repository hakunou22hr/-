from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
import json,subprocess,shutil
from playwright.sync_api import sync_playwright
import fitz
ROOT=Path(__file__).resolve().parents[3];TMP=ROOT/'work/sine-zero-lab';TMP.mkdir(parents=True,exist_ok=True)
MEDIA=ROOT/'public/media/sine-zero-lab'
class Handler(SimpleHTTPRequestHandler):
 def translate_path(self,path):
  if path.startswith('/-/'):path=path[2:]
  path=path.split('?')[0].lstrip('/');path=path+'index.html' if not path or path.endswith('/') else path
  built=ROOT/'dist'/path
  return str(built if built.is_file() else ROOT/'public'/path)
 def do_GET(self):
  path=Path(self.translate_path(self.path))
  if path.suffix=='.mp4' and path.is_file():
   total=path.stat().st_size;header=self.headers.get('Range');start,end=0,total-1
   if header:
    span=header.removeprefix('bytes=').split(',')[0].split('-');start=int(span[0] or 0);end=min(int(span[1]) if span[1] else total-1,total-1)
   self.send_response(206 if header else 200);self.send_header('Content-Type','video/mp4');self.send_header('Accept-Ranges','bytes');self.send_header('Content-Length',str(end-start+1))
   if header:self.send_header('Content-Range',f'bytes {start}-{end}/{total}')
   self.end_headers()
   try:
    with path.open('rb') as f:f.seek(start);self.wfile.write(f.read(end-start+1))
   except (BrokenPipeError,ConnectionResetError):pass
  else:super().do_GET()
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('0.0.0.0',4179),Handler);Thread(target=server.serve_forever,daemon=True).start()
results=[];errors=[];network=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 version=b.version
 page=b.new_page();page.set_content((TMP/'worksheet.html').read_text());page.evaluate('document.fonts.ready');page.pdf(path=str(MEDIA/'worksheet.pdf'),format='A4',print_background=True,prefer_css_page_size=True);page.close()
 pdf=fitz.open(MEDIA/'worksheet.pdf');print('PDF pages:',len(pdf));pdf[0].get_pixmap(matrix=fitz.Matrix(1.1,1.1)).save(str(TMP/'worksheet-preview.png'));assert len(pdf)==2;assert 'sin' in ''.join(p.get_text() for p in pdf);pdf.close()
 for name,device in [('desktop',dict(viewport={'width':1440,'height':1000})),('iPhone',pw.devices['iPhone 13']),('iPad',pw.devices['iPad (gen 7)'])]:
  opts={k:v for k,v in device.items() if k!='default_browser_type'};context=b.new_context(**opts);page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:network.append({'url':r.url,'status':r.status}) if r.status>=400 and ('sine-zero' in r.url or '/assets/' in r.url) else None)
  page.goto('http://127.0.0.1:4179/-/');page.get_by_role('searchbox',name='教材を検索').fill('三角方程式：単位円で見つける4つの解');page.get_by_role('link',name='三角方程式：単位円で見つける4つの解を開く',exact=True).click();page.get_by_role('button',name='動かして探究',exact=True).click();page.wait_for_selector('#scene');assert page.locator('.katex-error').count()==0;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  def slide(t):page.get_by_label('角度θ',exact=True).evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))}',t)

  if opts.get('has_touch'):
   slider=page.get_by_label('角度θ',exact=True);slider.scroll_into_view_if_needed();box=slider.bounding_box();slider.tap(position={'x':box['width']*.45,'y':box['height']/2});assert 0<float(slider.input_value())<6.2831853072
  page.get_by_role('button',name='予想を記録して実験',exact=True).click();assert '選んで' in page.locator('#prediction-result').inner_text();page.locator('input[name=prediction][value="4"]').check();page.get_by_role('button',name='予想を記録して実験',exact=True).click();assert '4個' in page.locator('#prediction-result').inner_text()
  page.get_by_role('button',name='解説と4つの解を表示',exact=True).click();assert page.locator('#explanation').is_visible()
  for i in range(4):page.get_by_role('button',name=f'解{i+1}へ移動',exact=True).click();assert page.locator('#result-value').inner_text()=='0（解）'
  slide(2*3.141592653589793-1e-6);assert '解）' not in page.locator('#result-value').inner_text()
  page.get_by_role('button',name='sin θ = −1/2',exact=True).click();page.get_by_label('発光・軌跡を止める',exact=True).check();slide(.8)
  page.get_by_role('button',name='▶ 回転する',exact=True).click();page.wait_for_timeout(300);page.get_by_role('button',name='Ⅱ 一時停止',exact=True).click();old=float(page.get_by_label('角度θ',exact=True).input_value());page.wait_for_timeout(100);assert float(page.get_by_label('角度θ',exact=True).input_value())==old
  page.get_by_role('button',name='＋1°',exact=True).click();assert float(page.get_by_label('角度θ',exact=True).input_value())>old
  page.locator('#endpoint').select_option('yes');page.get_by_role('button',name='答え合わせ',exact=True).click();assert '指定範囲外' in page.locator('#endpoint-result').inner_text();page.locator('#endpoint').select_option('no');page.get_by_role('button',name='答え合わせ',exact=True).click();assert '正解' in page.locator('#endpoint-result').inner_text()
  for duration in [90,30]:
   page.get_by_role('button',name=f'{duration}秒で'+('理解' if duration==90 else '復習'),exact=True).click();page.wait_for_function('Number.isFinite(document.querySelector("video").duration)');assert abs(page.locator('video').evaluate('(v)=>v.duration')-duration)<.05;assert page.locator('video').evaluate('(v)=>[v.videoWidth,v.videoHeight]')==([1920,1080] if duration==90 else [1080,1920])
   print(name,duration,'ready',page.locator('video').evaluate('(v)=>({state:v.readyState,time:v.currentTime,error:v.error?.message,buffered:v.buffered.length})'),flush=True);page.wait_for_function('document.querySelector("video").readyState>=3');page.locator('video').evaluate('(v)=>{v.muted=true;return v.play()}');page.wait_for_function('document.querySelector("video").currentTime>0.05 && !document.querySelector("video").paused')
   page.locator('.chapter-list button').nth(4).click();page.wait_for_function('(t)=>document.querySelector("video").currentTime>=t-.15',arg=70 if duration==90 else 24)
   for ts in [duration*.1,duration*.55,duration-.5]:
    page.locator('video').evaluate('(v,t)=>{v.pause();v.currentTime=t}',ts);page.wait_for_function('(t)=>Math.abs(document.querySelector("video").currentTime-t)<.1',arg=ts);page.wait_for_function('document.querySelector("video").readyState>=2 && !document.querySelector("video").seeking')
  page.get_by_role('button',name='初期画面へ',exact=True).click();assert not page.locator('#explanation').is_visible();assert abs(float(page.get_by_label('角度θ',exact=True).input_value())-.8)<1e-5;assert not page.locator('#show-answers').is_checked();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.screenshot(path=str(TMP/f'{name}.png'),full_page=True)
  results.append({'device':name,'result':'PASS','checks':'一覧・数式・4解・端点・因数・スライダー・再生停止・コマ送り・解説・正誤判定・リセット・横溢れ・90秒/30秒のメディア再生とシーク'});context.close()
 b.close()
server.shutdown()
report={'browser':version,'devices':results,'javascriptErrors':errors,'httpErrors':network,'pdfPages':2,'limitation':'Linux Chromiumによる画面とタッチ環境の模擬。Windows/iPhone/iPad実機およびSafari未検証。'}
(TMP/'browser-verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report,ensure_ascii=False,indent=2));assert not errors and not network
