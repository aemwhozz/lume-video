// A self-contained local comparison page. The only embedded fields come
// from preset IDs and dimensions, never transcripts or project paths.
export function gallery(results){
 const formats=results.filter(r=>r.status==='ready').map(({id,name,width,height,safePercent})=>({id,name,width,height,...safePercent}));
 const json=JSON.stringify(formats).replaceAll('<','\\u003c');
 return `<!doctype html>
<html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nooncut · Comparar versões</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101112;color:#eeede8;font:15px system-ui,sans-serif}main{width:min(1380px,96%);margin:auto;padding:16px 0}
header,footer,section,article>div{display:flex;align-items:center;gap:14px}header{justify-content:space-between;border-bottom:1px solid #383836;padding-bottom:14px}
h1{font:400 25px Georgia,serif;margin:0;letter-spacing:-.03em}small{color:#bcbcb7;font:12px monospace}section{justify-content:center;gap:clamp(10px,3vw,40px);align-items:start}
article{max-width:48%;min-width:0}article>div{justify-content:space-between;padding:14px 0;flex-wrap:wrap}
figure{margin:0 auto;position:relative;overflow:hidden;border-radius:6px;background:#050506}video{display:block;width:100%;height:100%}
i{display:none;position:absolute;pointer-events:none;outline:1.5px solid #f7e4ae;box-shadow:0 0 0 2000px #0008}.guides i{display:block}
select,button{font:inherit;border:1px solid #404040;background:#1b1c1d;color:inherit;padding:8px 12px;border-radius:6px;cursor:pointer;max-width:100%}
footer{max-width:960px;margin:16px auto}input[type=range]{min-width:32px;flex:1}input{accent-color:#e7d6ac}a{color:#f7e4ae;font-size:13px}
#play{background:#eeede8;color:#161616}label{cursor:pointer}output{font:12px monospace}
@media(max-width:700px){body{font-size:13px}header{flex-wrap:wrap}h1{font-size:21px}article>div{gap:6px}footer{gap:4px}button{padding:8px}small{font-size:10px}}
</style>
<main><header><h1>Nooncut &nbsp; / &nbsp; Comparar versões</h1><label><input type="checkbox" id="safe"> Mostrar margens</label></header>
<section></section>
<footer><button id="play">Reproduzir</button><input aria-label="Posição" type="range" min="0" max="1" step="0.001" value="0" id="seek"><output></output><button id="mute">Silenciar</button></footer>
</main>
<template><article><div><select></select><small></small></div><figure><video playsinline preload="auto"></video><i></i></figure><div><small></small><a download>Guardar MP4</a></div></article></template>
<script>
const list=${json},find=s=>document.querySelector(s),voices=[],play=find('#play'),seek=find('#seek');
const formTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function pause(){voices.forEach(v=>v.pause());play.textContent='Reproduzir'}
function sync(t){voices.forEach(v=>{if(v.readyState)v.currentTime=t})}
for(let index=0;index<Math.min(2,list.length);index++){
 const article=find('template').content.firstElementChild.cloneNode(true);
 find('section').append(article);
 const get=s=>article.querySelector(s),menu=get('select'),v=get('video'),f=get('figure');
 menu.setAttribute('aria-label','Versão '+(index+1));v.muted=index>0;voices.push(v);
 for(const [n,item] of list.entries())menu.append(new Option(item.name,n));
 menu.value=index;
 function choose(){
  pause();sync(0);
  const a=list[+menu.value],file=a.id+'.mp4';
  v.src=file;v.poster=a.id+'.jpg';get('a').href=file;
  f.style.aspectRatio=a.width+'/'+a.height;
  const size='min('+(68*a.width/a.height)+'vh,'+(list.length>1?'44vw':'93vw')+')';
  article.style.width=size;f.style.width='100%';
  get('i').style.inset=[a.top,a.right,a.bottom,a.left].map(n=>n+'%').join(' ');
  get('small').textContent=a.width+' × '+a.height;
  get('div:last-child small').textContent='Topo '+a.top+'% · Base '+a.bottom+'%';
 }
 menu.onchange=choose;choose();
}
const master=voices[0];
find('#safe').onchange=e=>document.body.classList.toggle('guides',e.target.checked);
find('#mute').onclick=e=>{master.muted=!master.muted;e.target.textContent=master.muted?'Ativar som':'Silenciar'};
play.onclick=async()=>{
 if(!master.paused)return pause();
 if(master.ended)sync(0);
 try{await Promise.all(voices.map(v=>v.play()));play.textContent='Pausa'}catch{pause()}
};
master.onended=pause;seek.oninput=()=>sync(seek.value*master.duration);
function tick(){
 if(master.duration){
  seek.value=master.currentTime/master.duration;
  find('output').textContent=formTime(master.currentTime)+' / '+formTime(master.duration);
  const second=voices[1];
  if(second&&!master.paused&&second.readyState>=2&&Math.abs(second.currentTime-master.currentTime)>.095)second.currentTime=master.currentTime;
 }
 requestAnimationFrame(tick);
}
tick();
</script></html>`;
}
