import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { classroomDuration, openingDuration } from './story.js';

export const encoding = [
  '-an','-c:v','libx264','-preset','veryfast','-threads','3','-crf','21',
  '-maxrate','5M','-bufsize','5M','-movflags','+faststart',
  '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
];

export async function run(args) {
  const proc = spawn('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
  const [status] = await once(proc,'close');
  if (status) throw new Error(`FFmpeg exited with status ${status}`);
}

export async function buildOpening({out, mode, width, height, classroom, corridor}) {
  const vertical=mode==='tall';
  const classroomFrames=classroomDuration(vertical)*30;
  const studentFrames=classroomFrames-60;
  const video=resolve(out,`classroom-${mode}.mp4`);
  const passage=resolve(out,`corridor-${mode}.mp4`);
  const fit=`scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:#0b2029,setsar=1,format=yuv420p`;
  const classroomCut=[
    '[0:v]fps=30,tpad=stop_mode=clone:stop_duration=0.10,split[students][board]',
    `[students]trim=end_frame=111,setpts=(PTS-STARTPTS)*${studentFrames}/111,fps=30,tpad=stop_mode=clone:stop_duration=0.10,trim=end_frame=${studentFrames},${fit}[wide]`,
    `[board]trim=start_frame=178:end_frame=238,setpts=PTS-STARTPTS,crop=w=840:h=472:x='24+280*t/2':y=22,${fit}[close]`,
    '[wide][close]concat=n=2:v=1:a=0[intro]',
  ].join(';');
  await run(['-threads','2','-i',classroom,'-filter_complex_threads','2','-filter_complex',classroomCut,
    '-map','[intro]','-frames:v',String(classroomFrames),'-r','30',...encoding,video]);

  const passFrames=(openingDuration(vertical)-classroomDuration(vertical))*30;
  const localCut=vertical
    ? 'trim=end_frame=43,setpts=(PTS-STARTPTS)*60/43,fps=30,tpad=stop_mode=clone:stop_duration=0.10'
    : 'setpts=PTS-STARTPTS';
  await run(['-threads','2','-ss',vertical?'0':'4','-i',corridor,
    '-filter_threads','2','-vf',`fps=30,${localCut},${fit}`,
    '-r','30','-frames:v',String(passFrames),...encoding,passage]);
  return [`classroom-${mode}.mp4`,`corridor-${mode}.mp4`];
}
