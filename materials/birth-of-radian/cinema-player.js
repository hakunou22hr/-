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


// Original orchestral score, independent of the unchanged YouTube videos.
const musicButton=document.createElement('button');
musicButton.textContent='♫ オーケストラBGMをON';
musicButton.setAttribute('aria-pressed','false');
document.querySelector('.downloads').append(musicButton);
const status=document.createElement('span');status.setAttribute('role','status');document.querySelector('.downloads').append(status);
const note=document.querySelector('.idea .muted');
if(note)note.textContent=note.textContent.replace('ナレーション・BGMはありません。','ナレーションはありません。教材ページではオリジナルのオーケストラBGMを再生できます。');
const credit=document.createElement('small');
credit.innerHTML='音源：FluidR3 GM (Frank Wen ほか), <a href="https://gleitz.github.io/midi-js-soundfonts/">MIDI.js Soundfonts</a> — <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>（MP3変換音源を使用）';
document.querySelector('.idea').append(credit);
let ac,master,instruments,loading,enabled=false,last=-1,lastEdition='',active=[];
const names=['string_ensemble_1','french_horn','trombone','timpani','cello','orchestral_harp'];
function initAudio(){
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.85;const comp=ac.createDynamicsCompressor();master.connect(comp).connect(ac.destination);}
 return ac.resume();
}
function load(){
 if(!loading)loading=new Promise((resolve,reject)=>{
 const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/soundfont-player@0.12.0/dist/soundfont-player.min.js';
 script.onload=resolve;script.onerror=()=>reject(Error('音源ライブラリの読み込み失敗'));document.head.append(script);
 }).then(()=>Promise.all(names.map(n=>window.Soundfont.instrument(ac,n,{soundfont:'FluidR3_GM',format:'mp3',destination:master,nameToUrl:(name,sf,fmt)=>'https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/'+name+'-'+fmt+'.js'})))).then(x=>instruments=x).catch(e=>{loading=null;throw e;});
 return loading;
}
function stopScore(){for(const v of active){try{v.stop();}catch{}}active=[];last=-1;}
function play(i,n,d,g,offset=0){if(!instruments)return;const time=ac.currentTime+.025+offset;const v=instruments[i].play(n,time,{duration:d,gain:g,release:.18});active.push(v);if(active.length>100)active=active.slice(-100);}
const chords=[[50,57,62,65],[46,53,58,62],[48,55,60,63],[43,50,55,58],[51,58,63,67],[46,53,58,62],[48,55,60,64],[50,57,62,66]];
const lead=[[69,72,74,77],[70,74,77,74],[67,72,75,72],[67,70,74,79],[70,75,79,82],[77,74,70,74],[76,79,84,79],[78,81,86,81]];
function tick(){
 if(!enabled||!instruments||!ready||ac.state!=='running'||player.getPlayerState()!==1){if(last!==-1)stopScore();return;}
 const t=player.getCurrentTime(),duration=player.getDuration()||Number(current),p=t/duration,step=Math.floor(t/.36);
 if(lastEdition!==current||(last>=0&&(step<last||step-last>3)))stopScore();lastEdition=current;
 if(step===last)return;
 const first=last===-1;last=step;
 if(t>duration-.4){stopScore();return;}
 const bar=Math.floor(step/8)%8,c=chords[bar],m=lead[bar],b=step%8;
 const e=(.4+.6*Math.min(1,p*1.7))*Math.min(1,(duration-t)/2);
 if(first||b===0){c.forEach((n,j)=>play(0,n+12,2.7,.11*e));play(4,c[0]-12,2.65,.26*e);if(p>.28)play(2,c[0],2.45,.15*e);}
 if(p>.1){play(0,c[[0,2,1,3,2,1,3,2][b]]+12,.29,.16*e);if(b%2===0)play(5,c[b%4]+24,.65,.09*e);}
 if(p>.25&&(b===0||b===3||b===6))play(1,m[b===0?0:b===3?1:3],b===0?.96:b===3?.85:.66,.33*e);
 if(p>.4&&(b===0||b===4)){play(3,c[0]-12,.8,.52*e);play(3,c[0],.5,.19*e,.04);}
 if(p>.62&&p<.95&&(b===0||b===4)){play(1,m[b===0?2:3]-12,1.3,.24*e);play(2,c[1],1.25,.22*e);}
}
async function start(test=false){
 try{await initAudio();status.textContent='オーケストラ音源を読み込み中…';await load();await ac.resume();
 if(test){stopScore();[0,1,2].forEach(i=>play(i,62+i*5,1.25,.25));play(3,38,1,.5);status.textContent='音声テスト再生';return;}
 enabled=true;musicButton.textContent='♫ BGMをOFF';musicButton.setAttribute('aria-pressed','true');status.textContent='オーケストラBGM ON';whenReady(()=>player.playVideo());tick();
 }catch(e){enabled=false;musicButton.textContent='♫ BGMを再試行';status.textContent='音源エラー：'+e.message;}
}
musicButton.onclick=()=>{if(enabled){enabled=false;stopScore();musicButton.textContent='♫ オーケストラBGMをON';musicButton.setAttribute('aria-pressed','false');status.textContent='BGM OFF';}else start();};
const test=document.createElement('button');test.textContent='オーケストラ音声テスト';document.querySelector('.downloads').append(test);test.onclick=()=>start(true);
setInterval(tick,50);
document.querySelectorAll('[data-edition],[data-time],#restart').forEach(b=>b.addEventListener('click',stopScore));
window.addEventListener('pagehide',()=>{stopScore();if(ac)ac.suspend();});
