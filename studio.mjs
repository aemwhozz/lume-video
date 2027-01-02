import fs from 'node:fs';
import path from 'node:path';
import {write,check} from './core.mjs';
import {profiles} from './layouts.mjs';
import {audience,audiences,look} from './audiences.mjs';
import {languageKit} from './language.mjs';
import {library,typeCSS,catalog,supportCatalog,studioType,stack,fallbacks} from './type.mjs';
import {checkCopy} from './copy.mjs';
import {kinetics} from './kinetic.mjs';
import {stage} from './stage.mjs';
import {registerPrint} from './print.mjs';

// Portable opening card. Safe rectangles are fractions of the target's usable area.
// Art can extend beneath platform controls. Text and evidence stay in the safe zone.
export function opening(a,style,words=a.sample,target='youtube'){
 const label=words.label.trim(),title=words.title.trim(),line=words.line.trim();
 const count=Array.from(new Intl.Segmenter(undefined,{granularity:'word'}).segment(title+' '+line)).filter(w=>w.isWordLike).length;
 const duration=Math.max(5,Math.ceil(2*(1+count*(a.id==='health'?.41:.32)))/2);
 const text=(value,box,portrait,params)=>({kind:'text',text:value,box,portrait:{box:portrait},color:'ink',...params});
 const weight=['music','founder'].includes(a.id)?700:400;
 const art={kind:'artwork',art:a.id,secondary:a.secondary,bleed:true,box:[.505,.035,.49,.93],portrait:{box:[.04,.515,.92,.48]},targets:{}};
 for(const name of ['instagram-feed','facebook-feed','linkedin','instagram-square','pinterest']){
  art.targets[name]={box:[.06,.56,.88,.44]};
 }
 const layers=[art,
  ...(label?[text(label,[.008,.105,.453,.07],[.01,.006,.975,.062],{face:'body',size:26,weight:500,tracking:12})]:[]),
  {kind:'rule',color:'ink',box:[.008,.21,.065,.01],portrait:{box:[.01,.102,.105,.01]},stroke:3,motion:'wipe'},
  text(title,[.004,.26,.485,.407],[.008,.139,.977,.308],{face:'title',motion:a.id==='health'?'none':'rise',enter:.5,size:a.id==='music'?200:172,weight,tracking:a.id==='music'?0:-2}),
  ...(line?[text(line,[.008,.715,.42,.17],[.01,.465,.966,.156],{face:'body',size:a.id==='health'?47:42,motion:'fade',enter:.4,start:.27})]:[])
 ];
 // Vary the relationship between type and image for an album, a workshop or a diary.
 const type=layers.filter(l=>l.kind==='text'),rule=layers.find(l=>l.kind==='rule');
 const head=type.find(l=>l.face==='title');
 const centered=['daily','marketing','health'].includes(a.id);
 if(centered){
  for(const l of type){
   l.portrait.align='center';
   l.align='center';
   l.box[0]=.24-l.box[2]/2;
   if(l.box[0]<0)l.box[0]=0;
  }
  rule.box[0]=.207;rule.portrait.box[0]=.447;
 }
 if(['music','company','expert'].includes(a.id)){
  art.box[0]=.01;
  for(const l of [...type,rule])l.box[0]+=.51;
 }
 if(['daily','marketing','music','founder'].includes(a.id))layers.splice(layers.indexOf(rule),1);
 if(a.id==='music'){
  head.box=[.536,.196,.46,.485];head.size=238;head.motion='slide';
  head.portrait.box=[.01,.098,.97,.355];
  art.box=[0,0,.5,1];
 }
 if(a.id==='daily'){head.motion='fade';head.enter=.65}
 if(a.id==='company')head.motion='wipe';
 if(a.id==='expert'){head.tracking=1;head.motion='fade'}
 if(a.id==='marketing'){head.portrait.box=[.015,.103,.97,.34];head.motion='fade'}
 if(a.id==='founder')head.caret=true;
 for(const l of type){
  l.targets={'instagram-square':{box:[.014,l.box[1],.97,l.box[3]],align:'center'}};
  const box=l.targets['instagram-square'].box;
  if(l.face==='title'){box[1]=.104;box[3]=.276}
  else if(l===type[0]&&label){box[1]=0;box[3]=.061}
  else {box[1]=.404;box[3]=.137}
 }
 rule.targets={'instagram-square':{box:[.45,.081,.1,.008]}};
 art.targets['instagram-square'].box=[.05,.531,.9,.46];
 return {profile:a.id,brand:words.brand?.trim()||a.name,direction:'editorial',style,target,share:[title.replace(/\n/g,' '),line].join(' ').trim(),scenes:[{id:'opening-'+a.id,card:'open',duration,title,label,line,layers}]};
}
export function animateOpening(plan,a,choice){
 if(choice==='poster')return plan;
 const scene=plan.scenes[0],{label,title,line}=scene;
 const mode=choice==='auto'?({art:'fold',music:'iris',marketing:'iris',company:'blinds',daily:'fold',founder:'blinds',expert:'iris',health:'calm'})[a.id]:choice;
 const calm=mode==='calm',blinds=mode==='blinds',fold=mode==='fold';
 const duration=scene.duration+=calm?1:2;
 const tones=['music','founder','expert'].includes(a.id);
 const pigment=plan.style.ink,ground=plan.style.paper;
 const accent=plan.style.accent;
 const style=(kind,keys,params={})=>({kind,bleed:true,keys,...params});
 const foreground=(text,box,params)=>({kind:'text',text,color:ground,align:'center',box,...params});
 const start=calm?.6:1.43,end=duration-.42;
 const art=style('artwork',calm?[{at:0,scale:.72},{at:1.1,scale:.85}]:[
  {at:0,scale:.71,rotate:blinds?0:-11},{at:.49,scale:1.12,rotate:2,ease:'out'},
  {at:.94,scale:1.25,rotate:blinds?0:7},
  {at:1.71,scale:fold?2.5:.19,rotate:blinds?0:38,ease:'quint'}],
  {art:a.id,secondary:a.secondary,end:calm?1.4:1.82});
 const transition=calm?style('fill',[{at:0,alpha:0},{at:.5,alpha:1},{at:duration-.8,alpha:1},{at:duration-.4,alpha:0}],{color:pigment,start:.4}):
  style('fill',blinds?[
   {at:0,reveal:0,tilt:-8,scale:1.4},{at:.9,reveal:1,tilt:0,scale:1.05,ease:'quint'},
   {at:duration-1.4,reveal:1},{at:duration-.78,reveal:0,tilt:9,scale:1.4}
  ]:[
   {at:0,mw:.004,mh:.004,power:fold?1:2},{at:.37,mw:fold?1.87:.45,mh:fold?.11:.45,power:fold?15:2,tilt:fold?-42:0},
   {at:.89,mw:2.6,mh:2.6,power:2,tilt:0,ease:'quint'},
   {at:duration-1.4,mw:2.6,mh:2.6},{at:duration-.78,mw:.002,mh:.002}
  ],{start:.78,mask:blinds?'strips':'square',bands:11,color:pigment});
 const layers=[art,
  {...art,start:duration-.61,end:duration,keys:[{at:0,scale:.18,alpha:0},{at:.61,scale:calm?.72:.71,alpha:1,rotate:calm||blinds?0:-11}]},
  transition];
 if(!calm){
  layers.push(style('artwork',[
   {at:0,scale:2.6,alpha:0},{at:.75,scale:1.95,alpha:.128},{at:duration-2.16,scale:1.57,rotate:blinds?-5:18,alpha:.15},{at:duration-1.65,alpha:0}],
   {start:1.65,art:a.id,secondary:a.secondary,blend:tones?'multiply':'screen'}));
  if(fold)layers.push(style('ribbon',[
   {at:0,phase:0,scale:.6,alpha:0,fold:.7},{at:.48,phase:.68,scale:1.69,alpha:.38},{at:duration-1.99,phase:3.7,scale:2.07,fold:.98,alpha:.2},{at:duration-1.32,alpha:0}],
   {start:1.32,color:accent,edge:ground,stroke:1.6,bands:16}));
  else if(!blinds)for(let i=0;i<6;i++)layers.push(style('shape',[
   {at:0,mw:.1,mh:.1,alpha:0},{at:.77,mw:1.37+i*.086,mh:1.37+i*.086,alpha:.39},
   {at:duration-1.97,mw:1.89+i*.11,mh:1.09+i*.09,alpha:.32,rotate:-22},{at:duration-1.1,alpha:0}],
   {start:1.1,mask:'square',color:ground,outline:1}));
 }
 if(label)layers.push(foreground(label,[.04,.085,.92,.083],{face:'body',weight:500,tracking:12,size:29,start,end,motion:'fade',exit:.25}));
 layers.push(foreground(title,[.035,.202,.93,.502],{face:'title',size:a.id==='music'?229:195,weight:['music','founder'].includes(a.id)?700:400,
  start,motion:calm?'fade':'none',...(calm?{}:{stagger:.73,keys:[{at:0,scale:.8,tracking:2},{at:.85,scale:.98,tracking:-2,ease:'out'},{at:end-start,scale:1,tracking:-1}]}),
  end,exit:.32}));
 if(line)layers.push(foreground(line,[.115,.759,.77,.147],{face:'body',size:a.id==='health'?49:42,start:start+.42,end,exit:.27,motion:'fade',portrait:{box:[.025,.75,.95,.18]}}));
 scene.layers=layers;
 return plan;
}
function live({people,faces,targets,initial,variation,target,treatment,locale,families,support,seed},stage,checkCopy,opening,animateOpening){
 const $=id=>document.getElementById(id);
 const fields=['brand','label','title','line','titleFont','captionFont','paper','ink','accent','secondary'];
 const drafts={},keys=['paper','ink','accent','titleFont','captionFont'];
 let a,p,plan,layers,revision=0,ready=false,elapsed=1.3,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,stamp=0;
 const opt=(parent,label,value)=>parent.add(new Option(label,value));
 for(const name of faces)for(const f of ['titleFont','captionFont'])opt($(f),name,name);
 for(const x of targets)opt($('target'),x.name+'  ·  '+x.width+' × '+x.height,x.id);
 $('target').value=target;$('treatment').value=treatment;
 function choose(person){
  if(a)drafts[a.id]=Object.fromEntries([...fields,'pair'].map(id=>[id,$(id).value]));
  a=person;
  for(const item of $('people').children)item.setAttribute('aria-pressed',String(item.id===a.id));
  $('pair').replaceChildren();
  a.pairs.forEach((pair,i)=>opt($('pair'),pair.join('  +  '),i+1));opt($('pair'),'À minha escolha','custom');
  const [titleFont,captionFont]=a.pairs[variation-1];
  const values=drafts[a.id]||{...a,...a.sample,brand:a.name,titleFont,captionFont,pair:variation};
  if(seed&&person.id===initial&&!drafts[a.id])values.title=seed;
  for(const id of [...fields,'pair'])$(id).value=values[id];
  for(const k of ['direction','sound','verify'])$(k).textContent=a[k];
  elapsed=paused?2.55:0;refresh();
 }
 for(const person of people){
  const button=document.createElement('button');button.id=person.id;button.textContent=person.name;
  button.style.setProperty('--tone',person.accent);button.onclick=()=>choose(person);$('people').append(button);
 }
 const luminance=hex=>{
  const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 };
 const draw=async(time,guide=$('guides').checked)=>{
  const data=layers.map(l=>time>=l.start&&time<l.end?{}:null);
  return window.direct({layers,data,t:time,abs:time,guide});
 };
 async function refresh(){
  const next=++revision;ready=false;
  $('save').disabled=$('png').disabled=true;
  const style=Object.fromEntries(keys.map(id=>[id,$(id).value]));
  const words=Object.fromEntries(['title','line','label','brand'].map(id=>[id,$(id).value]));
  p=targets.find(x=>x.id===$('target').value);
  for(const id of ['title','line','label','brand'])$(id).dir='auto';
  const chosen={...a,secondary:$('secondary').value};
  plan=animateOpening(opening(chosen,style,words,p.id),chosen,$('treatment').value);
  if(locale!=='und')plan.lang=locale;
  $('seek').max=String(Math.round(plan.scenes[0].duration*30)-1);
  elapsed=Math.min(elapsed,Number($('seek').max)/30);$('seek').value=String(Math.round(elapsed*30));
  const scene=plan.scenes[0];
  layers=scene.layers.map(l=>({box:[0,0,1,1],start:0,end:scene.duration,motion:'none',...l,...(p.height>=p.width?l.portrait:l.wide),...l.targets?.[p.id]}));
  const copy=checkCopy(plan),notes=copy.findings.map(n=>(n.excerpt?'«'+n.excerpt+'» · ':'')+n.advice);
  const [lo,hi]=[luminance(style.paper),luminance(style.ink)].sort((x,y)=>x-y);
  const low=(hi+.05)/(lo+.05)<4.5;
  if(low)notes.push('Aumenta o contraste entre o texto e o fundo.');
  const invalid=!scene.title||scene.title.split('\n').length>2;
  if(invalid)notes.push('Escreve um título com uma ou duas linhas.');
  $('size').textContent=scene.duration.toLocaleString('pt-PT')+' s   /   30 fps';
  try{
   await Promise.all([style.titleFont,style.captionFont,...families].map(async f=>{
    const result=await document.fonts.load('400 36px "'+f+'"');
    if(!result.length)throw Error(f);
   }));
   if(next!==revision)return;
   await stage({style,profile:p,volume:[],live:true,locale,stacks:{[locale]:support}});
   const {issues}=await draw(2.55);
   await draw(elapsed);
   if(next!==revision)return;
   if(issues.length)notes.push('A letra ficou pequena. Encurta o texto ou muda a combinação.');
   ready=true;
   $('save').disabled=$('png').disabled=invalid||!copy.pass||low||!!issues.length;
   $('report').textContent=notes.join(' ')||'Lê em voz alta. Confirma que o texto soa à pessoa e que os factos estão certos.';
   $('report').classList.toggle('flag',!!notes.length);
  }catch(e){$('report').textContent='Não foi possível carregar o desenho ou a letra. '+e.message}
 }
 function loop(now){
  if(ready&&!paused&&now-stamp>=32){
   elapsed=(elapsed+Math.min(.1,(now-stamp)/1000))%plan.scenes[0].duration;
   stamp=now;$('seek').value=String(Math.floor(elapsed*30));draw(elapsed);
  }
  requestAnimationFrame(loop);
 }
 for(const id of [...fields,'target','guides'])$(id).oninput=()=>{
  if(id==='titleFont'||id==='captionFont')$('pair').value='custom';refresh();
 };
 $('pair').onchange=()=>{
  if($('pair').value==='custom')return;
  [$('titleFont').value,$('captionFont').value]=a.pairs[$('pair').value-1];refresh();
 };
 $('treatment').onchange=()=>{elapsed=paused?2.55:0;refresh()};
 $('seek').oninput=()=>{if(!ready)return;paused=true;pause();elapsed=Number($('seek').value)/30;draw(elapsed)};
 function pause(){ $('pause').textContent=paused?'Reproduzir':'Pausa'; }
 $('pause').onclick=()=>{paused=!paused;pause()};
 function save(blob,name){
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 $('save').onclick=()=>save(new Blob([JSON.stringify(plan,null,2)+'\n'],{type:'application/json'}),a.id+'-'+p.id+'.json');
 $('png').onclick=async()=>{
  const stopped=paused;paused=true;
  await draw(elapsed,false);
  $('canvas').toBlob(blob=>save(blob,a.id+'-'+p.id+'.png'));
  await draw(elapsed);paused=stopped;
 };
 pause();choose(people.find(x=>x.id===initial));requestAnimationFrame(loop);
}

const html=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function studio(root,opt={}){
 check(root,'Usa nooncut studio PASTA [--profile art].');
 const initial=audience(opt.profile||'art').id,variation=Number(opt.variation??1),target=opt.target||'youtube',targets=profiles();
 look(initial,variation);
 check(targets.some(p=>p.id===target),'Consulta nooncut formats para escolher o destino.');
 const treatment=opt.treatment||'auto';
 check(['auto','iris','fold','blinds','calm','poster'].includes(treatment),'Escolhe auto, iris, fold, blinds, calm ou poster.');
 const file=path.resolve(root,'index.html');
 if(fs.existsSync(file))check(fs.readFileSync(file,'utf8').match(/^<!doctype html><!-- (Nooncut|Lume) Atelier -->/),'Esta pasta já tem outra página index.html. Indica uma pasta nova.');
 const info=studioType(opt.lang,opt.title),families=info.families;
 const data=JSON.stringify({people:audiences,faces:[...library.map(f=>f.family),...families],targets,initial,variation,target,treatment,locale:info.locale,families,support:stack(info),seed:opt.title}).replaceAll('<','\\u003c');
 const notices=[...catalog(),...supportCatalog().filter(f=>families.includes(f.family))].map(f=>'<details><summary>'+html(f.family)+' · OFL 1.1</summary><pre>'+html(fs.readFileSync(f.notice,'utf8'))+'</pre></details>').join('');
 write(file,`<!doctype html><!-- Nooncut Atelier --><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nooncut · Atelier</title>
<style>
`+typeCSS({},[...library,...fallbacks(info)])+`
*{box-sizing:border-box}body{margin:0;background:#17181a;color:#f4f1e8;font:16px/1.38 "Hanken Grotesk",sans-serif}
header,main,footer,nav{max-width:1630px;margin:auto;padding-inline:3.7vw}
header,.bar,.tools,.colors,.duo{display:flex;align-items:center;gap:12px}header{justify-content:space-between;padding-block:21px 18px}
b{font-weight:650}h1{font:400 37px/1 "Bacasime Antique";margin:0}h1 i{color:#aaa69c;font-style:normal;font-size:25px}
header small,.bar small,footer{color:#bab9b4;font-size:14px}nav{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px}
button,select,input,textarea{font:inherit;color:inherit;border:1px solid #464749;background:#212225;border-radius:6px;padding:8px 11px;min-width:0}
button,select,summary,input[type=color]{cursor:pointer}button:hover{border-color:#b2b0ab}button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid #ffc595}
button:disabled{opacity:.4;cursor:default}nav button{font-size:15px;display:flex;align-items:center;gap:9px}
nav button:before{content:"";width:10px;height:10px;background:var(--tone);border-radius:50%}
[aria-pressed=true],#save{color:#191a1b;background:#f3efe5;border-color:#f3efe5;font-weight:650}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(315px,27vw,392px);gap:2.7vw}
.view{align-self:start}.screen{display:grid;place-items:center;background:#101113;min-height:min(41vw,66vh);border-radius:5px;overflow:hidden}
canvas{display:block;max-width:100%;max-height:68vh;width:auto;height:auto;object-fit:contain}
.bar{justify-content:space-between;flex-wrap:wrap;font-size:14px;margin:12px 0 18px}.bar select{max-width:100%}
.tools{flex-wrap:wrap}.tools label{display:flex;align-items:center;gap:4px}input[type=checkbox]{accent-color:#e8c69f}
aside{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:11px}
aside label{display:grid;gap:4px;font-size:13px;color:#ceccc5;min-width:0}
aside select,aside input,aside textarea{width:100%;font-size:15px;color:#faf9f6;padding:7px 10px}
textarea{resize:vertical;line-height:1.26}.duo>*{flex:1}.colors{justify-content:space-between}.colors label{flex:1}
input[type=color]{height:34px;padding:2px 3px}input[type=color]::-webkit-color-swatch{border:0;border-radius:3px}
.notes{display:grid;grid-template-columns:repeat(3,1fr);gap:2vw;border-top:1px solid #424344;padding-top:18px}
article{font-size:15px;color:#c6c5c0;line-height:1.45}article b{display:block;color:#fff;margin-bottom:6px}
#report{font-size:14px;color:#cbc8bf;margin:0;min-height:40px}#report.flag{color:#ffba96}footer{padding-block:32px 48px}footer details{padding:10px 0;border-top:1px solid #464749}pre{white-space:pre-wrap;word-break:break-word;font:14px/1.5 "Azeret Mono"}summary{color:#e2dfd7}
@media(max-width:930px){main{grid-template-columns:1fr;gap:20px}.notes{grid-template-columns:1fr;gap:12px}aside{grid-row:2}.bar{margin-bottom:10px}.screen{min-height:0}header small{max-width:39%;text-align:right}h1{font-size:32px}nav{gap:6px}nav button{font-size:13px;padding:6px 9px}aside input,aside textarea,aside select{font-size:16px}.duo{gap:7px}}
</style><header><h1>Nooncut <i> / Atelier</i></h1><small>Estudos de abertura · 01–08</small></header>
<nav id="people" aria-label="Escolher um perfil"></nav>
<main><section class="view"><div class="screen"><canvas id="canvas" aria-label="Prévia da abertura"></canvas></div>
<input type="range" id="seek" min="0" step="1" aria-label="Fotograma" style="width:100%;margin:9px 0 0;padding:0;accent-color:#dbba90"><div class="bar"><select id="target" aria-label="Destino"></select><div class="tools"><small id="size"></small><label><input type="checkbox" id="guides">Margens</label><button id="pause">Pausa</button></div></div>
<div class="notes"><article><b>Montagem</b><span id="direction"></span></article><article><b>Som</b><span id="sound"></span></article><article><b>Antes de publicar</b><span id="verify"></span></article></div>
</section><aside>
<div class="duo"><label style="flex:.65">Projeto<input id="brand" maxlength="55"></label><label>Antetítulo<input id="label" maxlength="55"></label></div>
<label>Título<textarea rows="2" maxlength="80" id="title"></textarea></label>
<label>Frase de apoio<textarea rows="2" maxlength="180" id="line"></textarea></label>
<label>Movimento<select id="treatment"><option value="auto">Escolha do perfil</option><option value="iris">Íris</option><option value="fold">Dobra</option><option value="blinds">Persiana</option><option value="calm">Suave</option><option value="poster">Cartaz original</option></select></label>
<label>Combinação tipográfica<select id="pair"></select></label>
<div class="duo"><label>Títulos<select id="titleFont"></select></label><label>Texto<select id="captionFont"></select></label></div>
<div class="colors"><label>Fundo<input type="color" id="paper"></label><label>Texto<input type="color" id="ink"></label><label>Detalhe<input type="color" id="accent"></label><label>Contraste<input type="color" id="secondary"></label></div>
<p role="status" id="report"></p>
<div class="duo"><button id="png">Guardar PNG</button><button id="save">Guardar plano</button></div>
</aside></main>
<footer>Estudos ilustrativos, sem som. As alterações ficam neste separador até o fechares. Guarda o plano em JSON para continuar a montagem no Nooncut.<p>Usa o comando <code>nooncut showcase Filme plano.json --dry-run</code> com o nome do ficheiro que guardaste. A prévia respeita o destino escolhido.</p>
<details><summary>Créditos e licenças das famílias tipográficas</summary>`+notices+`</details></footer>
<script>window.lumeText=(`+languageKit.toString()+`)();window.lumeMotion=(`+kinetics.toString()+`)();(`+registerPrint.toString()+`)();(`+live.toString()+`)(`+data+','+stage.toString()+','+checkCopy.toString()+','+opening.toString()+','+animateOpening.toString()+`)</script></html>`);
 return {file,profile:initial,target,fonts:library.length,typography:info};
}
