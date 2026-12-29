import {lang} from './language.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {check,hash,digest,ff,run,video,input,mkdir,write,read} from './core.mjs';
import {rectangle,source} from './capture.mjs';
import {grades} from './finish.mjs';

export const tones=['cinema','editorial','impact'];
import {audiences} from './audiences.mjs';
import {kinetics} from './kinetic.mjs';
const motion=kinetics();
const kinds=['glow','shape','ribbon','artwork','film','capture','text','mark','rule','guides','wave','shade','fill'];
const validColor=v=>['ink','paper','accent'].includes(v)||/^#[0-9a-f]{6}$/i.test(v);
const full=[0,0,1,1];
function auto(plan,s,i,p){
 const portrait=p.height>=p.width,impact=plan.direction==='impact',light=plan.direction==='editorial'&&i%2===1;
 const ink=light?'paper':'ink',bg=light?'ink':'paper';
 const t=(text,box,size,extra={})=>({kind:'text',box,text,size,color:ink,align:'center',...extra});
 const layers=[{kind:'fill',box:full,color:bg,bleed:true}];
 const opening=plan.scenes.find(x=>!x.card);
 if(s.card==='close'){
  if(plan.logo)layers.push({kind:'mark',box:[.34,.1,.32,.22],motion:'rise'});
  layers.push(t(s.title,[0,.37,1,.22],180,{motion:'rise'}));
  if(s.subtitle||plan.cta)layers.push(t(s.subtitle||plan.cta,[.04,.65,.92,.14],51,{face:'body',motion:'fade',start:.18}));
  if(plan.destination)layers.push(t(plan.destination,[0,.85,1,.08],31,{face:'mono',color:'accent'}));
 }else{
  const visual=s.card?opening:s;
  const label=s.card?plan.brand:s.label;
  if(label)layers.push(t(label,[0,0,1,.065],31,{face:'mono',color:light?ink:'accent'}));
  layers.push(t(s.title,[0,.085,1,.2],impact?146:106,{weight:impact?700:400,face:impact?'body':'title',motion:i?'rise':'none'}));
  if(visual){
   const view=visual.views?.[p.id]??visual.views?.[portrait?'portrait':'wide']??visual.view??(Array.isArray(visual.focus)?visual.focus:undefined);
   layers.push({kind:'capture',from:visual.id,box:[0,.31,1,plan.style?.captions===false?.67:.535],crop:view,motion:'push',panel:true,pointer:visual.pointer!==false});
  }
  if(s.line&&plan.style?.captions!==false)layers.push(t(s.line,[.03,.865,.94,.13],38,{face:'body',start:s.speech?.[0]||0,end:s.speech?.[1]||s.duration}));
 }
 return layers;
}
export function resolveLayers(plan,scene,index,profile){
 if(!scene.layers&&!plan.direction)return [];
 const portrait=profile.height>=profile.width;
 const layers=scene.layers??auto(plan,scene,index,profile);
 check(Array.isArray(layers)&&layers.length>0&&layers.length<=48,'Usa 1 a 48 camadas por cena.');
 return layers.map((raw,id)=>{
  const {portrait:vertical,wide,targets,...layer}=raw;
  Object.assign(layer,portrait?vertical:wide,targets?.[profile.id]);
  check(!Object.hasOwn(layer,'globalAt'),'globalAt é calculado pelo motor.');
  const l={box:full,start:0,end:scene.duration,motion:'none',fit:'contain',...layer};
  if(l.kind==='text'&&(l.lang||scene.lang))l.lang=lang.locale(l.lang||scene.lang);
  const fail='Camada inválida em '+scene.id+' / '+(id+1);
  check(motion.validate(l)&&kinds.includes(l.kind)&&rectangle(l.box)&&[l.start,l.end].every(Number.isFinite)&&l.start>=0&&l.start<l.end&&l.end<=scene.duration,fail);
  check(['none','rise','push','pull','fade','wipe','slide'].includes(l.motion)&&['cover','contain'].includes(l.fit),fail);
  for(const key of ['color','back','matte','edge'])if(l[key]!=null)check(validColor(l[key]),fail);
  for(const [key,min,max] of [['size',8,480],['weight',100,900],['radius',0,180],['alpha',0,1],['offset',0,86400],['speed',.05,6],['at',0,86400],['enter',0,10],['exit',0,10],['tracking',-12,50],['stroke',.25,12],['delay',0,120],['pulse',0,1]]){
   if(l[key]!==undefined)check(Number.isFinite(l[key])&&l[key]>=min&&l[key]<=max,fail);
  }
  if(l.kind==='text')check(typeof l.text==='string'&&l.text.trim()&&l.text.length<=5760&&lang.length(l.text)<=240&&['body','title','mono',undefined].includes(l.face)&&['left','right','center',undefined].includes(l.align),fail);
  if(l.kind==='artwork')check(audiences.some(a=>a.id===l.art)&&/^#[0-9a-f]{6}$/i.test(l.secondary),fail);
  if(l.kind==='film')check(typeof l.file==='string'&&/\.(png|jpe?g|webp|mp4|mov|mkv|webm)$/i.test(l.file)&&Object.hasOwn(grades,l.grade||'original'),fail);
  if(l.kind==='mark')check(plan.logo,'A marca precisa de um ficheiro logo.');
  if(l.kind==='capture'){
   l.from=l.from??scene.id;
   check(plan.scenes.some(x=>x.id===l.from&&!x.card),'Cena sem captura em '+scene.id);
  }
  if(l.crop!=null)check(rectangle(l.crop)||Array.isArray(l.crop)&&l.crop.length&&l.crop.every((v,k)=>Array.isArray(v)&&v.length===5&&Number.isFinite(v[0])&&v[0]>=0&&v[0]<=scene.duration&&(!k||l.crop[k-1][0]<v[0])&&rectangle(v.slice(1))),fail);
  if(l.kind==='guides')check(Array.isArray(l.margins)&&l.margins.length===4&&l.margins.every(n=>Number.isFinite(n)&&n>=0&&n<50),fail);
  return l;
 }).filter(l=>!l.hide);
}
export function directionPlan(plan,profile){
 check(!plan.direction||tones.includes(plan.direction),'Escolhe cinema, editorial ou impact.');
 const tracks=plan.scenes.map((s,i)=>resolveLayers(plan,s,i,profile)),issues=[];
 if(plan.overlays!==undefined){
  const total=plan.scenes.reduce((n,s)=>n+Math.round(s.duration*30),0)/30;
  const global=resolveLayers(plan,{id:'overlays',duration:total,layers:plan.overlays},0,profile);
  let frame=0;
  for(const [i,scene] of plan.scenes.entries()){
   const now=frame/30;frame+=Math.round(scene.duration*30);
   const overlap=global.filter(l=>l.start<frame/30&&l.end>now);
   if(!overlap.length)continue;
   check(tracks[i].length,'As sobreposições contínuas precisam de direction ou layers em '+scene.id);
   // Keep the real start (including negative values) so the incoming shot never restarts the motion.
   tracks[i].push(...overlap.map(l=>({...l,start:l.start-now,end:l.end-now,globalAt:now})));
  }
 }
 for(const [i,layers] of tracks.entries()){
  const scene=plan.scenes[i];
  for(const l of layers){
   if(l.kind==='text'){
    const settled=l.read?l.read[1]-l.read[0]:l.end-l.start-(l.exit||0)-Math.max(l.stagger||0,['wipe','fade','slide','rise'].includes(l.motion)?l.enter??.45:0);
    const need=Math.max(.8,Math.max(l.text.trim().split(/\s+/).length*.3,lang.natural(l.text)?lang.units(l.text)/22:0));
    if(settled<need-.001)issues.push({id:scene.id,text:l.text,kind:'short-hold',seconds:+settled.toFixed(2),suggested:+need.toFixed(2)});
    if(l.bleed)issues.push({id:scene.id,kind:'text-outside-safe-layout'});
   }
  }
  if(layers.length&&!scene.card&&!layers.some(l=>l.kind==='capture'||l.kind==='film'))issues.push({id:scene.id,kind:'missing-visual-proof'});
 }
 return {tracks,issues};
}
// Generate private picture-only proxy sequences at delivery cadence. The
// manifest is committed last, so an interrupted run cannot become a cache hit.
function preparePlate(layer,dir,cache,signatures){
 const {file,grade='original',speed=1,offset=0}=layer;
 const src=source(dir,file),still=/\.(png|jpe?g|webp)$/i.test(src);
 const count=still?1:Math.ceil((layer.end-layer.start)*30-1e-8);
 const key=hash([signatures[file],grade,speed,offset,count,'plates-v1']).slice(0,24);
 const root=path.join(cache,'plates',key),manifest=path.join(root,'index.json');
 if(fs.existsSync(manifest)){
  const m=read(manifest);
  if(m.count===count&&fs.existsSync(path.join(root,'00000.jpg'))&&fs.existsSync(path.join(root,String(count-1).padStart(5,'0')+'.jpg')))return {root,count};
 }
 mkdir(root);
 const vf=['setpts=(PTS-STARTPTS)/'+speed,grades[grade],'fps=30','scale=w=min(2160\\,iw):h=min(2160\\,ih):force_original_aspect_ratio=decrease:flags=lanczos','setsar=1'].filter(Boolean);
 video([...(offset?['-ss',offset]:[]),...input(src),'-map','0:v:0','-an','-vf',vf.join(','),'-frames:v',count,'-q:v',1,'-start_number',0,'%05d.jpg'],root);
 check(fs.existsSync(path.join(root,String(count-1).padStart(5,'0')+'.jpg')),'O plano é mais longo que '+file+'. Altera offset, speed ou end.');
 write(manifest,{count});return {root,count};
}
export function envelope(plan,dir,duration){
 if(!plan.voice&&!plan.music)return [];
 const file=source(dir,plan.voice||plan.music);
 const pcm=run(ff,['-nostdin','-v','error',...input(file),'-t',duration,'-vn','-ac',1,'-ar',6000,'-f','s16le','pipe:1'],dir,true);
 const values=[];
 for(let a=0;a<pcm.length;a+=200){
  let sum=0;
  for(let j=a;j<Math.min(a+200,pcm.length);j+=2)sum+=pcm.readInt16LE(j)**2;
  values.push(Math.sqrt(sum/100)/32768);
 }
 const peak=[...values].sort((a,b)=>b-a)[Math.floor(values.length*.02)]||1;
 return values.map(x=>Math.min(1,Math.sqrt(x/peak)));
}
export function layerData(layers,dir,cache,signatures,shots,rush){
 const plates=layers.map(l=>l.kind==='film'?preparePlate(l,dir,cache,signatures):null);
 const last=[];
 return t=>layers.map((l,k)=>{
  let file,events=[],at=t-l.start,focus;
  if(t<l.start-1e-8||t>=l.end-1e-8)return null;
  if(l.kind==='capture'){
   const shot=shots[l.from];
   at=l.at??(Math.max(0,t-l.start-(l.delay||0))*(l.speed??1)+(l.offset??0));
   const f=shot.frames.findLast(x=>x.at<=at+.000001)||shot.frames[0];
   file=path.join(rush,f.file);events=shot.events;focus=shot.focus;
  }
  if(plates[k]){
   const n=Math.min(plates[k].count-1,Math.round(at*30));
   file=path.join(plates[k].root,String(n).padStart(5,'0')+'.jpg');
  }
  const jpeg=file&&file!==last[k]?fs.readFileSync(file,'base64'):null;
  last[k]=file;
  return {jpeg,events,at,focus};
 });
}
