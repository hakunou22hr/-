import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, mkdir, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const media=new URL('./media/',import.meta.url)
const scratch=await mkdtemp(join(tmpdir(),'region-extrema-110-'))
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE_PATH??'playwright')
let browser,encoder
const waitFor=async process=>{
  const [code]=await once(process,'exit')
  if(code!==0)throw Error(`Process exit ${code}`)
}
const run=(name,args)=>waitFor(spawn(name,args,{stdio:'inherit'}))
const wav=join(scratch,'score.wav')
const silent=join(scratch,'film.mp4')
const pending=fileURLToPath(new URL('lesson.pending.mp4',media))
try{
  await mkdir(media,{recursive:true})
  await run('python',[fileURLToPath(new URL('soundtrack.py',import.meta.url)),wav])
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  await page.goto(process.argv[2]??'http://127.0.0.1:5173/materials/region-extrema-110/render.html')
  await page.waitForFunction(()=>typeof window.frame==='function')
  await page.evaluate(async()=>{await document.fonts.ready})
  encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',silent],{stdio:['pipe','inherit','inherit']})
  const completed=waitFor(encoder)
  const failed=new Promise((_,reject)=>encoder.stdin.once('error',reject))
  void failed.catch(()=>{});void completed.catch(()=>{})
  for(let start=0;start<2700;start+=10){
    const frames=await Promise.race([failed,page.evaluate(start=>{
      const canvas=document.querySelector('canvas')
      return Array.from({length:10},(_,i)=>{
        window.frame((start+i)/30)
        return canvas.toDataURL('image/jpeg',.94).split(',')[1]
      })
    },start)])
    for(const frame of frames)if(!encoder.stdin.write(Buffer.from(frame,'base64')))await Promise.race([failed,once(encoder.stdin,'drain')])
    if(start%300===0)console.log(`Frame ${start}/2700`)
  }
  encoder.stdin.end()
  await Promise.race([completed,failed])
  await run('ffmpeg',['-v','error','-y','-i',silent,'-i',wav,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','144k','-movflags','+faststart',pending])
  await rename(pending,new URL('lesson.mp4',media))
} finally {
  if(encoder?.exitCode===null)encoder.kill()
  await browser?.close()
  await rm(pending,{force:true})
  await rm(scratch,{recursive:true,force:true})
}
