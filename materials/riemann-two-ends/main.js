import './style.css';import {createFilm} from './film.js';
let duration=90,t=0,playing=false,last=0,film;const $=s=>document.querySelector(s),canvas=$('#film');
const EDITIONS={90:'mdwgIazy3hQ',30:'Hf_x7y4tpl0'};
let player=null,ready=false;
const movieEl=()=>document.getElementById('movie');
// YouTube IFrame API
const apiReady=new Promise(res=>{if(window.YT&&window.YT.Player){res();return}const tag=document.createElement('script');tag.src='https://www.youtube.com/iframe_api';document.head.appendChild(tag);const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(prev)prev();res()}});
async function initPlayer(){await apiReady;player=new YT.Player('movie',{videoId:EDITIONS[duration],playerVars:{rel:0,playsinline:1},events:{onReady:()=>{ready=true}}})}
function pauseMovie(){if(ready&&player&&player.pauseVideo)player.pauseVideo()}
async function ready2(){film??=await createFilm(canvas,duration===30?1080:1920,duration===30?1920:1080);film.render(t,duration)}
function edition(d){duration=d;t=0;playing=false;film?.renderer.dispose();film=undefined;pauseMovie();if(ready&&player)player.cueVideoById(EDITIONS[d]);movieEl()?.classList.toggle('portrait',d===30);$('#lesson').classList.toggle('active',d===90);$('#short').classList.toggle('active',d===30);$('#seek').max=d;if(!canvas.hidden)ready2()}
const mp4=document.createElement('button');mp4.textContent='動画で見る';mp4.onclick=()=>{playing=false;canvas.hidden=true;if(movieEl())movieEl().hidden=false;$('#controls').hidden=true};document.querySelector('.toolbar').append(mp4);
$('#lesson').onclick=()=>edition(90);$('#short').onclick=()=>edition(30);$('#live').onclick=async()=>{pauseMovie();if(movieEl())movieEl().hidden=true;canvas.hidden=false;$('#controls').hidden=false;await ready2()};$('#play').onclick=()=>{if(t>=duration)t=0;playing=!playing};$('#reset').onclick=()=>{t=0;playing=false;film?.render(0,duration)};$('#seek').oninput=e=>{t=+e.target.value;film?.render(t,duration)};function loop(now){if(playing&&film){t=Math.min(duration,t+(now-last)/1000);film.render(t,duration);$('#seek').value=t;$('#time').textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')} / ${duration===90?'1:30':'0:30'}`;if(t===duration)playing=false}last=now;requestAnimationFrame(loop)}requestAnimationFrame(loop);
window.riemannPlayer={edition,ready:ready2,get film(){return film},get time(){return t}};
initPlayer();
if(new URLSearchParams(location.search).has('render')){document.body.innerHTML='';document.body.append(canvas);canvas.hidden=false;canvas.style='width:100vw;height:100vh;max-height:none';duration=Number(new URLSearchParams(location.search).get('d')||90);await ready2();window.renderFrame=(t)=>film.render(t,duration);window.renderCanvas=canvas;window.renderReady=true}
