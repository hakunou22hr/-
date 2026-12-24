import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const short=process.argv[2]==='30';
const duration=short?30:90, fps=24;
const viewport=short?{width:720,height:1280}:{width:1280,height:720};
const url=process.env.APP_URL||'http://127.0.0.1:8899/materials/recurrence-fixed-point-cinematic/';
const output=new URL('../../../public/media/recurrence-fixed-point-cinematic/recurrence-'+duration+'s.mp4',import.meta.url);
await mkdir(new URL('.',output),{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
const encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-vf','scale=out_range=tv:out_color_matrix=bt709','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','20','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',output.pathname],{stdio:['pipe','inherit','inherit']});
const ended=once(encoder,'exit');
try {
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  await page.goto(url+'?render=1&film='+duration);
  await page.waitForFunction(()=>window.recurrenceFilm);
  await page.evaluate(()=>Promise.all([document.fonts.ready,window.recurrenceFilm.ready]));
  const cdp=await page.context().newCDPSession(page);
  for(let i=0;i<duration*fps;i++){
    await page.evaluate(t=>window.recurrenceFilm.seek(t),i/fps);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:91,fromSurface:true});
    if(!encoder.stdin.write(Buffer.from(data,'base64'))) {
      await Promise.race([
        once(encoder.stdin,'drain'),
        ended.then(([code])=>{throw new Error('FFmpeg exited '+code)}),
      ]);
    }
    if(i%240===0)console.log(duration+'s: '+i+'/'+duration*fps);
  }
  encoder.stdin.end();
  const [code]=await ended;
  if(code!==0)throw new Error('FFmpeg exited '+code);
} finally {
  encoder.stdin.destroy();
  await browser.close();
}
