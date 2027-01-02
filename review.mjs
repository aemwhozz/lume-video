// Same offline player for a single review or a handoff with multiple canvases.
export function reviewPage(versions){
 const serialized=JSON.stringify(versions.map(({name,profile,src,poster,timeline,revision,board})=>({name,profile,src,poster,timeline,revision,board}))).replaceAll('<','\\u003c');
 return `<!doctype html>
<html lang="pt-PT"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Nooncut · Projeção</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;background:#101113;color:#f5f4f2;font:16px/1.45 system-ui;max-width:1780px;padding:25px 3vw}
header,nav,footer,.tools,.stamp{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
header{padding-bottom:20px;border-bottom:1px solid #38393b}h1{font:34px/1 Georgia,serif;letter-spacing:-1px;margin:0}small,time,.stamp{font:13px/1.5 Consolas,monospace;color:#c7bdab}
button,a,input{font:inherit;color:inherit}button,a{cursor:pointer;border:1px solid #46474b;border-radius:8px;background:none;padding:9px 16px;text-decoration:none}button:hover,a:hover{background:#27282b}
[aria-pressed=true],button[aria-pressed=true]:hover,form button{color:#100e0b;background:#efe2c9;border-color:transparent}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(292px,24%);gap:3vw;margin-top:28px}.screen{min-height:48vh;background:#050507;display:grid;place-items:center;border-radius:10px;overflow:hidden}
figure{position:relative;width:100%;margin:0}video{display:block;width:100%}#safe{position:absolute;pointer-events:none;border:2px dashed #76f8cf;box-shadow:0 0 0 120vw #06070950}
h2{font:28px Georgia,serif;margin:8px 0 16px}.tools{padding:18px 0}#cuts button{display:flex;width:100%;border-width:1px 0 0;border-radius:0;padding:13px 0;text-align:left;gap:15px;align-items:baseline}
#cuts [aria-current=true]{color:#f0d297}#cuts [aria-current=true] time{color:inherit}#cuts time{flex-shrink:0;color:#96979b}#line{font:24px/1.4 Georgia,serif;margin:0;color:#f0e9dc;min-height:2.9em}
footer{margin-top:16px;justify-content:flex-start}form{display:flex;gap:8px;margin-top:20px}input[type=text]{min-width:0;flex:1;border:1px solid #494950;border-radius:8px;background:#191a1d;padding:12px}
ol{padding-left:0;list-style:none}li button{width:100%;text-align:left;overflow-wrap:anywhere}label{color:#c6c7cb}
@media(max-width:860px){main{grid-template-columns:1fr}.screen{min-height:0}nav{gap:6px}button,a{font-size:14px;padding:8px}body{padding:16px 4vw}}
</style>
<header><h1>Nooncut &nbsp; <small>REVISÃO</small></h1><nav aria-label="Formato"></nav></header>
<main><section><div class="screen"><figure><video controls playsinline preload="metadata"></video><div id="safe" hidden></div></figure></div>
<div class="tools"><label><input type="checkbox" id="guides"> Mostrar margens</label><small id="stamp"></small></div><p id="line"></p>
<footer><a id="download" download>Guardar MP4</a><a id="board">Ver storyboard</a></footer></section>
<aside><div class="stamp" id="version"></div><h2>Planos</h2><div id="cuts"></div>
<form><input type="text" id="note" placeholder="Nota neste instante" aria-label="Nota neste instante" required maxlength="800"><button>Marcar</button></form>
<ol></ol><button id="export" disabled>Guardar notas</button><p><small>Guarda as notas antes de fechar a página.</small></p></aside></main>
<script>
const versions=${serialized},get=x=>document.querySelector(x),v=get('video'),notes=[];let state;
function clock(t){return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function button(parent,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b}
function jump(t){v.currentTime=t;sync()}
function sync(){
 const t=v.currentTime||0,item=state.timeline.findLast(b=>b.at<=t)||state.timeline[0];get('#line').textContent=item.line||'';
 get('#stamp').textContent=clock(t)+'   ·   '+state.profile.width+' × '+state.profile.height;
 for(const b of get('#cuts').children)b.setAttribute('aria-current',String(item.id===b.dataset.beat));
}
function select(n,at=v.currentTime||0){
 const resume=!v.paused;state=versions[n];
 [...get('nav').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
 const p=state.profile;
 get('figure').style.maxWidth=(71*p.width/p.height)+'vh';
 get('#safe').style.inset=[p.top,p.right,p.bottom,p.left].map(x=>x+'%').join(' ');
 get('#version').textContent='VERSÃO  /  '+state.revision;
 v.pause();v.poster=state.poster;v.src=state.src;
 get('#download').href=state.src;get('#download').download=p.id+'.mp4';get('#board').href=state.board;
 get('#cuts').replaceChildren();
 state.timeline.forEach(b=>{const node=button(get('#cuts'),b.title,()=>jump(b.at));node.dataset.beat=b.id;const time=document.createElement('time');time.textContent=clock(b.at);node.prepend(time)});
 v.onloadedmetadata=()=>{if(at)jump(Math.min(at,v.duration));if(resume)v.play().catch(()=>{})};
 sync()
}
get('#guides').onchange=e=>get('#safe').hidden=!e.target.checked;
v.ontimeupdate=sync;
versions.forEach((s,i)=>button(get('nav'),s.name,()=>select(i)));
get('form').onsubmit=e=>{
 e.preventDefault();v.pause();const at=v.currentTime||0,n=versions.indexOf(state),text=get('#note').value.trim();
 if(!text)return;
 notes.push({target:state.profile.id,revision:state.revision,at,beat:state.timeline.findLast(b=>b.at<=at)?.id,text});
 const li=document.createElement('li');get('ol').append(li);
 button(li,clock(at)+' · '+state.name+' · '+text,()=>n===versions.indexOf(state)?jump(at):select(n,at));
 get('#note').value='';get('#export').disabled=false;
};
get('#export').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:'application/json'}));a.download='notas-nooncut.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
select(0)
</script></html>`;
}
