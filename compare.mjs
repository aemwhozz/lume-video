import fs from 'node:fs';
import path from 'node:path';
import {randomInt,randomUUID} from 'node:crypto';
import {check,media,write,mkdir,hash,digest,input,run,ff} from './core.mjs';

export function comparisonPage({names,brief,width,height,fps,seconds}){
 const payload=JSON.stringify({names,brief,width,height,fps,seconds}).replaceAll('<','\\u003c');
 return `<!doctype html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nooncut · Prova A/B</title>
<style>
*{box-sizing:border-box}body{background:#101113;color:#f5f4ef;font:16px/1.4 "Segoe UI",sans-serif;margin:auto;padding:22px 4vw 42px;max-width:1760px}
header,nav,footer,.row,.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{border-bottom:1px solid #37383a;padding-bottom:19px;margin-bottom:22px}
h1,h2{font:36px Georgia,serif;letter-spacing:-1px;margin:0}h2{font-size:29px}p{color:#bebebc;margin:12px 0 19px}small,time{font:14px Consolas,monospace;color:#e8cca6}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,24%);gap:3vw}aside{min-width:0}section{min-width:0}
figure{background:#050607;display:grid;place-items:center;position:relative;overflow:hidden;margin:0;border-radius:12px;isolation:isolate}video{grid-area:1/1;width:100%;max-height:69vh;display:block;opacity:0}video.on{opacity:1}
button,textarea,input{font:inherit;color:inherit}button{border:1px solid #474747;border-radius:8px;padding:9px 16px;cursor:pointer;background:transparent;min-width:40px}
button:hover{background:#302e2c}button[aria-pressed=true],.main{background:#ead2ae;color:#1a1610;border-color:transparent}
nav button{padding:9px 22px}button:disabled{opacity:.4;cursor:default}input[type=range]{width:100%;accent-color:#f0d4af;margin:18px 0 12px}
fieldset{border:0;border-top:1px solid #333;padding:11px 0 15px;margin:0}legend{padding:0 14px 0 0;color:#deddd8}
.row{flex-wrap:nowrap;gap:6px}fieldset button{flex:1;padding:7px 10px;font-size:15px}
textarea{width:100%;padding:10px 12px;background:#191a1c;border:1px solid #434447;border-radius:7px;min-height:70px;resize:vertical}
output{display:block;font:22px Georgia,serif;overflow-wrap:anywhere;margin-top:14px}footer{margin:12px 0}#result{color:#ead2ae}
@media(max-width:900px){body{padding:14px 4vw}main{grid-template-columns:1fr;gap:20px}button{font-size:14px;padding:8px 12px}h1{font-size:27px}header{gap:10px;margin-bottom:16px}h2{font-size:26px}nav{gap:6px}nav button{padding:7px 14px}small{font-size:12px}.bar{gap:6px}}
</style>
<header><h1>Nooncut &nbsp; <small>PROVA A/B</small></h1><nav aria-label="Escolher filme"><button aria-pressed="true">Filme A</button><button aria-pressed="false">Filme B</button></nav><small id="spec"></small></header>
<main><section>
<figure><video class="on" preload="auto" playsinline src="A.mp4" aria-label="Filme A"></video><video preload="auto" playsinline muted src="B.mp4" aria-label="Filme B"></video></figure>
<input id="seek" type="range" min="0" value="0" step=".001" aria-label="Instante">
<div class="bar"><button id="play" class="main">Reproduzir</button><time>0.00 s</time><div><button id="prev" aria-label="Fotograma anterior">−1</button> <button id="next" aria-label="Fotograma seguinte">+1</button></div><button id="mute">Sem som</button></div>
<p id="brief"></p><small>A / B &nbsp; Alternar filme &nbsp; · &nbsp; Espaço &nbsp; Pausa &nbsp; · &nbsp; ← → &nbsp; Fotograma</small>
<output id="result" aria-live="polite"></output></section>
<aside><h2>Qual escolherias?</h2><p>Vê as duas versões até ao fim. Marca o que funciona melhor antes de revelar os nomes.</p><div id="marks"></div>
<textarea aria-label="Notas" placeholder="O que mudarias e em que segundo?"></textarea>
<footer><button id="reveal" class="main">Revelar nomes</button><button id="save">Guardar avaliação</button></footer>
<small>As escolhas ficam nesta página até fechares.</small></aside></main>
<script>
const meta=${payload},q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const videos=all('video'),tabs=all('nav button'),seek=q('#seek'),votes={};
let selected=0,silent=false,revealed=false,epoch=0;
const active=()=>videos[selected];
q('#brief').textContent=meta.brief;q('#spec').textContent=meta.width+' × '+meta.height+'   /   '+meta.fps+' FPS   /   '+meta.seconds+' S';
seek.max=meta.seconds;
function audio(){videos.forEach((v,i)=>v.muted=silent||selected!==i)}
function select(i){
 if(i===selected)return;
 const t=active().currentTime,play=!active().paused;selected=i;audio();
 if(Math.abs(active().currentTime-t)>.018)active().currentTime=t;
 videos.forEach((v,k)=>{v.classList.toggle('on',k===i);v.setAttribute('aria-hidden',String(k!==i));tabs[k].setAttribute('aria-pressed',String(k===i))});
 if(play&&active().paused)active().play().catch(pause);
}
tabs.forEach((b,i)=>b.onclick=()=>select(i));
function pause(){epoch++;videos.forEach(v=>v.pause());q('#play').textContent='Reproduzir'}
function go(t){for(const v of videos)v.currentTime=Math.max(0,Math.min(t,meta.seconds-1/meta.fps));show()}
function show(){seek.value=active().currentTime;q('time').textContent=active().currentTime.toFixed(2)+' / '+meta.seconds+' s'}
function sync(){
 show();
 const other=videos[1-selected];
 if(!active().paused&&other.readyState>=2&&Math.abs(active().currentTime-other.currentTime)>.065)other.currentTime=active().currentTime;
 requestAnimationFrame(sync)
}
async function toggle(){
 if(!active().paused)return pause();
 if(active().ended||active().currentTime>=meta.seconds-1/meta.fps)go(0);
 const mine=++epoch;
 try{audio();await Promise.all(videos.map(v=>v.play()));if(mine===epoch)q('#play').textContent='Pausa'}catch{pause()}
}
function step(n){pause();go((Math.floor(active().currentTime*meta.fps+.001)+n+.001)/meta.fps)}
videos.forEach((v,i)=>{v.onended=()=>{if(i===selected)pause()};v.onerror=()=>q('#brief').textContent='Abre a pasta extraída com os dois filmes ao lado do HTML.'});
q('figure').onclick=toggle;q('#play').onclick=toggle;q('#prev').onclick=()=>step(-1);q('#next').onclick=()=>step(1);
q('#mute').onclick=()=>{silent=!silent;audio();q('#mute').textContent=silent?'Com som':'Sem som'};
seek.oninput=()=>go(+seek.value);
addEventListener('keydown',e=>{
 if(e.target.matches('textarea,input')||e.altKey||e.ctrlKey||e.metaKey)return;
 const action={a:()=>select(0),b:()=>select(1),' ':toggle,arrowleft:()=>step(-1),arrowright:()=>step(1)}[e.key.toLowerCase()];
 if(action){e.preventDefault();action()}
});
for(const prompt of ['Primeiros dois segundos','Clareza da demonstração','Leitura no ecrã','Ritmo e transições','Escolha para publicar']){
 const field=document.createElement('fieldset'),legend=document.createElement('legend'),row=document.createElement('div');
 legend.textContent=prompt;row.className='row';field.append(legend,row);q('#marks').append(field);
 for(const label of ['A','Empate','B']){
  const button=document.createElement('button');button.textContent=label;row.append(button);button.setAttribute('aria-pressed','false');
  button.onclick=()=>{votes[prompt]=label;for(const b of row.children)b.setAttribute('aria-pressed',String(b===button))}
 }
}
q('#reveal').onclick=()=>{revealed=true;q('#result').textContent='A  ·  '+meta.names[0]+'     /     B  ·  '+meta.names[1];q('#reveal').disabled=true};
q('#save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({films:meta.names,votes,revealed,notes:q('textarea').value},null,2)],{type:'application/json'}));
 a.download='nooncut-ab.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
audio();sync();
</script></html>`;
}

export function compare(root,a,b,opt={}){
 check(a&&b&&[a,b].every(n=>/\.mp4$/i.test(n)&&fs.statSync(n).isFile()),'Indica dois MP4 para a comparação.');
 const pair=randomInt(2)?[a,b]:[b,a];
 const info=pair.map(file=>{
  const streams=media(file).streams,v=streams.find(x=>x.codec_type==='video');
  check(v?.codec_name==='h264','Usa MP4 com vídeo H.264.');
  const [n,d]=v.avg_frame_rate.split('/').map(Number);
  return {width:v.width,height:v.height,frames:Number(v.nb_frames),fps:n/d,seconds:Number(v.duration),audio:streams.some(x=>x.codec_type==='audio')};
 });
 check(info.every(i=>Number.isFinite(i.seconds)&&Number.isFinite(i.frames)&&Number.isFinite(i.fps)&&i.fps>0)&&hash(info[0])===hash(info[1]),'Usa a mesma dimensão, cadência, duração, contagem de fotogramas e presença de som.');
 const tracks=info[0].audio?pair.map(f=>run(ff,['-v','error','-nostdin',...input(path.resolve(f)),'-map','0:a:0','-c:a','copy','-f','hash','-hash','sha256','-']).trim()):[];
 const audioMatch=tracks.length?tracks[0]===tracks[1]:null;
 const dir=path.resolve(root,'comparisons',randomUUID().slice(0,12));mkdir(dir);
 const names=pair.map(f=>path.basename(f,'.mp4'));
 const brief=(opt.brief||'Compara a primeira impressão, a legibilidade dos gestos e o resultado mostrado.')+(audioMatch===false?' As faixas de áudio diferem. Usa o modo sem som para isolar a imagem.':audioMatch?' Os dados da primeira faixa de áudio são idênticos.':'');
 pair.forEach((src,i)=>fs.copyFileSync(src,path.join(dir,i?'B.mp4':'A.mp4'),fs.constants.COPYFILE_EXCL));
 const player=path.join(dir,'index.html');
 write(player,comparisonPage({...info[0],names,brief}));
 write(path.join(dir,'proof.json'),{...info[0],audioMatch,tracks,films:pair.map((f,i)=>({slot:i?'B':'A',name:names[i],sha256:digest(f)}))});
 return {...info[0],audioMatch,player,folder:dir};
}
