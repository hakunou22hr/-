import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { loadMath } from '../math.js';
import { drawGeometry } from './film.js';

const editions = { wide: [90,1920,1080], tall: [30,1080,1920] };
const mode = process.argv[2];
if (!editions[mode] || !process.argv[3]) {
  throw new Error('Usage: node export.mjs wide|tall output-directory');
}
const out = resolve(process.argv[3]);
await mkdir(out,{recursive:true});
const [duration,width,height] = editions[mode];
const vertical = mode === 'tall';
const logicalWidth = width/2;
const logicalHeight = height/2;
const scale = 1.25;
const canvas = createCanvas(logicalWidth*scale,logicalHeight*scale);
const g = canvas.getContext('2d');
g.scale(scale,scale);
const font = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';
if (!GlobalFonts.registerFromPath(font,'Noto Sans CJK JP')) throw new Error('Japanese font unavailable');
await loadMath(url => loadImage(new URL(url).pathname));

const path = resolve(out,`integral-geometry-${duration}s.mp4`);
const ffmpeg = spawn('ffmpeg',[
  '-v','error','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0',
  '-filter_threads','2','-vf',`scale=${width}:${height}:flags=bicubic:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
  '-an','-c:v','libx264','-preset','veryfast','-threads','3','-crf','21',
  '-maxrate','5M','-bufsize','5M','-movflags','+faststart',
  '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',path,
],{stdio:['pipe','inherit','inherit']});
const done = once(ffmpeg,'close');
for(let frame=0;frame<duration*30;frame++){
  drawGeometry(g,createCanvas,logicalWidth,logicalHeight,frame/30,vertical);
  const jpeg = canvas.toBuffer('image/jpeg',93);
  if (!ffmpeg.stdin.write(jpeg)) await once(ffmpeg.stdin,'drain');
  if (frame%300===0) console.log(`${mode}: ${frame}/${duration*30}`);
}
ffmpeg.stdin.end();
const [code]=await done;
if (code) throw new Error(`Video export exited with status ${code}`);
console.log(path);
