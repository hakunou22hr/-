import { loadMath } from '../math.js';
import { drawGeometry } from './film.js';
import { chapters, classroomDuration, cueAt } from './story.js';

const scene = document.querySelector('#geometry-stage');
const canvas = scene.querySelector('canvas');
const classroom = scene.querySelector('video');
const seek = scene.querySelector('input[type="range"]');
const play = scene.querySelector('#geometry-play');
const clock = scene.querySelector('#geometry-clock');
const instruction = scene.querySelector('#geometry-detail');
const edition = scene.querySelector('select');
const navigation = scene.querySelector('nav');
const g = canvas.getContext('2d');
const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

let playing = false;
let frame = 0;
let last;
let time = 0;
let vertical = false;
let duration = 90;
let previousCue;
let pointer;
let pinned = false;
let previewFrame = 0;
let loaded = false;
const toTimestamp = value => `${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;

const buttons = chapters.map(chapter => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = chapter.label;
  button.addEventListener('click', () => {
    pause();
    time = chapter[vertical ? 'tall' : 'wide'];
    render();
  });
  navigation.append(button);
  return button;
});

function render() {
  const { cue } = cueAt(time,vertical);
  const inClassroom = time < classroomDuration(vertical);
  canvas.hidden = inClassroom;
  classroom.hidden = !inClassroom;
  if (inClassroom) {
    // Reuse the selected download's opening cut in the interactive player.
    if (classroom.readyState && Math.abs(classroom.currentTime-time)>(playing?.27:.03)) {
      classroom.currentTime = time;
    }
    if (playing && classroom.paused && !classroom.error) {
      classroom.play().catch(() => {});
    }
  } else {
    if (!classroom.paused) classroom.pause();
    drawGeometry(g,makeCanvas,canvas.width,canvas.height,time,vertical,pointer);
  }
  seek.value = time;
  clock.textContent = `${toTimestamp(time)} / ${toTimestamp(duration)}`;
  seek.setAttribute('aria-valuetext', toTimestamp(time));
  if (cue === previousCue) return;
  previousCue = cue;
  instruction.textContent = cue.detail.trim();
  buttons.forEach((button,index) => button.setAttribute('aria-current',chapters[index]===cue ? 'step' : 'false'));
}

function pause() {
  playing = false;
  classroom.pause();
  cancelAnimationFrame(frame);
  last = undefined;
  play.textContent = '再生';
}

function tick(now) {
  if (!playing) return;
  if (last !== undefined) time = Math.min(duration,time+(now-last)/1000);
  last = now;
  render();
  if (time < duration) frame = requestAnimationFrame(tick);
  else pause();
}

function setEdition() {
  vertical = edition.value === '30';
  duration = vertical ? 30 : 90;
  canvas.width = vertical ? 540 : 960;
  canvas.height = vertical ? 960 : 540;
  canvas.classList.toggle('geometry-tall',vertical);
  classroom.classList.toggle('geometry-tall',vertical);
  const master = document.querySelector(vertical ? '#geometry-tall' : '#geometry-wide');
  if (classroom.src !== master.src) classroom.src = master.src;
  seek.max = duration;
  time = 0;
  render();
}

try {
  await loadMath(url => new Promise((resolve,reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  }));
  setEdition();
  loaded = true;
  scene.querySelector('fieldset').disabled = false;
} catch (error) {
  scene.querySelector('fieldset').disabled = true;
  instruction.textContent = '数式を読み込めませんでした。下の動画で視聴できます。';
  console.error(error);
}

edition.addEventListener('change', () => { pause(); setEdition(); });
seek.addEventListener('input', () => { pause(); time = Number(seek.value); render(); });
play.addEventListener('click', () => {
  if (playing) { pause(); return; }
  if (time >= duration) time = 0;
  playing = true;
  play.textContent = '一時停止';
  frame = requestAnimationFrame(tick);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
classroom.addEventListener('loadedmetadata', () => { if (loaded) render(); });

function previewPointer() {
  if (loaded && !playing && !previewFrame) {
    previewFrame = requestAnimationFrame(() => {
      previewFrame = 0;
      if (!playing) render();
    });
  }
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height};
}

canvas.addEventListener('pointermove', event => {
  if (pinned || event.pointerType === 'touch') return;
  pointer = pointerPosition(event);
  previewPointer();
});
canvas.addEventListener('pointerleave', () => {
  if (pinned) return;
  pointer = null;
  previewPointer();
});
canvas.addEventListener('click', event => {
  pinned = !pinned;
  pointer = pinned ? pointerPosition(event) : null;
  previewPointer();
});
canvas.addEventListener('keydown', event => {
  const moves = { ArrowLeft:[-.05,0], ArrowRight:[.05,0], ArrowUp:[0,-.05], ArrowDown:[0,.05] };
  if (event.key === 'Escape') {
    pinned = false;
    pointer = null;
  } else if (Object.hasOwn(moves,event.key)) {
    const [dx,dy] = moves[event.key];
    const start = pointer ?? {x:.5,y:.5};
    const limit = v => Math.min(.97,Math.max(.03,v));
    pointer = {x:limit(start.x+dx),y:limit(start.y+dy)};
    pinned = true;
  } else return;
  event.preventDefault();
  previewPointer();
});
