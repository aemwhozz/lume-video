import {scoped,childEnv,inputPolicy} from './privacy.mjs';
import {lang,speechCode} from './language.mjs';
import fs from 'node:fs';
import {validMix,numeric,bounded,grades} from './finish.mjs';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {detectEncoder,videoCodecArgs} from './hwaccel.mjs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
export const app=path.dirname(fileURLToPath(import.meta.url));
export const windows=process.platform==='win32';
export const home=windows?path.join(os.homedir(),'AppData','Local','LumeVideo'):path.join(os.homedir(),'.local','share','lume-video');
export const rt=process.env.LUME_RUNTIME || path.join(home,'runtime');
export const ff=windows?path.join(rt,'bin','ffmpeg.exe'):'ffmpeg', probe=windows?path.join(rt,'bin','ffprobe.exe'):'ffprobe';
export const py=path.join(rt,'venv',windows?'Scripts/python.exe':'bin/python');
export const hf=path.join(rt,'node_modules','hyperframes','bin','hyperframes.mjs');
export const gsap=path.join(rt,'node_modules','gsap','dist','gsap.min.js');
export const chrome=process.env.LUME_CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',path.join(os.homedir(),'AppData/Local/Google/Chrome/Application/chrome.exe'),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>fs.existsSync(p));
export const playwright=()=>({
 launch:options=>createRequire(path.join(rt,'package.json'))('playwright').chromium.launch({...options,env:childEnv(),chromiumSandbox:true})
});
export const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
export function check(condition,message){if(!condition)throw Error(message)}
export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function digest(file){
 const h=createHash('sha256'),fd=fs.openSync(file,'r'),buffer=Buffer.allocUnsafe(1024*1024);
 try {let n; while((n=fs.readSync(fd,buffer,0,buffer.length,null)))h.update(buffer.subarray(0,n));return h.digest('hex')}
 finally{fs.closeSync(fd)}
}
const digestCache=new Map();
export function fastDigest(file){
 const resolved=path.resolve(file);
 const st=fs.statSync(resolved);
 const key=`${resolved}|${st.size}|${st.mtimeMs}`;
 const hit=digestCache.get(key);
 if(hit)return hit;
 const value=digest(resolved);
 if(digestCache.size>2000)digestCache.clear();
 digestCache.set(key,value);
 return value;
}
export function samePath(a,b){
 return windows?a.toLowerCase()===b.toLowerCase():a===b;
}
export function renameSafe(from,to){
 const retries=windows?6:1;
 for(let i=0;i<retries;i++){
  try{fs.renameSync(from,to);return}
  catch(err){
   if(i===retries-1||!['EPERM','EBUSY','EACCES'].includes(err?.code))throw err;
   const end=Date.now()+25*(i+1);
   while(Date.now()<end){}
  }
 }
}
export const defaultThreads=Math.max(2,Math.min(os.cpus().length||4,8));
export const workerCount=Math.max(1,Math.min(4,Math.floor((os.cpus().length||4)/2)));
export async function mapPool(items,concurrency,fn){
 const limit=Math.max(1,Math.min(concurrency||1,items.length||1));
 const results=new Array(items.length);
 let next=0;
 await Promise.all(Array.from({length:limit},async()=>{
  while(next<items.length){
   const idx=next++;
   results[idx]=await fn(items[idx],idx);
  }
 }));
 return results;
}
export const mkdir=d=>fs.mkdirSync(d,{recursive:true,mode:0o700});
export function write(f,x){
 mkdir(path.dirname(f));const tmp=f+'.'+randomUUID()+'.tmp';
 fs.writeFileSync(tmp,typeof x==='string'?x:JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600});
 renameSafe(tmp,f);
}
function childRunEnv(){
 return {...childEnv(),PATH:path.join(rt,'bin')+path.delimiter+process.env.PATH,
    HF_HUB_OFFLINE:'1',DO_NOT_TRACK:'1',HYPERFRAMES_NO_TELEMETRY:'1',HYPERFRAMES_NO_UPDATE_CHECK:'1',
    HYPERFRAMES_BROWSER_PATH:chrome,...(windows?{HYPERFRAMES_FFMPEG_PATH:ff}:{}),NO_COLOR:'1'};
}
export function run(bin,args,cwd,raw=false){
 const res=spawnSync(bin,args.map(String),{cwd,env:childRunEnv(),windowsHide:true,maxBuffer:512*1024*1024,encoding:raw?null:'utf8'});
 if(res.error)throw res.error;
 check(res.status===0,path.basename(bin)+' '+String(res.stderr||'').slice(-1900)+' '+(raw?'':String(res.stdout).slice(-1200)));
 return res.stdout;
}
export function runAsync(bin,args,cwd,raw=false){
 return new Promise((resolve,reject)=>{
  const child=spawn(bin,args.map(String),{cwd,env:childRunEnv(),windowsHide:true,stdio:['ignore','pipe','pipe']});
  const outChunks=[];let err='';
  if(!raw)child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data',d=>outChunks.push(d));
  child.stderr.on('data',d=>{err=(err+d).slice(-4000)});
  child.on('error',reject);
  child.on('close',code=>{
   const out=raw?Buffer.concat(outChunks):outChunks.join('');
   if(code!==0)return reject(Error(path.basename(bin)+' '+err.slice(-1900)+' '+(raw?'':out.slice(-1200))));
   resolve(out);
  });
 });
}
export const video=(args,cwd,raw)=>run(ff,['-nostdin','-hide_banner','-loglevel','error','-y',...args],cwd,raw);
export const videoAsync=(args,cwd,raw)=>runAsync(ff,['-nostdin','-hide_banner','-loglevel','error','-y',...args],cwd,raw);
export const mediaAsync=async f=>JSON.parse(await runAsync(probe,['-v','error',...inputPolicy,'-show_streams','-show_format','-of','json',f]));
export function codecArgs(profile='review',opts={}){
 const encoder=detectEncoder(ff,probe,rt).encoder;
 return videoCodecArgs(profile,{encoder,threads:opts.threads||defaultThreads,...opts});
}
export const input=f=>[...inputPolicy,'-i',f];
export function media(f){return JSON.parse(run(probe,['-v','error',...inputPolicy,'-show_streams','-show_format','-of','json',f]))}
export const sec=x=>Math.round(x*1000)/1000;
export const mid=w=>(w.start+w.end)/2;
export const selected=(c,w)=>mid(w)>=c.start && mid(w)<c.end;
export const inClip=(c,words)=>words.filter(w=>selected(c,w));
export function nameOK(s){return typeof s==='string' && /^[\p{L}\p{N} _.-]{1,100}$/u.test(s) && !s.includes('..') && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s) && !/[. ]$/.test(s)}
export function styleFile(n){check(nameOK(n),'Invalid style name.');return path.join(home,'styles',n+'.json')}
export const defaults={ink:'#f2f0eb',accent:'#b7b6b2',paper:'#121212',titleFont:'Georgia',captionFont:'Segoe UI',motion:'rise',captions:true};
export const motions=['rise','slide','dissolve','static'];
export const effects=['natural','zoom-in','zoom-out','contrast','mono'];
const motionAliases={subir:'rise',deslizar:'slide',dissolver:'dissolve',fixo:'static'};
const effectAliases={aproximar:'zoom-in',afastar:'zoom-out',contraste:'contrast'};
export const normalizeMotion=v=>typeof v==='string'?(motionAliases[v]||v):v;
export const normalizeEffect=v=>typeof v==='string'?(effectAliases[v]||v):v;
import {boardCopy,requireCopy} from './copy.mjs';
import {library,world} from './type.mjs';
export const fonts=[...library.map(f=>f.family),...world.map(f=>f.family),'Georgia','Segoe UI','Consolas','Arial','Bahnschrift','Constantia','Verdana','Tahoma','Times New Roman','Baskerville Old Face'];
export function validStyle(s){
 for(const k of ['ink','accent','paper'])check(/^#[0-9a-f]{6}$/i.test(s[k]),'Invalid color.');
 const motion=normalizeMotion(s.motion);
 check(fonts.includes(s.titleFont)&&fonts.includes(s.captionFont)&&motions.includes(motion)&&typeof s.captions==='boolean','Invalid typography or motion.');
 return {...Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]])),motion};
}
export function asset(root,base,file){
 check(nameOK(file)&&/\.(png|jpg|jpeg|webp|mp4|mov|mkv|webm|m4v)$/i.test(file),'Invalid video or image file.');
 const f=scoped(root,base,file);
 if(fs.existsSync(f))check(samePath(fs.realpathSync(f),path.join(fs.realpathSync(root),base,file)),'External link rejected.');
 return f;
}
export function normalizeWords(list,duration,wave){
 let last=0;
 return list.map((w,i)=>{
  let start=sec(w.start),end=sec(Math.min(duration,w.end)),text=String(w.text??w.word??'').trim();
  check(Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&end>=start&&start>=last-.1&&text.length>0&&text.length<300,'Tempo ou palavra inválida #'+i);
  last=start;
  // Whisper often assigns the preceding silence to the first word of a take.
  if(wave && end-start>.36){
   const a=Math.floor(start*50),b=Math.floor(end*50);
   let l=a,r=b;while(l<b && wave[l]<.015)l++;while(r>l&&wave[r-1]<.015)r--;
   if(r-l>=3){if(l-a>9)start=sec(l/50-.04);if(b-r>9)end=sec(r/50+.06)}
  }
  return {id:'w'+String(i+1).padStart(5,'0'),text,start,end,...(typeof w.spaceBefore==='boolean'?{spaceBefore:w.spaceBefore}:{}),confidence:sec(w.probability??w.confidence??1)};
 });
}
const norm=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,'');
export function suggest(words,duration,wave,hook=''){
 const groups=[],issues=[];let cur=[];
 for(const w of words){
  const p=cur.at(-1);
  if(p && (w.start-p.end>.42 || (lang.sentence(p.text)&&cur.length>=2) || w.end-cur[0].start>7 ||cur.length>=19)){
   groups.push(cur);cur=[];
  }
  cur.push(w);
  if(w.confidence<.60)issues.push({at:w.start,label:'Confirmar «'+w.text+'»'});
 }
 if(cur.length)groups.push(cur);
 if(!groups.length){
  const clips=[]; for(let t=0;t<duration;t+=7)clips.push({id:'v'+clips.length,start:t,end:Math.min(duration,t+7)});
  return {clips,issues:[{at:0,label:'Sem fala reconhecida. Confirmar planos manualmente.'}]};
 }
 const keys=groups.map(g=>lang.words(g.map(w=>({...w,text:norm(w.text)}))));
 const hookNorm=hook.toLowerCase().split(/\s+/).map(norm).join(' ').trim();
 const hookIndex=hookNorm?keys.findIndex(k=>k.includes(hookNorm)):0;
 if(hookNorm&&hookIndex<0)issues.push({at:0,label:'Abertura indicada não encontrada. Verificar.'});
 const clips=[];
 for(const [i,g] of groups.entries()){
  const first=g[0],last=g.at(-1),prev=groups[i-1]?.at(-1),next=groups[i+1]?.[0];
  const before=prev?first.start-prev.end:first.start,after=next?next.start-last.end:duration-last.end;
  const later=keys.slice(i+1,i+4);
  const dup=g.length>=3 && later.includes(keys[i]);
  const restart=g.length>=2&&keys[i+1]?.startsWith(keys[i]+' ')&&!lang.sentence(last.text);
  if((dup||restart)&&i!==Math.max(0,hookIndex)){
   issues.push({at:first.start,label:dup?'Repetição retirada. Confirmar a última toma.':'Possível falso arranque retirado. Rever.'});continue;
  }
  const gapQuiet=(a,b)=>!wave || !wave.length || wave.slice(Math.ceil((a+.08)*50),Math.floor((b-.08)*50)).filter(v=>v>.018).length<(b-a)*5;
  const deliberate=k=>/(?:^| )(?:pausa|silêncio|silencio|respira|silence|pause|breathe|respire)(?: |$)/i.test(k||'');
  const trimBefore=before>.92 && !deliberate(keys[i-1]) && gapQuiet(first.start-before,first.start);
  const trimAfter=after>.92 && !deliberate(keys[i]) && gapQuiet(last.end,last.end+after);
  const start=trimBefore?Math.max(0,first.start-.28):prev?(prev.end+first.start)/2:0;
  const end=trimAfter?Math.min(duration,last.end+.26):next?(next.start+last.end)/2:duration;
  if(trimAfter)issues.push({at:last.end,label:'Pausa de '+after.toFixed(1)+' s encurtada. Confirmar intenção.'});
  if(after>.42&&!trimAfter)issues.push({at:last.end,label:'Pausa conservada. Verificar ritmo.'});
  if(end-start>=.04)clips.push({id:'b'+first.id.slice(1),start:sec(start),end:sec(end)});
 }
 return {clips,issues};
}
export function paths(root){
 root=path.resolve(root); const f=(...parts)=>scoped(root,...parts);
 return {root,f,editPath:f('edit','cuts.json'),cfg:f('project.json'),board:f('edit','storyboard.json'),trans:f('edit','transcript.json'),wave:f('edit','waveform.json')};
}
function inside(p){
 for(const sub of ['raw','edit','references','B-roll','cache','exports','history']){
  const d=p.f(sub);check(fs.existsSync(d)&&samePath(fs.realpathSync(d),path.join(fs.realpathSync(p.root),sub)),'Diretório inválido '+sub);
 }
}
export function open(root){
 const p=paths(root);inside(p);const cfg=read(p.cfg);
 check(cfg.lume===1&&/^source\.(mp4|mov|webm|mkv|m4v)$/i.test(cfg.source),'Projeto inválido');
 const raw=asset(p.root,'raw',cfg.source),transcript=read(p.trans),words=transcript.words,edit=read(p.editPath);
 const result={...p,cfg,raw,words,edit,language:cfg.lang&&cfg.lang!=='auto'?cfg.lang:transcript.language||'und'};validate(edit,result);return result;
}
export function init(root,file,opt){
 const locale=opt.lang&&opt.lang!=='auto'?lang.locale(opt.lang):'auto';
 const p=paths(root),src=path.resolve(file),ext=path.extname(src).toLowerCase();
 check(/^\.(mp4|mov|mkv|m4v|webm)$/.test(ext),'Formato inválido');
 check(!fs.existsSync(p.root)||!fs.readdirSync(p.root).length,'Escolhe uma pasta nova ou vazia. Projeto existente preservado.');
 const info=media(src),v=info.streams.find(s=>s.codec_type==='video'),sound=info.streams.some(s=>s.codec_type==='audio');
 const duration=sec(+(v?.duration||info.format.duration)),fps=Number(opt.fps||30);
 const rotated=Math.abs(Number(v.side_data_list?.find(x=>x.rotation!==undefined)?.rotation||v.tags?.rotate||0))%180===90;
 const [width,height]=(opt.size||(rotated?v.height+'x'+v.width:v.width+'x'+v.height)).split('x').map(Number);
 check(v&&duration>.1&&[24,25,30,50,60].includes(fps)&&[width,height].every(n=>Number.isInteger(n)&&n>=240&&n<=4096&&n%2===0),'Dimensões pares 240–4096 e fps 24/25/30/50/60');
 const style=opt.style?validStyle(read(styleFile(opt.style))):validStyle({...defaults,...(opt.profileStyle||{titleFont:'Andada Pro',captionFont:'Hanken Grotesk'})});
 for(const dir of ['raw','references','B-roll','edit','cache','exports','history'])mkdir(p.f(dir));
 const source='source'+ext,raw=p.f('raw',source);
 fs.copyFileSync(src,raw,fs.constants.COPYFILE_EXCL);const sha=fastDigest(raw);
 check(fs.statSync(src).size===fs.statSync(raw).size,'Cópia diferente do original');
 let reference=null;
 if(opt.reference){
  reference='reference'+path.extname(opt.reference).toLowerCase();const rf=asset(p.root,'references',reference);
  fs.copyFileSync(opt.reference,rf,fs.constants.COPYFILE_EXCL);
  video([...input(rf),'-frames:v',1,'-vf','scale=640:-2',p.f('edit','reference.jpg')]);
 }
 const model=opt.model||(fs.existsSync(path.join(rt,'turbo','model.bin'))&&fs.statSync(path.join(rt,'turbo','model.bin')).size===1617884929?'turbo':'base');
 check(['base','turbo'].includes(model),'Escolhe base ou turbo');
 const cfg={lume:1,...(opt.profile?{profile:opt.profile}:{}),...(opt.target?{target:opt.target}:{}),name:path.basename(p.root),source,sha,duration,sound,width,height,fps,reference,lang:locale,model};
 write(p.cfg,cfg);write(p.f('.gitignore'),'/raw/\n/references/\n/B-roll/\n/cache/\n/history/\n/exports/\n/edit/\n/project.json\n');
 const wave=[];
 let pcmFile=null;
 if(sound){
  const pcm=video([...input(raw),'-map','0:a:0','-af','aresample=async=1:first_pts=0','-ac',1,'-ar',16000,'-f','s16le','pipe:1'],undefined,true);
  for(let i=0;i<pcm.length;i+=640){let peak=0;for(let j=i;j<Math.min(i+640,pcm.length);j+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(j)));wave.push(sec(peak/32768))}
  if(!opt.words&&!opt.silent){pcmFile=p.f('cache','init-'+randomUUID()+'.pcm');fs.writeFileSync(pcmFile,pcm,{mode:0o600})}
 }
 write(p.wave,wave);
 let transcript;
 try{
  transcript=opt.words?read(opt.words):(!sound||opt.silent)?{words:[],language:'und'}:JSON.parse(run(py,[path.join(app,'transcribe.py'),path.join(rt,model==='turbo'?'turbo':'model'),raw,speechCode(cfg.lang),...(pcmFile?['--pcm',pcmFile]:[])]));
 }finally{if(pcmFile&&fs.existsSync(pcmFile))fs.unlinkSync(pcmFile)}
 const words=normalizeWords(transcript.words??transcript,duration,opt.words?null:wave);
 write(p.trans,{language:transcript.language||cfg.lang,method:opt.words?'import':(!sound||opt.silent)?'none':'faster-whisper',words});
 const s=suggest(words,duration,wave,opt.hook);
 write(p.f('edit','suggestions.json'),s);
 video([...input(raw),'-map','0:v:0','-map','0:a:0?','-vf',"scale=w='min(iw,1280)':h='min(ih,900)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",...codecArgs('preview',{fps}),'-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',p.f('cache','preview.mp4')]);
 const edit={revision:1,clips:s.clips,designs:{},style,notes:[],approvals:{}};
 write(p.editPath,edit);const project=open(p.root);refresh(project);return project;
}
export function board(p,e=p.edit){
 let frame=0;const {fps}=p.cfg;
 return e.clips.map(c=>{
  const words=inClip(c,p.words).map(w=>({...w,text:e.corrections?.[w.id]??w.text})),line=lang.words(words);
  const d=e.designs[c.id]||{},file=d.asset||'';
  const filePath=file?asset(p.root,'B-roll',file):null,missing=!!file&&!fs.existsSync(filePath);
  const frames=Math.max(1,Math.round((c.end-c.start)*fps));
  const b={...d,...c,anchor:words[0]?.id||null,line,at:frame/fps,frames,words,
    ...(d.focus?{focus:d.focus}:{}),...(d.placement?{placement:d.placement}:{}),
    title:d.title??'',label:d.label??'',asset:file,missing,motion:d.motion||e.style.motion,
    visual:d.visual||(file?'B-roll · '+file:'Original shot'),tint:d.tint||e.style.accent,effect:normalizeEffect(d.effect||'natural'),offset:d.offset||0,
    captions:d.captions??e.style.captions,frame};
  frame+=frames;return b;
 });
}
export function fingerprints(p,e=p.edit){
 const cut=hash([p.cfg,p.words,e.corrections||{},e.clips]);
 const seen=new Map();
 const memo=f=>{if(!seen.has(f))seen.set(f,fastDigest(f));return seen.get(f)};
 const assets=board(p,e).map(b=>b.asset&&!b.missing?memo(asset(p.root,'B-roll',b.asset)):null);
 const files=[e.brand?.logo,e.brand?.font,e.score?.file].filter(Boolean).map(n=>memo(p.f('references',n)));
 const storyboard=hash([cut,e.style,e.designs,assets,e.brand,e.score,files,...(e.mix?[e.mix]:[])]);
 return {cut,board:storyboard};
}
export function gates(p,e=p.edit){
 const h=fingerprints(p,e),a=e.approvals,cut=a.cut?.hash===h.cut,story=cut&&a.board?.hash===h.board;
 const r=e.render,ready=!!(story&&r?.board===h.board&&/^[a-f0-9]{16}$/.test(r?.key)&&fs.existsSync(p.f('exports','review-'+r.key+'.mp4')));
 return {cut,board:story,render:ready,final:ready&&a.final?.hash===r.sha};
}
export function refresh(p){
 const beats=board(p);write(p.board,beats);
 for(const b of beats){
  const dest=p.f('cache',still(b));
  if(fs.existsSync(dest))continue;
  const file=b.asset&&!b.missing?asset(p.root,'B-roll',b.asset):null;
  video([...(file?[]:['-ss',Math.max(0,Math.min(p.cfg.duration-.12,b.start+(b.end-b.start)*.35))]),...input(file||p.raw),'-frames:v',1,'-vf','scale=540:-2','-q:v',3,dest]);
 }
}
export async function refreshAsync(p){
 const beats=board(p);write(p.board,beats);
 const missing=beats.filter(b=>!fs.existsSync(p.f('cache',still(b))));
 await mapPool(missing,workerCount,async b=>{
  const dest=p.f('cache',still(b));
  if(fs.existsSync(dest))return;
  const file=b.asset&&!b.missing?asset(p.root,'B-roll',b.asset):null;
  await videoAsync([...(file?[]:['-ss',Math.max(0,Math.min(p.cfg.duration-.12,b.start+(b.end-b.start)*.35))]),...input(file||p.raw),'-frames:v',1,'-vf','scale=540:-2','-q:v',3,dest]);
 });
}
export function still(b){return 'still-'+hash([b.id,b.start,b.end,b.asset,b.missing]).slice(0,18)+'.jpg'}
export function validate(e,p){
 validMix(e.mix);
 if(e.brand){
  for(const k of ['logo','font'])if(e.brand[k])check(/^brand-[a-f0-9]{16}\.(png|woff2)$/.test(e.brand[k]),'Recurso de marca inválido');
 }
 if(e.score)check(/^track-[a-f0-9]{16}\.(mp3|wav|m4a|flac|ogg|aac)$/.test(e.score.file)&&Number.isFinite(e.score.gain)&&e.score.gain>=-60&&e.score.gain<=0&&Number.isFinite(e.score.offset)&&e.score.offset>=0,'Faixa inválida');
 check(Array.isArray(e.clips)&&e.clips.length>0&&e.clips.length<10001,'A montagem precisa de pelo menos um plano');
 let last=0;const ids=new Set();
 e.clips=e.clips.map(({start,end,id})=>{
  check(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!ids.has(id)&&typeof start==='number'&&typeof end==='number'&&start>=last&&end<=p.cfg.duration&&end-start>=.039,'Tempos sobrepostos ou plano demasiado curto');
  ids.add(id);last=end;return {id,start:sec(start),end:sec(end)};
 });
 e.style=validStyle(e.style);
 for(const [id,d] of Object.entries(e.designs)){
  check(/^[\w-]{1,48}$/.test(id)&&d&&typeof d==='object','Identificador inválido');
  for(const [k,v] of Object.entries(d)){
   if(Object.hasOwn(numeric,k)){bounded(k,v);continue}
   if(k==='grade'){check(typeof v==='string'&&Object.hasOwn(grades,v),'Cor inválida.');continue}
   if(k==='focus'){check(Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1),'Ponto de foco inválido');continue}
   if(k==='placement'){check(['top','left','center','right'].includes(v),'Posição de título inválida');continue}
   check(['title','label','asset','motion','visual','tint','captions','effect','offset'].includes(k),'Opção desconhecida '+k);
   if(k==='offset'){check(Number.isFinite(v)&&v>=0&&v<86400,'Posição inválida');continue}
   if(k==='effect'){const val=normalizeEffect(v);d.effect=val;check(effects.includes(val),'Invalid effect.');continue}
   if(k==='motion'){const val=normalizeMotion(v);d.motion=val;check(motions.includes(val),'Invalid motion.');continue}
   check(k==='captions'?typeof v==='boolean':typeof v==='string'&&v.length<=8400&&(['label','title','visual'].includes(k)?lang.length(v)<={label:40,title:68,visual:350}[k]:v.length<=100),'Campo inválido '+k);
  }
  if(d.motion){d.motion=normalizeMotion(d.motion);check(motions.includes(d.motion),'Invalid motion.')}
  if(d.effect){d.effect=normalizeEffect(d.effect);check(effects.includes(d.effect),'Invalid effect.')}
  if(d.tint)check(/^#[0-9a-f]{6}$/i.test(d.tint),'Invalid color.');
  if(d.asset)asset(p.root,'B-roll',d.asset);
 }
 for(const [id,t] of Object.entries(e.corrections||{}))check(p.words.some(w=>w.id===id)&&typeof t==='string'&&t.length>0&&t.length<=80,'Invalid correction.');
 check(Array.isArray(e.notes)&&e.notes.every(n=>typeof n.text==='string'&&n.text.length<=1200&&Number.isFinite(n.source)&&n.source>=0&&n.source<=p.cfg.duration&&typeof n.beat==='string'),'Invalid note.');
}
export function commit(p,e){
 check(read(p.editPath).revision===p.edit.revision,'Stale revision: another session edited this project. Reload to get latest changes.');
 validate(e,p);
 write(p.f('history',String(p.edit.revision).padStart(5,'0')+'.json'),p.edit);
 e.revision=p.edit.revision+1;
 write(p.editPath,e);
 const next={...p,edit:e};refresh(next);return next;
}
export function prepare(p,data){
 check(data.revision===p.edit.revision,'Stale revision. Reload the project.');
 const e=structuredClone(p.edit);
 for(const k of ['clips','style','notes','designs','corrections','brand','score','mix'])if(data[k]!==undefined)e[k]=data[k];
 validate(e,p);
 const g=gates(p,e);
 if(!g.cut)delete e.approvals.cut;
 if(!g.board){delete e.approvals.board;delete e.render;delete e.approvals.final}
 if(hash(e.notes)!==hash(p.edit.notes))delete e.approvals.final;
 return e;
}
export function update(p,data){return commit(p,prepare(p,data))}
export function approve(p,stage,revision,opt={}){
 check(revision===p.edit.revision,'Stale revision.');
 check(['cut','board','final','all'].includes(stage),'Invalid approval stage.');
 const e=structuredClone(p.edit),h=fingerprints(p),g=gates(p),now=new Date().toISOString();
 if(stage==='all'){
  if(opt.strictCopy)requireCopy(boardCopy(board(p),p.cfg.profile));
  check(!board(p).some(b=>b.missing),'Missing B-roll media.');
  e.approvals.cut={hash:h.cut,when:now,revision};
  e.approvals.board={hash:h.board,when:now,revision};
  return commit(p,e);
 }
 check(stage==='cut'||g.cut,'Approve cut first.');
 if(stage==='board'&&opt.strictCopy)requireCopy(boardCopy(board(p),p.cfg.profile));
 if(stage==='board')check(!board(p).some(b=>b.missing),'Missing B-roll media.');
 if(stage==='final'){
  check(g.render,'Render this revision first.');
  check(digest(p.f('exports','review-'+e.render.key+'.mp4'))===e.render.sha,'Review video changed since render.');
 }
 e.approvals[stage]={hash:stage==='final'?e.render.sha:h[stage],when:now,revision};
 return commit(p,e);
}
export function summary(p){
 const beats=board(p);
 return {project:p.root,revision:p.edit.revision,source:p.cfg.duration,seconds:sec(beats.reduce((n,b)=>n+b.frames,0)/p.cfg.fps),words:p.words.length,beats:beats.map(b=>b.id),gates:gates(p),notes:p.edit.notes.length};
}
