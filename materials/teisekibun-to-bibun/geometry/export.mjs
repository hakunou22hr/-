import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { loadMath } from '../math.js';
import { drawGeometry } from './film.js';
import { classroomDuration } from './story.js';

const editions = { wide: [90,1920,1080], tall: [30,1080,1920] };
const mode = process.argv[2];
if (!editions[mode] || !process.argv[3] || !process.argv[4]) {
  throw new Error('Usage: node export.mjs wide|tall output-directory classroom-mp4');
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
const intro = resolve(out,`classroom-${mode}.mp4`);
const startFrame = classroomDuration(vertical)*30;
const encoding = [
  '-an','-c:v','libx264','-preset','veryfast','-threads','3','-crf','21',
  '-maxrate','5M','-bufsize','5M','-movflags','+faststart',
  '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
];
async function run(args) {
  const proc = spawn('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
  const [status] = await once(proc,'close');
  if (status) throw new Error(`FFmpeg exited with status ${status}`);
}
const students = startFrame - 60;
const fit = `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:#0b2029,setsar=1,format=yuv420p`;
const classroomCut=[
  '[0:v]fps=30,tpad=stop_mode=clone:stop_duration=0.10,split[students][board]',
  `[students]trim=end_frame=111,setpts=(PTS-STARTPTS)*${students}/111,fps=30,tpad=stop_mode=clone:stop_duration=0.10,trim=end_frame=${students}[wide]`,
  '[board]trim=start_frame=178:end_frame=238,setpts=PTS-STARTPTS[close]',
  `[wide][close]concat=n=2:v=1:a=0,${fit}[intro]`,
].join(';');
await run(['-threads','2','-i',classroom,'-filter_complex_threads','2','-filter_complex',classroomCut,
  '-map','[intro]','-frames:v',String(startFrame),'-r','30',...encoding,intro]);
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
const list = resolve(out,`shots-${mode}.txt`);
await writeFile(list,`file 'classroom-${mode}.mp4'\nfile 'coordinate-${mode}.mp4'\n`);
await run(['-f','concat','-safe','1','-i',list,'-c','copy','-movflags','+faststart',path]);
console.log(path);
