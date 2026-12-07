import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { loadMath } from '../math.js';
import { drawGeometry } from './film.js';
import { openingDuration } from './story.js';
import { buildOpening, encoding, run } from './opening.mjs';

const editions = { wide: [90,1920,1080], tall: [30,1080,1920] };
const mode = process.argv[2];
if (!editions[mode] || !process.argv[3] || !process.argv[4] || !process.argv[5]) {
  throw new Error('Usage: node export.mjs wide|tall output-directory classroom-mp4 reference-corridor-mp4 [previous-geometry-mp4]');
}
const out = resolve(process.argv[3]);
const classroom = resolve(process.argv[4]);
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
const content = resolve(out,`coordinate-${mode}.mp4`);
const startFrame = openingDuration(vertical)*30;
const opening = await buildOpening({out,mode,width,height,classroom,corridor:resolve(process.argv[5])});
if (process.argv[6]) {
  // Preserve the existing math edit. Only the portrait timeline has been compressed.
  const start = vertical ? 207 : 360;
  const setpts = vertical ? '(PTS-STARTPTS)*10/11' : 'PTS-STARTPTS';
  await run(['-threads','2','-i',resolve(process.argv[6]),'-filter_threads','2',
    '-vf',`trim=start_frame=${start},setpts=${setpts},fps=30,tpad=stop_mode=clone:stop_duration=0.10,format=yuv420p`,
    '-frames:v',String(duration*30-startFrame),...encoding,content]);
} else {
  const ffmpeg = spawn('ffmpeg',[
    '-v','error','-y','-threads','2','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0',
    '-filter_threads','2','-vf',`scale=${width}:${height}:flags=bicubic:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
    ...encoding,content,
  ],{stdio:['pipe','inherit','inherit']});
  const done = once(ffmpeg,'close');
  for(let frame=startFrame;frame<duration*30;frame++){
    drawGeometry(g,createCanvas,logicalWidth,logicalHeight,frame/30,vertical);
    const jpeg = canvas.toBuffer('image/jpeg',93);
    if (!ffmpeg.stdin.write(jpeg)) await once(ffmpeg.stdin,'drain');
    if (frame%300===0) console.log(`${mode}: ${frame}/${duration*30}`);
  }
  ffmpeg.stdin.end();
  const [code]=await done;
  if (code) throw new Error(`Video export exited with status ${code}`);
}
const list = resolve(out,`shots-${mode}.txt`);
await writeFile(list,[...opening,`coordinate-${mode}.mp4`].map(file=>`file '${file}'\n`).join(''));
await run(['-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',path]);
console.log(path);
