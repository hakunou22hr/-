const EDITIONS = { '90': 's2uI0gUvm0k', '30': 'd6PuyDM0YpU' };
const frame = document.querySelector('#video-frame'), label = document.querySelector('#edition-label');
let current = new URLSearchParams(location.search).has('portrait') ? '30' : '90';
let player = null, ready = false;
const pending = [];

function applyEditionUI(edition) {
  frame.classList.toggle('portrait', edition === '30');
  label.textContent = edition === '30' ? '映画版30秒 · 縦9:16' : '映画版90秒 · 横16:9';
  document.querySelectorAll('[data-edition]').forEach(b => {
    const active = b.dataset.edition === edition;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}

function whenReady(fn) { if (ready) fn(); else pending.push(fn); }

function select(edition, startSeconds) {
  return new Promise(resolve => {
    whenReady(() => {
      applyEditionUI(edition);
      if (current !== edition || startSeconds !== undefined) {
        current = edition;
        const opts = { videoId: EDITIONS[edition] };
        if (startSeconds !== undefined) opts.startSeconds = startSeconds;
        player.loadVideoById(opts);
      }
      resolve();
    });
  });
}
window.__selectEdition = select;

function initPlayer() {
  player = new YT.Player('player', {
    videoId: EDITIONS[current],
    playerVars: { rel: 0, playsinline: 1 },
    events: {
      onReady: () => {
        ready = true;
        applyEditionUI(current);
        while (pending.length) pending.shift()();
      }
    }
  });
}

if (window.YT && YT.Player) {
  initPlayer();
} else {
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
  window.onYouTubeIframeAPIReady = initPlayer;
}

document.querySelectorAll('[data-edition]').forEach(b => b.onclick = () => select(b.dataset.edition));
document.querySelectorAll('[data-time]').forEach(b => b.onclick = () => select('90', Number(b.dataset.time) + .5));
document.querySelector('#restart').onclick = () => whenReady(() => { player.seekTo(0, true); player.playVideo(); });


// Independent original cinematic score; never modifies either YouTube video.
const musicButton = document.createElement('button');
musicButton.textContent = '♫ BGMをON';
musicButton.setAttribute('aria-pressed','false');
document.querySelector('.downloads').append(musicButton);
const note = document.querySelector('.idea .muted');
if (note) note.textContent = note.textContent.replace('ナレーション・BGMはありません。','ナレーションはありません。教材ページではオリジナルBGMを選択できます。');
let audio, bus, enabled = false, lastStep = -1, lastEdition = '', voices = new Set();
function stopScore() {
  for (const v of voices) { try { v.stop(); } catch {} }
  voices.clear(); lastStep = -1;
}
function tone(midi, length, gain, type, cutoff, delay=0) {
  const now = audio.currentTime + .015 + delay;
  const o = audio.createOscillator(), f = audio.createBiquadFilter(), a = audio.createGain();
  o.type = type; o.frequency.value = 440 * 2 ** ((midi-69)/12);
  f.type = 'lowpass'; f.frequency.value = cutoff;
  a.gain.setValueAtTime(.0001,now);
  a.gain.exponentialRampToValueAtTime(gain,now+Math.min(.08,length/3));
  a.gain.exponentialRampToValueAtTime(.0001,now+length);
  o.connect(f).connect(a).connect(bus); voices.add(o);
  o.onended=()=>{voices.delete(o);o.disconnect();f.disconnect();a.disconnect();};
  o.start(now);o.stop(now+length+.02);
}
const harmony = [[50,57,65,69],[46,53,62,65],[53,60,69,72],[48,55,64,67],[43,50,58,62],[50,57,65,69],[46,53,62,65],[45,52,61,67]];
const motif = [0,2,1,3,2,1,3,2];
function tickScore() {
  if (!enabled || !ready || !audio || audio.state !== 'running' || player.getPlayerState() !== 1) {
    if (voices.size || lastStep !== -1) stopScore(); return;
  }
  const t=player.getCurrentTime(), duration=player.getDuration() || Number(current);
  if (t>=duration-.15) {stopScore();return;}
  const p=t/duration, beat=.48, step=Math.floor(t/beat);
  if(lastEdition!==current || (lastStep>=0 && Math.abs(step-lastStep)>2)) stopScore();
  lastEdition=current;
  if(step===lastStep)return;
  lastStep=step;
  const chord=harmony[Math.floor(step/8)%harmony.length];
  const fade=Math.min(1,Math.max(.03,(duration-t)/2));
  const energy=(.35+.65*Math.sin(Math.PI*Math.min(.92,p)*.8))*fade;
  if(step%4===0 || voices.size===0){
    chord.forEach((n,i)=>tone(n,1.85,.027*energy,'triangle',1000+i*160));
    tone(chord[0]-12,1.6,.12*energy,'sine',500);
  }
  if(p>.10) tone(chord[motif[step%8]]+12,.43,.045*energy,'triangle',1800);
  if(p>.26 && step%2===0) tone(chord[0],.25,.055*energy,'sawtooth',550);
  if(p>.48 && p<.95 && step%4===0){
    tone(chord[0]-12,.36,.12*energy,'triangle',180);
    tone(chord[2],.85,.06*energy,'sawtooth',1200);
    tone(chord[3],.85,.045*energy,'triangle',1600);
  }
}
musicButton.addEventListener('click',async()=>{
  if(enabled){enabled=false;stopScore();musicButton.textContent='♫ BGMをON';musicButton.setAttribute('aria-pressed','false');return;}
  try {
    if(!audio){
      audio=new (window.AudioContext||window.webkitAudioContext)();
      bus=audio.createGain();bus.gain.value=1.8;
      const limiter=audio.createDynamicsCompressor();bus.connect(limiter).connect(audio.destination);
    }
    await audio.resume(); enabled=true;musicButton.textContent='♫ BGMをOFF';musicButton.setAttribute('aria-pressed','true');
    tone(62,.22,.12,'triangle',1600); tone(69,.35,.10,'triangle',1800,.15);
    whenReady(()=>player.playVideo()); tickScore();
  } catch {musicButton.textContent='BGMを再試行';}
});
setInterval(tickScore,60);
document.querySelectorAll('[data-edition],[data-time],#restart').forEach(b=>b.addEventListener('click',stopScore));
window.addEventListener('pagehide',()=>{stopScore();if(audio)audio.suspend();});

const testSound=document.createElement('button');testSound.textContent='音声テスト';document.querySelector('.downloads').append(testSound);testSound.onclick=async()=>{try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();bus=audio.createGain();bus.gain.value=1.8;bus.connect(audio.createDynamicsCompressor()).connect(audio.destination);}await audio.resume();tone(62,.5,.18,'triangle',1800);tone(69,.5,.15,'triangle',1800,.3);testSound.textContent='音声テスト（再実行）';}catch(e){testSound.textContent='音声エラー: '+e.message;}};
