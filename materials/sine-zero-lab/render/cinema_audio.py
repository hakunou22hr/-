"""Original stereo score and matching captions, generated from the actual film timeline."""
from pathlib import Path
import subprocess,json,math,wave
import numpy as np
ROOT=Path(__file__).resolve().parents[3]
TMP=ROOT/'work/cinema-upgrade';TMP.mkdir(parents=True,exist_ok=True)
OUT=ROOT/'public/media/sine-zero-lab'

def model_data(duration):
 code=f'''import {{filmCaption,filmState,rawTime,EVENTS,CUTS}} from './materials/sine-zero-lab/src/cinema-model.mjs';
 const duration={duration},fps=24,segments=[];let last='';for(let i=0;i<duration*fps;i++){{const text=filmCaption(i/fps,duration);if(text!==last){{if(segments.length)segments.at(-1).end=i/fps;segments.push({{start:i/fps,text}});last=text}}}}segments.at(-1).end=duration;console.log(JSON.stringify({{segments,events:EVENTS.map(([t,a])=>[rawTime(t,duration),a]),cuts:CUTS.map(t=>rawTime(t,duration))}}));'''
 return json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT))

def create_audio(duration):
 data=model_data(duration);sr=48000;t=np.arange(sr*duration,dtype=np.float64)/sr;left=np.zeros(t.shape);right=np.zeros(t.shape)
 for j,f in enumerate([110,164.8138,220,261.6256,329.6276]):
  amp=.025 if j<2 else .016;env=.7+.3*np.sin(2*np.pi*(.035+j*.009)*t+j);tone=np.sin(2*np.pi*f*t+j*.7)*env*amp
  left+=tone*(.75+.2*np.sin(t*.09+j));right+=tone*(.75+.2*np.cos(t*.09+j))
 beat=(.5+.5*np.cos(2*np.pi*1.6*t))**28;left+=.021*np.sin(2*np.pi*55*t)*beat;right+=.021*np.sin(2*np.pi*55*t)*beat
 rng=np.random.default_rng(164)
 # Root events trigger spatial chimes and a low, gentle impact.
 for when,angle in data['events']:
  mask=(t>=when)&(t<when+1.7);dt=t[mask]-when;f={0:523.251,180:659.255,210:783.991,330:987.767}[angle];note=(np.sin(2*np.pi*f*dt)*np.exp(-3.5*dt)+.27*np.sin(2*np.pi*f*2*dt)*np.exp(-5*dt))*.12
  pan=(math.cos(math.radians(angle))+1)/2;left[mask]+=note*(1-pan*.5);right[mask]+=note*(.5+pan*.5)
 # Breath-like transitions align with camera cuts, not unrelated visual flashes.
 for when in data['cuts'][1:-1]:
  start=max(0,when-.6);mask=(t>=start)&(t<when+.4);dt=t[mask]-start;env=np.sin(np.pi*np.minimum(dt,1))**2;noise=rng.normal(0,1,len(dt));noise=np.convolve(noise,np.ones(7)/7,'same')*.034*env
  left[mask]+=noise;right[mask]+=noise[::-1]
 fade=np.minimum(t/1.4,1)*np.minimum((duration-t)/2.2,1);audio=np.column_stack([left*fade,right*fade]);peak=np.abs(audio).max()
 if peak>.75:audio*=.75/peak
 path=TMP/f'cinema-bgm-{duration}s.wav'
 with wave.open(str(path),'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
 def stamp(t):
  ms=round(t*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
 (OUT/f'sine-equation-{duration}s.srt').write_text('\n'.join(f'{i+1}\n{stamp(s["start"])} --> {stamp(s["end"])}\n{s["text"]}\n' for i,s in enumerate(data['segments'])))
 (OUT/f'story-{duration}s.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
 return path
if __name__=='__main__':
 for seconds in [90,30]:print(create_audio(seconds))
