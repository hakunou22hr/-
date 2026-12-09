"""Revise selected 3D scenes, retaining other frames from a verified earlier film.
The result is one standard H.264/AAC movie, with exact original audio timing.
Use export_cinema.py for a full first render; this editor requires its earlier MP4.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image
import subprocess,sys,os,json,io,shutil,time
ROOT=Path(__file__).resolve().parents[3];TMP=ROOT/'work/cinema-v3';TMP.mkdir(parents=True,exist_ok=True);OUT=ROOT/'public/media/sine-zero-lab'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'dist'),**kw)
 def log_message(self,*a):pass

def changed(t,duration):
 # Re-render factor explanations and the negative-height exploration.
 # Short edit maps these normalized boundaries to 3–7 and 13–24 seconds.
 return (12 <= t < 25 or 43 <= t < 70) if duration==90 else (3 <= t < 7 or 13 <= t < 24)
def read_exact(stream,n):
 data=stream.read(n)
 while len(data)<n:
  more=stream.read(n-len(data))
  if not more:raise RuntimeError('Earlier film ended before its declared frame count')
  data+=more
 return data

def export(duration,port):
 fps=24;w,h=(1920,1080) if duration==90 else (1080,1920);baseline=TMP/f'before-{duration}s.mp4';target=OUT/f'sine-equation-{duration}s.mp4';pending=TMP/f'revised-{duration}s-pending.mp4'
 if not baseline.exists():os.link(target,baseline)
 original=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(baseline)]));assert original['streams'][0]['nb_frames']==str(duration*fps)
 server=ThreadingHTTPServer(('0.0.0.0',port),Handler);Thread(target=server.serve_forever,daemon=True).start();errors=[];decoder=encoder=None;start=time.time();count=0
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']);page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and any(s in m.text for s in ['WebGL','THREE','shader']) else None)
   page.goto(f'http://127.0.0.1:{port}/materials/sine-zero-lab/?export&duration={duration}',timeout=60000);page.wait_for_function('window.filmReady',timeout=60000)
   decoder=subprocess.Popen(['ffmpeg','-v','error','-threads','1','-i',str(baseline),'-map','0:v:0','-filter_threads','1','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
   encoder=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-r',str(fps),'-i','-','-i',str(baseline),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','fast','-crf','20','-maxrate','7.2M','-bufsize','14.4M','-threads','2','-pix_fmt','yuv420p','-c:a','copy','-t',str(duration),'-movflags','+faststart',str(pending)],stdin=subprocess.PIPE)
   for frame in range(duration*fps):
    raw=read_exact(decoder.stdout,w*h*3);t=frame/fps
    if changed(t,duration):
     page.evaluate('(t)=>window.seekFilm(t)',t);jpeg=page.screenshot(type='jpeg',quality=92,animations='disabled');count+=1
    else:
     buffer=io.BytesIO();Image.frombytes('RGB',(w,h),raw).save(buffer,format='JPEG',quality=95,subsampling=0);jpeg=buffer.getvalue()
    encoder.stdin.write(jpeg)
    if frame==round((8 if duration==90 else 1.8)*fps):(TMP/f'poster-{duration}s.jpg').write_bytes(jpeg)
    if frame%(fps*5)==0:print(json.dumps({'duration':duration,'frame':frame,'total':duration*fps,'redrawn':count,'elapsed':round(time.time()-start)}),flush=True)
   assert decoder.stdout.read(1)==b'';decoder.stdout.close();assert decoder.wait()==0;encoder.stdin.close();assert encoder.wait()==0;assert not errors,errors;browser.close()
  result=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(pending)]));v=result['streams'][0];assert (v['width'],v['height'],int(v['nb_frames']))==(w,h,duration*fps);assert abs(float(result['format']['duration'])-duration)<.001
  os.replace(pending,target);shutil.copyfile(TMP/f'poster-{duration}s.jpg',OUT/f'poster-{duration}s.jpg');report={'duration':duration,'fps':fps,'frames':duration*fps,'width':w,'height':h,'redrawnFrames':count,'errors':errors,'audio':'copied from verified earlier film, no timing change','elapsedSeconds':round(time.time()-start)};(TMP/f'export-{duration}s.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(f'COMPLETE {duration}s',flush=True)
 finally:
  for process in [decoder,encoder]:
   if process and process.poll() is None:process.kill();process.wait()
  server.shutdown()
if __name__=='__main__':
 duration=int(sys.argv[1]);assert duration in [90,30];export(duration,int(sys.argv[2]))
