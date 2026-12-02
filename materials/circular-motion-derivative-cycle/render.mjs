// Run with CANVAS_PACKAGE set to the absolute @napi-rs/canvas entry point.
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {environmentNames} from './environments.mjs';
import {once} from 'node:events';
import {drawFilm} from './film.mjs';

const {createCanvas,GlobalFonts,loadImage}=await import(process.env.CANVAS_PACKAGE || '@napi-rs/canvas');
GlobalFonts.loadSystemFonts();
const environments=await Promise.all(environmentNames.map(name=>
  loadImage(fileURLToPath(new URL(`../../public/media/circular-motion-environments/${name}.jpg`,import.meta.url)))
));
const portrait=process.argv[2]==='30';
const seconds=portrait?30:90;
const width=portrait?1080:1920,height=portrait?1920:1080;
const filename=process.argv[3];
const reviews=process.argv[4];
const canvas=createCanvas(width,height), ctx=canvas.getContext('2d',{alpha:false});
// canvas.data() returns RGBA bytes. Assert the order before sending raw frames
// to FFmpeg so the reference stills and the encoded film use the same palette.
ctx.fillStyle='#e3250b';
ctx.fillRect(0,0,1,1);
const [red,green,blue]=canvas.data();
if(red!==0xe3 || green!==0x25 || blue!==0x0b) throw new Error('Expected packed RGBA pixels from canvas.data()');
if(reviews) await mkdir(reviews,{recursive:true});
const reviewTimes=portrait?[1,6,10,15,21,26,29]:[2,9,17,26,38,49,59,70,81,85,89];
if(filename==='stills'){
  for(const second of reviewTimes){
    drawFilm(ctx,width,height,second,portrait,environments);
    await writeFile(`${reviews}/${seconds}s-${String(second).padStart(2,'0')}.jpg`,canvas.toBuffer('image/jpeg',91));
  }
  process.exit(0);
}
const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',`${width}x${height}`,'-framerate','30','-i','pipe:0','-c:v','libx264','-threads','3','-preset','veryfast','-crf','20','-maxrate','7200k','-bufsize','14400k','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',filename],{stdio:['pipe','inherit','inherit']});
const closed=once(child,'close');
for(let f=0;f<seconds*30;f++){
  drawFilm(ctx,width,height,f/30,portrait,environments);
  if(reviews&&reviewTimes.includes(f/30)) await writeFile(`${reviews}/${seconds}s-${String(f/30).padStart(2,'0')}.jpg`,canvas.toBuffer('image/jpeg',91));
  if(!child.stdin.write(canvas.data())) await once(child.stdin,'drain');
  if(f%300===0) console.log(`${seconds}s film: ${f/30}s rendered`);
}
child.stdin.end();
const [code]=await closed;
if(code!==0) process.exit(code||1);
