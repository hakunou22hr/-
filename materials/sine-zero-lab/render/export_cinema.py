"""Export the actual Three.js cinema, with the same state used in the lesson.
Run after a Vite build. Includes a local-only server; no service or API is used.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from cinema_audio import create_audio
import subprocess,time,json,sys,shutil,os
ROOT=Path(__file__).resolve().parents[3];TMP=ROOT/'work/cinema-upgrade';TMP.mkdir(parents=True,exist_ok=True);OUT=ROOT/'public/media/sine-zero-lab'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(ROOT/'dist'),**k)
 def log_message(self,*a):pass

def export(duration,port=4183):
 fps=24;size={'width':1920,'height':1080} if duration==90 else {'width':1080,'height':1920};wav=create_audio(duration);temporary=TMP/f'cinema-{duration}s-pending.mp4'
 server=ThreadingHTTPServer(('0.0.0.0',port),Handler);Thread(target=server.serve_forever,daemon=True).start();errors=[]
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']);page=browser.new_page(viewport=size,device_scale_factor=1)
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and any(t in m.text for t in ['THREE','WebGL','shader']) else None)
   page.goto(f'http://127.0.0.1:{port}/materials/sine-zero-lab/?export&duration={duration}',timeout=60000);page.wait_for_function('window.filmReady',timeout=60000);assert page.evaluate('!!window.__cinemaState.world')
   command=['ffmpeg','-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-r',str(fps),'-i','-','-i',str(wav),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf','20','-maxrate','7.2M','-bufsize','14.4M','-threads','2','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-t',str(duration),'-movflags','+faststart',str(temporary)]
   encoder=subprocess.Popen(command,stdin=subprocess.PIPE);start=time.time();samples=[]
   try:
    for frame in range(duration*fps):
     t=frame/fps;page.evaluate('(t)=>window.seekFilm(t)',t);image=page.screenshot(type='jpeg',quality=92,animations='disabled');encoder.stdin.write(image)
     if frame%(fps*5)==0:
      state=page.evaluate('window.__cinemaState');samples.append({'frame':frame,'t':t,'point':state['point'],'world':state['world']});print(json.dumps({'duration':duration,'frame':frame,'total':duration*fps,'elapsed':round(time.time()-start)}),flush=True)
     if frame==round((8 if duration==90 else 1.8)*fps):(TMP/f'poster-{duration}s.jpg').write_bytes(image)
    encoder.stdin.close();assert encoder.wait()==0;assert not errors,errors
   except BaseException:
    encoder.kill();encoder.wait();raise
   browser.close()
  result=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(temporary)]));v=next(s for s in result['streams'] if s['codec_type']=='video');assert int(v['nb_frames'])==duration*fps;assert abs(float(result['format']['duration'])-duration)<.001;assert v['width']==size['width'] and v['height']==size['height']
  os.replace(temporary,OUT/f'sine-equation-{duration}s.mp4');shutil.copyfile(TMP/f'poster-{duration}s.jpg',OUT/f'poster-{duration}s.jpg')
  (TMP/f'export-{duration}s.json').write_text(json.dumps({'duration':duration,'frames':duration*fps,'fps':fps,'width':size['width'],'height':size['height'],'errors':errors,'samples':samples,'elapsedSeconds':round(time.time()-start)},ensure_ascii=False,indent=2)+'\n');print(f'COMPLETE {duration}s',flush=True)
 finally:server.shutdown()
if __name__=='__main__':
 duration=int(sys.argv[1]) if len(sys.argv)>1 else 90;assert duration in [90,30];export(duration,int(sys.argv[2]) if len(sys.argv)>2 else 4183)
