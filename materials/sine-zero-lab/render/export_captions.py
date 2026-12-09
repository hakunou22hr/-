from render_films import B,longcaps,shortcaps,OUT
import json

def stamp(t):
 ms=round(t*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
for duration in [90,30]:
 rows=[];story=[]
 for s in range(7):
  caps=longcaps[s] if duration==90 else [shortcaps[s]]
  for j,cap in enumerate(caps):
   begin=duration*(B[s]+(B[s+1]-B[s])*j/len(caps));end=duration*(B[s]+(B[s+1]-B[s])*(j+1)/len(caps));rows.append(f'{len(rows)+1}\n{stamp(begin)} --> {stamp(end)}\n{cap}\n');story.append({'start':round(begin,3),'end':round(end,3),'caption':cap})
 (OUT/f'sine-equation-{duration}s.srt').write_text('\n'.join(rows));(OUT/f'story-{duration}s.json').write_text(json.dumps(story,ensure_ascii=False,indent=2))
