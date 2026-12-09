"""Deterministic, offline mathematical animation. Pillow + matplotlib + FFmpeg."""
from pathlib import Path
import math, subprocess, json, wave, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
os.environ.setdefault('MPLCONFIGDIR',str(Path(__file__).resolve().parents[3]/'work/sine-zero-lab/mpl-cache'))
import matplotlib
matplotlib.use('Agg')
from matplotlib.mathtext import math_to_image
from matplotlib.font_manager import FontProperties
ROOT=Path(__file__).resolve().parents[3]
TMP=ROOT/'work/sine-zero-lab'; TMP.mkdir(parents=True,exist_ok=True)
OUT=ROOT/'public/media/sine-zero-lab'; OUT.mkdir(parents=True,exist_ok=True)
W,H,FPS=1280,720,30
TAU=2*math.pi
CYAN=(97,216,255); GOLD=(255,209,116); GREEN=(111,241,187); VIOLET=(184,159,255); WHITE=(235,244,255); MUTED=(147,170,200)
fontfile='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
fonts={n:ImageFont.truetype(fontfile,n) for n in [13,15,16,18,20,22,24,28,32,36,42]}
D=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
def text(d,pos,s,size=20,color=WHITE,anchor=None): d.text(pos,s,font=fonts[size],fill=color,anchor=anchor)
def mix(a,b,t):return a+(b-a)*max(0,min(1,t))
def ease(t):t=max(0,min(1,t));return t*t*(3-2*t)
def glow(d,x,y,color,r=5,strength=1):
 for k,alpha in [(18,12),(11,25),(6,65)]:d.ellipse((x-r-k,y-r-k,x+r+k,y+r+k),fill=(*color,int(alpha*strength)))
 d.ellipse((x-r,y-r,x+r,y+r),fill=(*color,255))
exprs=[r'2\sin^2\theta+\sin\theta=0',r'\sin\theta\,(2\sin\theta+1)=0',r'\sin\theta=0',r'\sin\theta=-\frac{1}{2}',r'\theta=\pi+\frac{\pi}{6}=\frac{7\pi}{6}',r'\theta=2\pi-\frac{\pi}{6}=\frac{11\pi}{6}',r'\theta=0,\;\pi,\;\frac{7\pi}{6},\;\frac{11\pi}{6}']
eqs=[]
for i,expr in enumerate(exprs):
 p=TMP/f'eq{i}.png';math_to_image('$'+expr+'$',str(p),dpi=155,format='png',color='black',prop=FontProperties(size=25));im=Image.open(p).convert('RGBA');a=np.array(im);a[:,:,3]=255-a[:,:,:3].min(axis=2);a[:,:,:3]=[235,244,255];im=Image.fromarray(a);bbox=im.getbbox();im=im.crop(bbox)
 if im.width>1040:im=im.resize((1040,round(im.height*1040/im.width)),Image.Resampling.LANCZOS)
 eqs.append(im)
# Reusable stage. All moving points are computed from theta, never hand placed.
base=Image.new('RGB',(W,H),(7,13,27));bd=ImageDraw.Draw(base)
for y in range(H):
 v=int(10*math.exp(-((y-350)/240)**2));bd.line((0,y,W,y),fill=(7,13+v//2,27+v))
for gx in range(0,W,40):bd.line((gx,206,gx,620),fill=(15,28,46))
for gy in range(220,630,40):bd.line((35,gy,1245,gy),fill=(15,28,46))
# Star field deterministic, quiet enough to preserve graph readability.
rng=np.random.default_rng(7)
for x,y in rng.integers([0,0],[W,H],size=(65,2)):bd.ellipse((int(x),int(y),int(x)+1,int(y)+1),fill=(46,65,88))
CX,CY,R=326,405,166
GX,GY,GW,GH=665,405,533,166
roots=[0,math.pi,7*math.pi/6,11*math.pi/6]
rootnames=['0','π','7π/6','11π/6']
heads=['円と波で、解を見つける','積を 0 にするのは、どちら？','高さ 0 の点は、2つ','高さ −1/2 の交点を探す','第3象限：π から π/6 進む','第4象限：2π より π/6 手前','4つの角。範囲まで確かめる。']
longcaps=[['単位円の高さが sin θ。回転と波を、同時に見てみよう。'],['共通因数 sin θ でくくる。積が 0 なら、少なくとも一方が 0。','sin θ で割ってはいけない。sin θ＝0 の解を落としてしまう。'],['sin θ＝0 は x 軸上の点。θ＝0 と θ＝π を拾う。','右端の 2π は範囲外。同じ点でも、θ＝0 は含む。'],['2 sin θ＋1＝0 より sin θ＝−1/2。円の下半分を見よう。','基準角は π/6。高さ −1/2 の水平線が円と2か所で交わる。'],['π＋π/6＝7π/6。下半分の左側、第3象限の交点。','sin(7π/6)＝−1/2。元の式に戻すと 2×1/4−1/2＝0。'],['2π−π/6＝11π/6。下半分の右側、第4象限の交点。'],['解は 0、π、7π/6、11π/6。4つを合わせる。','0 ≦ θ < 2π。始点 0 は含め、終点 2π は含めない。']]
shortcaps=['高さ sin θ と、角 θ をつなぐ。','sin θ で割らず、因数分解する。','sin θ＝0 → θ＝0、π。2π は除く。','sin θ＝−1/2。基準角は π/6。','第3象限：θ＝7π/6。','第4象限：θ＝11π/6。','4つの解。0 は含む、2π は含まない。']
B=[0,6/90,18/90,36/90,51/90,66/90,78/90,1]
def state(t,duration):
 q=min(t/duration,.999999);s=next(i for i in range(7) if B[i]<=q<B[i+1]);u=(q-B[s])/(B[s+1]-B[s]);v=ease(u)
 if s==0:theta=TAU*v
 elif s==1:theta=.3+5.3*v
 elif s==2:theta=math.pi*ease(min(u/.65,1))
 elif s==3:theta=math.pi+math.pi/2*v
 elif s==4:theta=mix(math.pi,7*math.pi/6,ease(min(u/.5,1)))
 elif s==5:theta=mix(7*math.pi/6,11*math.pi/6,ease(min(u/.65,1)))
 else:theta=TAU*v
 return s,u,min(theta,TAU-1e-8)
def frame(t,duration):
 im=base.copy().convert('RGBA');layer=Image.new('RGBA',(W,H));d=ImageDraw.Draw(layer);s,u,theta=state(t,duration);sy=math.sin(theta);px=CX+R*math.cos(theta);py=CY-R*sy
 text(d,(42,24),'SINE / ZERO LAB',15,CYAN);text(d,(1238,24),f'{duration} SEC  /  数学Ⅱ  三角関数',15,MUTED,'ra');text(d,(42,59),heads[s],28)
 eq=eqs[s];im.alpha_composite(eq,(42,111));text(d,(1236,83),'0 ≦ θ < 2π',22,GOLD,'ra')
 d.line((42,193,1238,193),fill=(47,69,96),width=1)
 text(d,(65,222),'UNIT CIRCLE',15,MUTED);text(d,(666,222),'y = sin θ',18,CYAN)
 # circle and axes
 d.ellipse((CX-R,CY-R,CX+R,CY+R),outline=(71,96,125),width=2)
 for rr in [R+7,R+13]:d.arc((CX-rr,CY-rr,CX+rr,CY+rr),int(-t*6),int(-t*6+95),fill=(28,63,82),width=1)
 d.line((CX-R-31,CY,CX+R+34,CY),fill=(95,117,143),width=1);d.line((CX,CY-R-23,CX,CY+R+24),fill=(95,117,143),width=1)
 text(d,(CX+R+22,CY+10),'x',15,MUTED);text(d,(CX+10,CY-R-20),'y',15,MUTED)
 for val in [-1,1]:text(d,(CX-13,CY-R*val),str(val),15,MUTED,'rm')
 # waveform axes and completed path
 for val in [-1,-.5,0,.5,1]:
  yy=GY-GH*val;d.line((GX,yy,GX+GW,yy),fill=(35,53,76) if val else (100,120,147),width=1);text(d,(GX-12,yy),str(val).replace('.0',''),15,MUTED,'rm')
 d.line((GX,GY-GH-12,GX,GY+GH+17),fill=(90,113,143),width=1)
 for a,label in [(0,'0'),(math.pi/2,'π/2'),(math.pi,'π'),(3*math.pi/2,'3π/2'),(TAU,'2π')]:
  xx=GX+GW*a/TAU;d.line((xx,GY-GH,xx,GY+GH),fill=(28,46,66));text(d,(xx,GY+GH+25),label,16,MUTED,'mm')
 pts=[(GX+GW*a/TAU,GY-GH*math.sin(a)) for a in np.linspace(0,TAU,220)];d.line(pts,fill=(43,85,113),width=2)
 upto=theta if s<6 else TAU;pts=[(GX+GW*a/TAU,GY-GH*math.sin(a)) for a in np.linspace(0,upto,max(2,round(150*upto/TAU)))];d.line(pts,fill=CYAN,width=3)
 # highlighted constraint, synchronized horizontal projection
 target=0 if s==2 else -.5
 if s>=2:
  col=GREEN if s==2 else VIOLET;yy=CY-R*target;d.line((CX-R-26,yy,CX+R+26,yy),fill=(*col,175),width=2);gy=GY-GH*target;d.line((GX,gy,GX+GW,gy),fill=(*col,170),width=2)
  text(d,(CX+R+32,yy-26),'0' if s==2 else '−1/2',18,col,'lm')
 # linkage dashed line and radial sweep
 for xx in np.arange(px,GX+GW*theta/TAU,14):d.line((xx,py,xx+6,py),fill=(84,128,152,130),width=1)
 trail=[(CX+R*math.cos(a),CY-R*math.sin(a)) for a in np.linspace(max(0,theta-.65),theta,35)];d.line(trail,fill=(53,136,163),width=4)
 d.line((CX,CY,px,py),fill=CYAN,width=3);d.line((px,py,px,CY),fill=(97,216,255,120),width=2)
 # angle arc strictly increases counterclockwise
 if theta>.02:d.arc((CX-42,CY-42,CX+42,CY+42),-math.degrees(theta),0,fill=CYAN,width=2)
 glow(d,px,py,CYAN,5);wx=GX+GW*theta/TAU;wy=GY-GH*sy;glow(d,wx,wy,CYAN,5)
 # Mark solutions only after corresponding reasoning, with bloom.
 known=([0,1] if s>=2 else [])+([2] if s>=4 else [])+([3] if s>=5 else [])
 for i in known:
  a=roots[i];xx=CX+R*math.cos(a);yy=CY-R*math.sin(a);glow(d,xx,yy,GOLD,5)
  tx=xx+(18 if math.cos(a)>=0 else -18);ty=yy+(17 if sy<-.95 else 0);text(d,(tx,ty),rootnames[i],18,GOLD,'lm' if math.cos(a)>=0 else 'rm')
  gx=GX+GW*a/TAU;gy=GY-GH*math.sin(a);glow(d,gx,gy,GOLD,5)
 # Excluded endpoint stays hollow and labeled in theta-space, distinct from 0.
 if s>=2:
  xx=GX+GW;d.ellipse((xx-7,GY-7,xx+7,GY+7),fill=(8,16,29),outline=(255,132,147),width=2);text(d,(xx-4,GY-22),'除外',15,(255,153,166),'rm')
 # Reference angle arcs at the two lower intersections.
 if s in [3,4,5]:
  aa,bb=(math.pi,7*math.pi/6) if s!=5 else (11*math.pi/6,TAU);rr=65;d.arc((CX-rr,CY-rr,CX+rr,CY+rr),-math.degrees(bb),-math.degrees(aa),fill=GOLD,width=3);text(d,(CX-95 if s!=5 else CX+75,CY+28),'π/6',16,GOLD)
 # live values, no false zero rounding claims
 if s<6:
  text(d,(65,606),f'θ = {theta/math.pi:.3f}π',18,WHITE);text(d,(282,606),f'sin θ = {sy:+.3f}',18,CYAN)
 else:text(d,(65,606),'0 と 2π は同じ点。でも、範囲の扱いは違う。',18,GOLD)
 if s==1:
  v1=sy;v2=2*sy+1;res=v1*v2;text(d,(666,606),f'{v1:+.3f} × {v2:+.3f} = {res:+.3f}',18,GOLD)
 else:text(d,(666,606),'円の高さ ＝ 波の高さ',18,MUTED)
 # one clear caption strip, separated from graphs
 d.rounded_rectangle((32,645,1248,698),radius=10,fill=(20,37,58,245),outline=(43,67,92))
 cap=shortcaps[s] if duration==30 else longcaps[s][min(int(u*len(longcaps[s])),len(longcaps[s])-1)]
 text(d,(W//2,670),cap,20,WHITE,'mm')
 # progress, chapter nodes
 d.line((42,711,1238,711),fill=(33,52,75),width=3);d.line((42,711,42+1196*t/duration,711),fill=CYAN,width=3)
 for b in B[:-1]:xx=42+1196*b;d.ellipse((xx-3,708,xx+3,714),fill=GOLD if t/duration>=b else (64,83,105))
 # subtle outward pulse near established roots
 for i in known:
  a=roots[i]
  if abs(theta-a)<.04:
   rr=9+18*((t*1.2)%1);xx=CX+R*math.cos(a);yy=CY-R*math.sin(a);d.ellipse((xx-rr,yy-rr,xx+rr,yy+rr),outline=(*GOLD,100),width=1)
 return Image.alpha_composite(im,layer).convert('RGB')
def audio(duration):
 sr=48000;t=np.arange(duration*sr,dtype=np.float64)/sr;out=np.zeros(t.shape)
 # Original synthesized ambient bed; no third-party recordings or voice clone.
 for j,f in enumerate([130.8128,196,261.6256,329.6276]):out+=.027*np.sin(TAU*f*t+j*.8)*(0.65+.35*np.sin(TAU*.065*t+j))
 pulse=(.5+.5*np.cos(TAU*2*t))**22;out+=.014*np.sin(TAU*65.406*t)*pulse
 for q in B[1:-1]:
  start=q*duration;mask=(t>=start)&(t<start+1.4);dt=t[mask]-start;out[mask]+=.08*np.sin(TAU*783.99*dt)*np.exp(-4*dt)+.025*np.sin(TAU*1174.66*dt)*np.exp(-5*dt)
 out*=np.minimum(t/1.8,1)*np.minimum((duration-t)/2,1);path=TMP/f'bgm-{duration}.wav'
 with wave.open(str(path),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
 return path
if __name__=='__main__':
 for duration in [int(x) for x in sys.argv[1:]] or [90,30]:
  assert duration in [30,90];wav=audio(duration);target=OUT/f'sine-equation-{duration}s.mp4'
  cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(wav),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf','22','-threads','2','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-t',str(duration),'-movflags','+faststart',str(target)]
  process=subprocess.Popen(cmd,stdin=subprocess.PIPE)
  for k in range(duration*FPS):
   process.stdin.write(frame(k/FPS,duration).tobytes())
   if k%(FPS*10)==0:print(f'{duration}s: rendered {k//FPS}s',flush=True)
  process.stdin.close();assert process.wait()==0;print(f'Finished {target} ({target.stat().st_size/1e6:.2f} MB)',flush=True)
  frame(duration*.91,duration).save(OUT/f'poster-{duration}s.jpg',quality=93)
 # A checked storyboard gives a quick overview of the entire long film.
 sheet=Image.new('RGB',(1280,1080),(6,12,24))
 for i,t in enumerate([3,12,29,44,59,72]):sheet.paste(frame(t,90).resize((640,360),Image.Resampling.LANCZOS),((i%2)*640,(i//2)*360))
 sheet.save(TMP/'storyboard.jpg',quality=92)
