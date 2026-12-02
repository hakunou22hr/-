import {clamp,ease,TAU} from './math.mjs';
const horizontal = [0,5,13,20,32,44,54,65,77,87,90];
const vertical = [0,3,3.62,4.45,8,13,16.5,18,24,27,30];
const worlds = [0,1,1,2,3,3,2,4,5,0];
const steps = [0,0,0,1,2,3,1,3,4,0];
export function frame(seconds,portrait=false) {
  const marks = portrait ? vertical : horizontal;
  const chapter = Math.min(9,marks.findLastIndex(mark=>seconds>=mark));
  const elapsed = seconds-marks[chapter];
  const duration = marks[chapter+1]-marks[chapter];
  const u = clamp(elapsed/duration);
  let n = steps[chapter];
  const revision = chapter===6 ? (portrait ? 1 : 4) : Infinity;
  const later = chapter===6 && elapsed>=revision;
  let t = chapter===6 ? (later ? Math.PI/4 : 0) : chapter>=3 && chapter<=5 ? (chapter-3)*1.12+.3 : 0;
  const rotationDuration = portrait ? 1.05 : 2.15;
  let rotation = [3,4,5,6,8].includes(chapter) ? ease((elapsed-(later?revision:0))/rotationDuration) : 1;
  if(chapter===6 && portrait) {
    n=3;
    t=2.54+TAU*1.08+elapsed*TAU/(3.5-rotationDuration)*1.08;
    rotation=1;
  }
  let start = t;
  let physical = 0;
  if(chapter===1) t = ease(u)*1.2;
  if(chapter===2) t = (portrait ? TAU*.54 : TAU*1.1)*u;
  if(chapter>=3 && chapter<=5) {
    if(chapter!==3 || u>.35) physical = ease((u-(chapter===3?.35:.17))*9)*ease((.89-u)*10);
    t += Math.max(0, elapsed-rotationDuration)*TAU/(duration-rotationDuration)*1.08;
  }
  if(chapter===7) t = u*TAU*1.35;
  if(chapter===8) { t = .75; start = t-TAU; }
  const world=portrait && chapter===6?3:worlds[chapter];
  return {seconds,chapter,world,u,n,t,start,rotation,physical,
    R:1,omega:1,portrait, layers:chapter>=7 && chapter<=8, selected:chapter===7?[0,1,2,3]:chapter===8?[0,1,2,3,4]:[n],
    rightAngle: [3,4,5,6,8].includes(chapter) && rotation > .92 && elapsed < rotationDuration+.7,
    fusion:chapter===8?ease((u-.35)*2.5):0, visibleTrace:true, radian:chapter===1,
    board:chapter===0?ease(u):1-ease(u)};
}
