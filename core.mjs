import {scoped,childEnv,inputPolicy} from './privacy.mjs';
import {lang,speechCode} from './language.mjs';
import fs from 'node:fs';
import {validMix,numeric,bounded,grades} from './finish.mjs';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {detectEncoder,videoCodecArgs,encoderInputArgs,encoderVideoFilter} from './hwaccel.mjs';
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
 const codec=opts.codec||process.env.LUME_CODEC?.trim()||'h264';
 const encoder=detectEncoder(ff,probe,rt,codec).encoder;
 return videoCodecArgs(profile,{encoder,threads:opts.threads||defaultThreads,...opts});
}
export function codecSpec(profile='review',opts={}){
 const codec=codecArgs(profile,opts);
 const enc=codec[1];
 return {codec,hwIn:encoderInputArgs(enc),hwVf:encoderVideoFilter(enc)};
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
export const captionStyles=['classic','karaoke','pill','pop'];
// Names are FFmpeg xfade names, limited to those present since FFmpeg 5.
export const transitions=['none','fade','dissolve','fadeblack','fadewhite','wipeleft','wiperight','wipeup','wipedown','slideleft','slideright','slideup','slidedown','smoothleft','smoothright','smoothup','smoothdown','circleopen','circleclose','radial','zoomin','hblur','pixelize'];
export const overlayModes=['pip','split-left','split-right','overlay'];
export function audioAsset(root,file){
 check(nameOK(file)&&/\.(mp3|wav|m4a|flac|ogg|aac|opus)$/i.test(file),'Invalid audio track file.');
 const f=scoped(root,'references',file);
 if(fs.existsSync(f))check(samePath(fs.realpathSync(f),path.join(fs.realpathSync(root),'references',file)),'External audio symlink rejected.');
 return f;
}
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
 if(s.captionStyle!==undefined)check(captionStyles.includes(s.captionStyle),'Invalid captionStyle.');
 return {...Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]])),motion,...(s.captionStyle!==undefined?{captionStyle:s.captionStyle}:{})};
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
  check(Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&end>=start&&start>=last-.1&&text.length>0&&text.length<300,'Invalid timestamp or word #'+i);
  last=start;
  // Whisper often assigns the preceding silence to the first word of a take.
  if(wave && end-start>.36){
   const a=Math.floor(start*50),b=Math.floor(end*50);
   let l=a,r=b;while(l<b && wave[l]<.015)l++;while(r>l&&wave[r-1]<.015)r--;
   if(r-l>=3){if(l-a>9)start=sec(l/50-.04);if(b-r>9)end=sec(r/50+.06)}
  }
  return {id:'w'+String(i+1).padStart(5,'0'),text,start,end,...(typeof w.spaceBefore==='boolean'?{spaceBefore:w.spaceBefore}:{}),...(typeof w.speaker==='string'&&w.speaker?{speaker:w.speaker}:{}),confidence:sec(w.probability??w.confidence??1)};
 });
}
const norm=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,'');
const FILLER_SETS={
 universal:new Set(['umm','uhh','uh','erm','ahm','ehm','hmm','hm','mhm','hum','euh','heu']),
 en:new Set(['um','uh','umm','uhh','er','err','erm','ah','ahh','hmm','hm','mhm','huh']),
 pt:new Set(['hum','hmm','hm','ahm','ehm','eh','éh','uh','né']),
 es:new Set(['eh','em','mmm','hmm','uh','ahm']),
 fr:new Set(['euh','heu','hmm','hm','bah'])
};
export function isFillerWord(word,langCode='auto'){
 const raw=typeof word==='string'?word:word?.text;
 if(!raw)return false;
 const key=norm(raw);
 if(!key)return false;
 const base=String(langCode||'auto').toLowerCase().split('-')[0];
 const set=FILLER_SETS[base]||FILLER_SETS.universal;
 return set.has(key);
}
export function findFillers(words,langCode='auto'){
 const out=[];
 for(const w of words||[]){
  if(isFillerWord(w,langCode))out.push({id:w.id,text:w.text,start:w.start,end:w.end,confidence:w.confidence});
 }
 return out;
}
export function suggest(words,duration,wave,hook='',opt={}){
 const groups=[],issues=[];let cur=[];
 const langCode=opt.lang||'auto';
 const cutFillers=opt.cutFillers===true;
 for(const w of words){
  const p=cur.at(-1);
  if(p && (w.start-p.end>.42 || (lang.sentence(p.text)&&cur.length>=2) || w.end-cur[0].start>7 ||cur.length>=19)){
   groups.push(cur);cur=[];
  }
  cur.push(w);
  if(w.confidence<.60)issues.push({at:w.start,label:'Confirm «'+w.text+'»'});
  if(isFillerWord(w,langCode))issues.push({at:w.start,kind:'filler',word:w.id,label:'Filler word «'+w.text+'» detected.'});
 }
 if(cur.length)groups.push(cur);
 if(!groups.length){
  const clips=[]; for(let t=0;t<duration;t+=7)clips.push({id:'v'+clips.length,start:t,end:Math.min(duration,t+7)});
  // A sliver left after the last full chunk is too short to be a valid clip.
  if(clips.length>1&&clips.at(-1).end-clips.at(-1).start<.04){clips.pop();clips.at(-1).end=duration}
  return {clips,issues:[{at:0,label:'No speech detected. Confirm shots manually.'}]};
 }
 const keys=groups.map(g=>lang.words(g.map(w=>({...w,text:norm(w.text)}))));
 const hookNorm=hook.toLowerCase().split(/\s+/).map(norm).join(' ').trim();
 const hookIndex=hookNorm?keys.findIndex(k=>k.includes(hookNorm)):0;
 if(hookNorm&&hookIndex<0)issues.push({at:0,label:'Requested opening hook not found. Verify.'});
 const clips=[];
 for(const [i,g] of groups.entries()){
  const first=g[0],last=g.at(-1),prev=groups[i-1]?.at(-1),next=groups[i+1]?.[0];
  const before=prev?first.start-prev.end:first.start,after=next?next.start-last.end:duration-last.end;
  const later=keys.slice(i+1,i+4);
  const dup=g.length>=3 && later.includes(keys[i]);
  const restart=g.length>=2&&keys[i+1]?.startsWith(keys[i]+' ')&&!lang.sentence(last.text);
  if((dup||restart)&&i!==Math.max(0,hookIndex)){
   issues.push({at:first.start,label:dup?'Repeated take removed. Confirm final take.':'Possible false start removed. Review.'});continue;
  }
  const gapQuiet=(a,b)=>!wave || !wave.length || wave.slice(Math.ceil((a+.08)*50),Math.floor((b-.08)*50)).filter(v=>v>.018).length<(b-a)*5;
  const deliberate=k=>/(?:^| )(?:pausa|silêncio|silencio|respira|silence|pause|breathe|respire)(?: |$)/i.test(k||'');
  const trimBefore=before>.92 && !deliberate(keys[i-1]) && gapQuiet(first.start-before,first.start);
  const trimAfter=after>.92 && !deliberate(keys[i]) && gapQuiet(last.end,last.end+after);
  const start=trimBefore?Math.max(0,first.start-.28):prev?(prev.end+first.start)/2:0;
  const end=trimAfter?Math.min(duration,last.end+.26):next?(next.start+last.end)/2:duration;
  if(trimAfter)issues.push({at:last.end,label:'Pause of '+after.toFixed(1)+' s shortened. Confirm intent.'});
  if(after>.42&&!trimAfter)issues.push({at:last.end,label:'Pause kept. Check pacing.'});
  if(cutFillers){
   const keep=g.filter(w=>!isFillerWord(w,langCode));
   if(!keep.length)continue;
   // Anchor segment edges to first/last kept word so leading/trailing fillers don't leave silent stubs.
   const firstKept=keep[0],lastKept=keep.at(-1);
   const effectiveStart=firstKept===first?start:Math.max(start,firstKept.start-.06);
   const effectiveEnd=lastKept===last?end:Math.min(end,lastKept.end+.06);
   let segStart=effectiveStart;
   let segIdx=0;
   let hasKept=false;
   for(let j=0;j<g.length;j++){
    if(!isFillerWord(g[j],langCode)){hasKept=true;continue}
    if(g[j].end<=effectiveStart||g[j].start>=effectiveEnd)continue;
    const prevWord=j>0&&!isFillerWord(g[j-1],langCode)?g[j-1]:null;
    const nextWord=j+1<g.length&&!isFillerWord(g[j+1],langCode)?g[j+1]:null;
    const cutA=Math.max(segStart,prevWord?Math.max(prevWord.end,g[j].start-.02):g[j].start-.02);
    const cutB=Math.min(effectiveEnd,nextWord?Math.min(nextWord.start,g[j].end+.02):g[j].end+.02);
    if(hasKept&&cutA-segStart>=.04){
     clips.push({id:'b'+first.id.slice(1)+(segIdx?'_'+segIdx:''),start:sec(segStart),end:sec(cutA)});
     segIdx++;
     hasKept=false;
    }
    segStart=Math.max(segStart,cutB);
   }
   if(hasKept&&effectiveEnd-segStart>=.04){
    clips.push({id:'b'+first.id.slice(1)+(segIdx?'_'+segIdx:''),start:sec(segStart),end:sec(effectiveEnd)});
   }
  }else if(end-start>=.04){
   clips.push({id:'b'+first.id.slice(1),start:sec(start),end:sec(end)});
  }
 }
 if(!clips.length&&duration>=.04){
  clips.push({id:'b00001',start:0,end:sec(Math.min(duration,7))});
  issues.push({at:0,label:'All speech matched filler words; preserved initial segment for review.'});
 }
 return {clips,issues};
}
export function paths(root){
 root=path.resolve(root); const f=(...parts)=>scoped(root,...parts);
 return {root,f,editPath:f('edit','cuts.json'),cfg:f('project.json'),board:f('edit','storyboard.json'),trans:f('edit','transcript.json'),wave:f('edit','waveform.json')};
}
function inside(p){
 for(const sub of ['raw','edit','references','B-roll','cache','exports','history']){
  const d=p.f(sub);check(fs.existsSync(d)&&samePath(fs.realpathSync(d),path.join(fs.realpathSync(p.root),sub)),'Invalid project directory '+sub);
 }
}
export function open(root){
 const p=paths(root);inside(p);const cfg=read(p.cfg);
 check(cfg.lume===1&&/^source\.(mp4|mov|webm|mkv|m4v)$/i.test(cfg.source),'Invalid Nooncut project.');
 const raw=asset(p.root,'raw',cfg.source),transcript=read(p.trans),words=transcript.words,edit=read(p.editPath);
 const result={...p,cfg,raw,words,edit,language:cfg.lang&&cfg.lang!=='auto'?cfg.lang:transcript.language||'und'};validate(edit,result);return result;
}
function listenTo(raw){
 const wave=[],pcm=video([...input(raw),'-map','0:a:0','-af','aresample=async=1:first_pts=0','-ac',1,'-ar',16000,'-f','s16le','pipe:1'],undefined,true);
 for(let i=0;i<pcm.length;i+=640){let peak=0;for(let j=i;j<Math.min(i+640,pcm.length);j+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(j)));wave.push(sec(peak/32768))}
 return {wave,pcm};
}
// The editor plays this small copy.
function proxy(raw,fps,file){
 const pv=codecSpec('preview',{fps,codec:'h264'});
 video([...pv.hwIn,...input(raw),'-map','0:v:0','-map','0:a:0?','-vf',"scale=w='min(iw,1280)':h='min(ih,900)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1"+pv.hwVf,...pv.codec,...(pv.hwVf?[]:['-pix_fmt','yuv420p']),'-c:a','aac','-movflags','+faststart',file]);
}
/** Redraws a blocky editor copy left by the generic Windows encoder. Long films keep theirs, so opening stays quick. */
export function sharpenPreview(p){
 const file=p.f('cache','preview.mp4'),small=p.f('cache','preview-'+randomUUID().slice(0,8)+'.mp4');
 try{
  if(p.cfg.duration>120||!fs.existsSync(file)||!media(file).streams.some(s=>/h264_mf/.test(s.tags?.encoder||'')))return false;
  proxy(p.raw,p.cfg.fps,small);renameSafe(small,file);return true;
 }catch{return false}finally{fs.rmSync(small,{force:true})}
}
/** Puts a new take of the picture under the same edit, so a redrawn or regenerated film stays one project. */
export function replaceSource(p,file,revision){
 check(revision===undefined||revision===p.edit.revision,'Stale revision. Reload the project.');
 const src=path.resolve(file),ext=path.extname(src).toLowerCase();
 check(/^\.(mp4|mov|mkv|m4v|webm)$/.test(ext)&&fs.existsSync(src),'Choose an existing video file.');
 const info=media(src),v=info.streams.find(s=>s.codec_type==='video'),sound=info.streams.some(s=>s.codec_type==='audio');
 check(v,'The file has no video track.');
 const duration=sec(+(v.duration||info.format.duration)),last=Math.max(...p.edit.clips.map(c=>c.end),0);
 check(duration>=last-.05,'The new take has '+duration+' s and the edit uses '+last+' s. Shorten the edit first.');
 check(!p.words.length||Math.abs(duration-p.cfg.duration)<=.1,'This project has a transcript. The new take must keep the same timing.');
 const sha=fastDigest(src);if(sha===p.cfg.sha)return p;
 const source='source'+ext,tag=randomUUID().slice(0,8),take=p.f('raw','take-'+tag+ext),small=p.f('cache','preview-'+tag+'.mp4');
 // Everything slow or likely to fail happens before the project changes.
 fs.copyFileSync(src,take,fs.constants.COPYFILE_EXCL);
 const {wave}=sound?listenTo(take):{wave:[]};proxy(take,p.cfg.fps,small);
 let n=1;while(fs.readdirSync(p.f('raw')).some(f=>f.startsWith('previous-'+String(n).padStart(3,'0')+'.')))n++;
 const e=structuredClone(p.edit);for(const c of e.clips)c.end=Math.min(c.end,duration);e.approvals={};delete e.render;e.take=sha.slice(0,16);
 const cfg={...p.cfg,source,sha,duration,sound},next={...p,cfg,raw:p.f('raw',source)};validate(e,next);
 const old=p.f('raw','previous-'+String(n).padStart(3,'0')+path.extname(p.raw));fs.renameSync(p.raw,old);
 try{fs.renameSync(take,next.raw)}catch(err){fs.renameSync(old,p.raw);throw err}
 fs.copyFileSync(small,p.f('cache','preview.mp4'));fs.rmSync(small,{force:true});
 for(const f of fs.readdirSync(p.f('cache')))if(/^still-[0-9a-f]{18}\.jpg$/.test(f))fs.rmSync(p.f('cache',f),{force:true});
 write(p.wave,wave);write(p.f('project.json'),cfg);
 return commit(next,e);
}
export function init(root,file,opt){
 const locale=opt.lang&&opt.lang!=='auto'?lang.locale(opt.lang):'auto';
 let speakerCount=null;
 if(opt.speakers!==undefined){
  const n=Number(opt.speakers);
  check(/^\d+$/.test(String(opt.speakers))&&Number.isSafeInteger(n)&&n>=1&&n<=12,'--speakers must be an integer between 1 and 12.');
  speakerCount=n;
 }
 const diarize=Boolean(opt.diarize||speakerCount!==null);
 const p=paths(root),src=path.resolve(file),ext=path.extname(src).toLowerCase();
 check(/^\.(mp4|mov|mkv|m4v|webm)$/.test(ext),'Unsupported video format.');
 check(!fs.existsSync(p.root)||!fs.readdirSync(p.root).length,'Choose a new or empty folder. Existing project preserved.');
 const info=media(src),v=info.streams.find(s=>s.codec_type==='video'),sound=info.streams.some(s=>s.codec_type==='audio');
 check(v,'The file has no video track.');
 const duration=sec(+(v.duration||info.format.duration)),fps=Number(opt.fps||30);
 const rotated=Math.abs(Number(v.side_data_list?.find(x=>x.rotation!==undefined)?.rotation||v.tags?.rotate||0))%180===90;
 const [width,height]=(opt.size||(rotated?v.height+'x'+v.width:v.width+'x'+v.height)).split('x').map(Number);
 check(duration>.1&&[24,25,30,50,60].includes(fps)&&[width,height].every(n=>Number.isInteger(n)&&n>=240&&n<=4096&&n%2===0),'Requires even dimensions 240-4096 and fps 24/25/30/50/60.');
 const style=opt.style?validStyle(read(styleFile(opt.style))):validStyle({...defaults,...(opt.profileStyle||{titleFont:'Andada Pro',captionFont:'Hanken Grotesk'})});
 for(const dir of ['raw','references','B-roll','edit','cache','exports','history'])mkdir(p.f(dir));
 const source='source'+ext,raw=p.f('raw',source);
 fs.copyFileSync(src,raw,fs.constants.COPYFILE_EXCL);const sha=fastDigest(raw);
 check(fs.statSync(src).size===fs.statSync(raw).size,'Copied source does not match original.');
 let reference=null;
 if(opt.reference){
  reference='reference'+path.extname(opt.reference).toLowerCase();const rf=asset(p.root,'references',reference);
  fs.copyFileSync(opt.reference,rf,fs.constants.COPYFILE_EXCL);
  video([...input(rf),'-frames:v',1,'-vf','scale=640:-2',p.f('edit','reference.jpg')]);
 }
 const model=opt.model||(fs.existsSync(path.join(rt,'turbo','model.bin'))&&fs.statSync(path.join(rt,'turbo','model.bin')).size===1617884929?'turbo':'base');
 check(['base','turbo'].includes(model),'Choose base or turbo model.');
 const cfg={lume:1,...(opt.profile?{profile:opt.profile}:{}),...(opt.target?{target:opt.target}:{}),name:path.basename(p.root),source,sha,duration,sound,width,height,fps,reference,lang:locale,model};
 write(p.cfg,cfg);write(p.f('.gitignore'),'/raw/\n/references/\n/B-roll/\n/cache/\n/history/\n/exports/\n/edit/\n/project.json\n');
 const {wave,pcm}=sound?listenTo(raw):{wave:[]};
 let pcmFile=null;
 if(sound&&!opt.words&&!opt.silent){pcmFile=p.f('cache','init-'+randomUUID()+'.pcm');fs.writeFileSync(pcmFile,pcm,{mode:0o600})}
 write(p.wave,wave);
 let transcript;
 try{
  const trArgs=[path.join(app,'transcribe.py'),path.join(rt,model==='turbo'?'turbo':'model'),raw,speechCode(cfg.lang),...(pcmFile?['--pcm',pcmFile]:[]),...(diarize?['--diarize']:[]),...(speakerCount!==null?['--speakers',String(speakerCount)]:[])];
  transcript=opt.words?read(opt.words):(!sound||opt.silent)?{words:[],language:'und'}:JSON.parse(run(py,trArgs));
 }finally{if(pcmFile&&fs.existsSync(pcmFile))fs.unlinkSync(pcmFile)}
 const words=normalizeWords(transcript.words??transcript,duration,opt.words?null:wave);
 const speakers=Array.isArray(transcript.speakers)?transcript.speakers:[...new Set(words.map(w=>w.speaker).filter(Boolean))];
 write(p.trans,{language:transcript.language||cfg.lang,method:opt.words?'import':(!sound||opt.silent)?'none':'faster-whisper',...(speakers.length?{speakers}:{}),words});
 const s=suggest(words,duration,wave,opt.hook,{lang:transcript.language||cfg.lang,cutFillers:!!opt['cut-fillers']});
 write(p.f('edit','suggestions.json'),s);
 proxy(raw,fps,p.f('cache','preview.mp4'));
 const edit={revision:1,clips:s.clips,designs:{},style,notes:[],approvals:{}};
 write(p.editPath,edit);const project=open(p.root);refresh(project);return project;
}
export function board(p,e=p.edit){
 let frame=0;const {fps}=p.cfg;
 return e.clips.map(c=>{
  const words=inClip(c,p.words).map(w=>({...w,text:e.corrections?.[w.id]??w.text})),line=lang.words(words);
  const d=e.designs[c.id]||{},file=d.asset||'';
  const filePath=file?asset(p.root,'B-roll',file):null,missing=!!file&&!fs.existsSync(filePath);
  const lutPath=d.lut?scoped(p.root,'references',d.lut):null,missingLut=!!d.lut&&!fs.existsSync(lutPath);
  const speed=d.speed??1;
  const frames=Math.max(1,Math.round(((c.end-c.start)/speed)*fps));
  const transition=d.transition||'none';
  const transitionDuration=transition!=='none'?(d.transitionDuration??0.35):0;
  const audioLead=d.audioLead??0,audioTrail=d.audioTrail??0;
  const speakerCounts=new Map();
  for(const w of words)if(w.speaker)speakerCounts.set(w.speaker,(speakerCounts.get(w.speaker)||0)+1);
  const speaker=speakerCounts.size?[...speakerCounts.entries()].sort((a,b)=>b[1]-a[1])[0][0]:null;
  const b={...d,...c,anchor:words[0]?.id||null,line,at:frame/fps,frames,words,speed,transition,transitionDuration,audioLead,audioTrail,...(speaker?{speaker}:{}),
    ...(d.focus?{focus:d.focus}:{}),...(d.placement?{placement:d.placement}:{}),
    title:d.title??'',label:d.label??'',asset:file,missing,missingLut,motion:d.motion||e.style.motion,
    visual:d.visual||(file?'B-roll · '+file:'Original shot'),tint:d.tint||e.style.accent,effect:normalizeEffect(d.effect||'natural'),offset:d.offset||0,
    captions:d.captions??e.style.captions,frame};
  frame+=frames;return b;
 });
}
// Transitions overlap neighbouring shots, so the rendered film is shorter than
// the sum of its shots. board().at and frame stay contiguous for rough cuts and NLEs.
export function outputTimes(beats,fps){
 const overlaps=beats.map((b,i)=>{
  if(i===0||!b.transition||b.transition==='none')return 0;
  const maxFrames=Math.min(Math.floor(beats[i-1].frames/2),Math.floor(b.frames/2));
  return Math.max(0,Math.min(Math.round((b.transitionDuration||0.35)*fps),maxFrames));
 });
 let frames=0;
 const starts=beats.map((b,i)=>{const start=(frames-overlaps[i])/fps;frames+=b.frames-overlaps[i];return start});
 return {overlaps,starts,frames};
}
/** How long the exported film is, in seconds. Reads only the edit, so it also works for versions in the history. */
export function filmSeconds(p,e=p.edit){
 const {fps}=p.cfg,shots=e.clips.map(c=>{const d=e.designs?.[c.id]||{};return {...d,frames:Math.max(1,Math.round((c.end-c.start)/(d.speed??1)*fps))}});
 return sec(outputTimes(shots,fps).frames/fps);
}
export function outputBoard(p,e=p.edit){
 const beats=board(p,e),{starts}=outputTimes(beats,p.cfg.fps);
 return beats.map((b,i)=>({...b,at:starts[i]}));
}
export function fingerprints(p,e=p.edit){
 const cut=hash([p.cfg,p.words,e.corrections||{},e.clips]);
 const seen=new Map();
 const memo=f=>{if(!seen.has(f))seen.set(f,fastDigest(f));return seen.get(f)};
 const beats=board(p,e);
 const assets=beats.map(b=>b.asset&&!b.missing?memo(asset(p.root,'B-roll',b.asset)):null);
 const luts=beats.map(b=>b.lut&&!b.missingLut?memo(scoped(p.root,'references',b.lut)):null);
 const overlayFiles=(e.overlays||[]).map(o=>{const f=asset(p.root,'B-roll',o.asset);return fs.existsSync(f)?memo(f):null});
 const audioFiles=(e.audioTracks||[]).map(a=>{const f=audioAsset(p.root,a.asset);return fs.existsSync(f)?memo(f):null});
 const files=[e.brand?.logo,e.brand?.font,e.score?.file].filter(Boolean).map(n=>memo(p.f('references',n)));
 const storyboard=hash([cut,e.style,e.designs,assets,luts,e.brand,e.score,files,...(e.mix?[e.mix]:[]),...(e.overlays?.length?[e.overlays,overlayFiles]:[]),...(e.audioTracks?.length?[e.audioTracks.map(({cue,...a})=>a),audioFiles]:[])]);
 return {cut,board:storyboard};
}
export function gates(p,e=p.edit){
 const h=fingerprints(p,e),a=e.approvals,cut=a.cut?.hash===h.cut,story=cut&&a.board?.hash===h.board;
 const r=e.render,ready=!!(story&&r?.board===h.board&&/^[a-f0-9]{16}$/.test(r?.key)&&fs.existsSync(p.f('exports','review-'+r.key+'.mp4')));
 return {cut,board:story,render:ready,final:ready&&a.final?.hash===r.sha};
}
const stillArgs=(p,b,dest)=>{
 const file=b.asset&&!b.missing?asset(p.root,'B-roll',b.asset):null;
 // Seeking past the end yields no frame, so stay inside the B-roll.
 const at=file?(videoAsset(file)&&b.offset?Math.max(0,Math.min(b.offset,media(file).format.duration-.12)):null):Math.max(0,Math.min(p.cfg.duration-.12,b.start+(b.end-b.start)*.35));
 // The editor copy has the same times and is much quicker to search than the recording.
 const light=p.f('cache','preview.mp4');
 return [...(at===null?[]:['-ss',at]),...input(file||(fs.existsSync(light)?light:p.raw)),'-frames:v',1,'-vf','scale=540:-2','-q:v',3,dest];
};
const videoAsset=file=>/\.(mp4|mov|mkv|webm|m4v)$/i.test(file);
export function refresh(p){
 const beats=board(p);write(p.board,beats);
 const todo=[...new Map(beats.map(b=>[p.f('cache',still(b)),b]))].filter(([dest])=>!fs.existsSync(dest)).map(([dest,b])=>stillArgs(p,b,dest));
 // One or two are quicker right here than starting a helper.
 if(todo.length<3){for(const args of todo)video(args);return}
 const made=spawnSync(process.execPath,[path.join(app,'stills.mjs')],{input:JSON.stringify(todo),env:{...childRunEnv(),LUME_RUNTIME:rt},windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});
 if(made.error)throw made.error;
 check(made.status===0,String(made.stderr||'').slice(-1900)||'Could not draw the shots.');
}
export async function refreshAsync(p){
 const beats=board(p);write(p.board,beats);
 const missing=beats.filter(b=>!fs.existsSync(p.f('cache',still(b))));
 await mapPool(missing,workerCount,async b=>{
  const dest=p.f('cache',still(b));
  if(fs.existsSync(dest))return;
  await videoAsync(stillArgs(p,b,dest));
 });
}
export function still(b){return 'still-'+hash([b.id,b.start,b.end,b.asset,b.missing,...(b.asset&&b.offset&&videoAsset(b.asset)?[b.offset]:[])]).slice(0,18)+'.jpg'}
export function validate(e,p){
 validMix(e.mix);
 if(e.brand){
  for(const k of ['logo','font'])if(e.brand[k])check(/^brand-[a-f0-9]{16}\.(png|woff2)$/.test(e.brand[k]),'Invalid brand asset.');
 }
 if(e.score)check(/^track-[a-f0-9]{16}\.(mp3|wav|m4a|flac|ogg|aac)$/.test(e.score.file)&&Number.isFinite(e.score.gain)&&e.score.gain>=-60&&e.score.gain<=0&&Number.isFinite(e.score.offset)&&e.score.offset>=0,'Invalid music track.');
 check(Array.isArray(e.clips)&&e.clips.length>0&&e.clips.length<10001,'Edit requires at least one clip.');
 const ids=new Set();
 e.clips=e.clips.map(({start,end,id,repeat})=>{
  check(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!(id in Object.prototype)&&!ids.has(id)&&typeof start==='number'&&typeof end==='number'&&start>=0&&end<=p.cfg.duration&&end-start>=.039,'Invalid clip bounds, duplicate ID, or clip too short.');
  ids.add(id);
  return {id,start:sec(start),end:sec(end),...(repeat===true?{repeat:true}:{})};
 });
 // Allow non-chronological reordering and explicit repeat hooks, while still rejecting accidental overlaps.
 const nonRepeat=e.clips.filter(c=>!c.repeat).slice().sort((a,b)=>a.start-b.start||a.end-b.end);
 for(let i=1;i<nonRepeat.length;i++){
  check(nonRepeat[i].start>=nonRepeat[i-1].end,'Overlapping clip times or clip too short.');
 }
 e.style=validStyle(e.style);
 for(const [id,d] of Object.entries(e.designs)){
  check(/^[\w-]{1,48}$/.test(id)&&d&&typeof d==='object','Invalid shot identifier.');
  for(const [k,v] of Object.entries(d)){
   if(Object.hasOwn(numeric,k)){bounded(k,v);continue}
   if(k==='grade'){check(typeof v==='string'&&Object.hasOwn(grades,v),'Invalid color grade.');continue}
   if(k==='lut'){check(typeof v==='string'&&(v===''||(nameOK(v)&&/\.cube$/i.test(v))),'Invalid 3D LUT file (expected .cube in references/).');continue}
   if(k==='speed'){check(typeof v==='number'&&Number.isFinite(v)&&v>=0.25&&v<=4,'speed must be between 0.25 and 4.');continue}
   if(k==='transition'){check(typeof v==='string'&&transitions.includes(v),'Invalid transition.');continue}
   if(k==='transitionDuration'){check(typeof v==='number'&&Number.isFinite(v)&&v>=0.1&&v<=1.5,'transitionDuration must be between 0.1 and 1.5 seconds.');continue}
   if(k==='audioLead'||k==='audioTrail'){check(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=2,'audioLead/audioTrail must be between 0 and 2 seconds.');continue}
   if(k==='focus'){check(Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1),'Invalid focal point.');continue}
   if(k==='placement'){check(['top','left','center','right'].includes(v),'Invalid title placement.');continue}
   check(['title','label','asset','motion','visual','tint','captions','captionStyle','effect','offset'].includes(k),'Unknown field '+k);
   if(k==='captionStyle'){check(captionStyles.includes(v),'Invalid captionStyle.');continue}
   if(k==='offset'){check(Number.isFinite(v)&&v>=0&&v<86400,'Invalid B-roll offset.');continue}
   if(k==='effect'){const val=normalizeEffect(v);d.effect=val;check(effects.includes(val),'Invalid effect.');continue}
   if(k==='motion'){const val=normalizeMotion(v);d.motion=val;check(motions.includes(val),'Invalid motion.');continue}
   check(k==='captions'?typeof v==='boolean':typeof v==='string'&&v.length<=8400&&(['label','title','visual'].includes(k)?lang.length(v)<={label:40,title:68,visual:350}[k]:v.length<=100),'Invalid field '+k);
  }
  if(d.motion){d.motion=normalizeMotion(d.motion);check(motions.includes(d.motion),'Invalid motion.')}
  if(d.effect){d.effect=normalizeEffect(d.effect);check(effects.includes(d.effect),'Invalid effect.')}
  if(d.tint)check(/^#[0-9a-f]{6}$/i.test(d.tint),'Invalid color.');
  if(d.asset)asset(p.root,'B-roll',d.asset);
  if(d.lut)scoped(p.root,'references',d.lut);
 }
 for(const [id,t] of Object.entries(e.corrections||{}))check(p.words.some(w=>w.id===id)&&typeof t==='string'&&t.length>0&&t.length<=80,'Invalid correction.');
 check(Array.isArray(e.notes)&&e.notes.every(n=>typeof n.text==='string'&&n.text.length<=1200&&Number.isFinite(n.source)&&n.source>=0&&n.source<=p.cfg.duration&&typeof n.beat==='string'),'Invalid note.');
 if(e.overlays!==undefined){
  check(Array.isArray(e.overlays)&&e.overlays.length<=100,'Invalid overlays list.');
  const oids=new Set();
  for(const o of e.overlays){
   check(o&&typeof o==='object'&&typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(o.id)&&!(o.id in Object.prototype)&&!oids.has(o.id),'Invalid overlay ID.');
   oids.add(o.id);
   asset(p.root,'B-roll',o.asset);
   check(Number.isFinite(o.start)&&Number.isFinite(o.end)&&o.start>=0&&o.end>o.start&&o.end<=86400,'Invalid overlay timing.');
   if(o.offset!==undefined)check(Number.isFinite(o.offset)&&o.offset>=0&&o.offset<86400,'Invalid overlay offset.');
   if(o.mode!==undefined)check(overlayModes.includes(o.mode),'Invalid overlay mode.');
   for(const k of ['x','y'])if(o[k]!==undefined)check(Number.isFinite(o[k])&&o[k]>=0&&o[k]<=1,'Invalid overlay position.');
   for(const k of ['width','height'])if(o[k]!==undefined)check(Number.isFinite(o[k])&&o[k]>0.02&&o[k]<=1,'Invalid overlay size.');
   if(o.opacity!==undefined)check(Number.isFinite(o.opacity)&&o.opacity>=0.05&&o.opacity<=1,'Invalid overlay opacity.');
  }
 }
 if(e.audioTracks!==undefined){
  check(Array.isArray(e.audioTracks)&&e.audioTracks.length<=100,'Invalid audioTracks list.');
  const aids=new Set();
  for(const a of e.audioTracks){
   check(a&&typeof a==='object'&&typeof a.id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(a.id)&&!(a.id in Object.prototype)&&!aids.has(a.id),'Invalid audio track ID.');
   aids.add(a.id);
   audioAsset(p.root,a.asset);
   check(Number.isFinite(a.at)&&a.at>=0&&a.at<=86400,'Invalid audio track timeline position.');
   if(a.start!==undefined)check(Number.isFinite(a.start)&&a.start>=0,'Invalid audio track start.');
   if(a.end!==undefined)check(Number.isFinite(a.end)&&a.end>(a.start??0),'Invalid audio track end.');
   if(a.gainDb!==undefined)check(Number.isFinite(a.gainDb)&&a.gainDb>=-40&&a.gainDb<=12,'Invalid audio track gainDb.');
   if(a.duck!==undefined)check(typeof a.duck==='boolean','Invalid audio track duck flag.');
   if(a.cue!==undefined)check(typeof a.cue==='string'&&a.cue.trim()&&a.cue.length<=200&&!/[\u0000-\u001f]/.test(a.cue),'Invalid audio track cue.');
  }
 }
}
export function commit(p,e){
 check(read(p.editPath).revision===p.edit.revision,'Stale revision: another session edited this project. Reload to get latest changes.');
 validate(e,p);
 write(p.f('history',String(p.edit.revision).padStart(5,'0')+'.json'),p.edit);
 e.revision=p.edit.revision+1;
 // Who made this version, for the history the person sees.
 e.saved={by:p.by||'agent',at:new Date().toISOString()};
 write(p.editPath,e);
 const next={...p,edit:e};refresh(next);return next;
}
export function prepare(p,data){
 check(data.revision===p.edit.revision,'Stale revision. Reload the project.');
 const e=structuredClone(p.edit);
 for(const k of ['clips','style','notes','designs','corrections','brand','score','mix','overlays','audioTracks'])if(data[k]!==undefined)e[k]=data[k];
 validate(e,p);
 const g=gates(p,e);
 if(!g.cut)delete e.approvals.cut;
 if(!g.board){delete e.approvals.board;delete e.render;delete e.approvals.final}
 if(hash(e.notes)!==hash(p.edit.notes))delete e.approvals.final;
 return e;
}
export function update(p,data){return commit(p,prepare(p,data))}
const pastFile=(p,n)=>p.f('history',String(n).padStart(5,'0')+'.json');
/** Brings an earlier version back as a new revision. What came after it stays in the history. */
export function restore(p,number,revision){
 check(Number.isSafeInteger(number)&&number>0&&number<p.edit.revision&&fs.existsSync(pastFile(p,number)),'This version is not in the history.');
 const old=read(pastFile(p,number));
 return update(p,{...old,mix:old.mix??null,brand:old.brand??null,score:old.score??null,corrections:old.corrections??{},overlays:old.overlays??[],audioTracks:old.audioTracks??[],revision});
}
/** What one version changed compared with the one before it, as counts the app can put into words. */
export function difference(a,b){
 const same=(x,y)=>hash(x??null)===hash(y??null),out=[],add=(what,n=1)=>{if(n)out.push({what,n})};
 const was=new Map(a.clips.map(c=>[c.id,c])),now=new Map(b.clips.map(c=>[c.id,c]));
 add('take',same(a.take,b.take)?0:1);
 add('shots-added',b.clips.filter(c=>!was.has(c.id)).length);add('shots-removed',a.clips.filter(c=>!now.has(c.id)).length);
 add('shots-trimmed',b.clips.filter(c=>was.has(c.id)&&!same([was.get(c.id).start,was.get(c.id).end],[c.start,c.end])).length);
 const order=(l,o)=>l.filter(c=>o.has(c.id)).map(c=>c.id);
 add('shots-moved',same(order(a.clips,now),order(b.clips,was))?0:1);
 const designs=[...new Set([...Object.keys(a.designs||{}),...Object.keys(b.designs||{})])].filter(k=>now.has(k)&&!same(a.designs?.[k],b.designs?.[k]));
 const title=k=>!same(a.designs?.[k]?.title,b.designs?.[k]?.title);
 add('titles',designs.filter(title).length);add('looks',designs.filter(k=>!title(k)).length);
 add('style',same(a.style,b.style)&&same(a.brand,b.brand)?0:1);add('mix',same(a.mix,b.mix)?0:1);add('music',same(a.score,b.score)?0:1);
 add('corrections',same(a.corrections||{},b.corrections||{})?0:1);add('notes',same(a.notes||[],b.notes||[])?0:1);
 for(const [k,what] of [['audioTracks','sounds'],['overlays','layers']]){
  const x=new Map((a[k]||[]).map(i=>[i.id,i])),y=new Map((b[k]||[]).map(i=>[i.id,i]));
  add(what,[...new Set([...x.keys(),...y.keys()])].filter(i=>!same(x.get(i),y.get(i))).length);
 }
 for(const s of ['cut','board','final'])add('approved-'+s,b.approvals?.[s]&&!same(a.approvals?.[s],b.approvals[s])?1:0);
 add('rendered',b.render&&!same(a.render?.sha,b.render.sha)?1:0);
 return out;
}
/** The versions of a film, newest first. */
export function versions(p,{before=p.edit.revision+1,limit=40}={}){
 check(Number.isSafeInteger(before)&&before>0&&Number.isSafeInteger(limit)&&limit>0&&limit<=200,'Invalid page of the history.');
 const load=n=>{if(n===p.edit.revision)return p.edit;try{return read(pastFile(p,n))}catch{return null}},items=[];
 // Versions from before Nooncut noted the time: one was finished when the version before it went into the history.
 const time=(n,x)=>{try{return x.saved?.at||new Date(n>1?fs.statSync(pastFile(p,n-1)).mtimeMs:fs.statSync(p.f('project.json')).mtimeMs).toISOString()}catch{return null}};
 let n=Math.min(before-1,p.edit.revision),x=load(n);
 for(;n>0&&items.length<limit;n--){
  const older=n>1?load(n-1):null;
  if(x)items.push({revision:n,current:n===p.edit.revision,at:time(n,x),by:x.saved?.by||null,shots:x.clips.length,seconds:filmSeconds(p,x),changes:older?difference(older,x):[],first:n===1});
  x=older;
 }
 return {items,more:n>0&&fs.existsSync(pastFile(p,n))?n+1:null};
}
export function approve(p,stage,revision,opt={}){
 check(revision===p.edit.revision,'Stale revision.');
 check(['cut','board','final','all'].includes(stage),'Invalid approval stage.');
 const e=structuredClone(p.edit),h=fingerprints(p),g=gates(p),now=new Date().toISOString();
 if(stage==='all'){
  if(opt.strictCopy)requireCopy(boardCopy(board(p),p.cfg.profile));
  const list=board(p);
  check(!list.some(b=>b.missing),'Missing B-roll media.');
  check(!list.some(b=>b.missingLut),'Missing 3D LUT file in references/.');
  check(!(e.overlays||[]).some(o=>!fs.existsSync(asset(p.root,'B-roll',o.asset))),'Missing overlay media in B-roll/.');
  check(!(e.audioTracks||[]).some(a=>!fs.existsSync(audioAsset(p.root,a.asset))),'Missing audio track file in references/.');
  e.approvals.cut={hash:h.cut,when:now,revision};
  e.approvals.board={hash:h.board,when:now,revision};
  return commit(p,e);
 }
 check(stage==='cut'||g.cut,'Approve cut first.');
 if(stage==='board'&&opt.strictCopy)requireCopy(boardCopy(board(p),p.cfg.profile));
 if(stage==='board'){
  const list=board(p);
  check(!list.some(b=>b.missing),'Missing B-roll media.');
  check(!list.some(b=>b.missingLut),'Missing 3D LUT file in references/.');
  check(!(e.overlays||[]).some(o=>!fs.existsSync(asset(p.root,'B-roll',o.asset))),'Missing overlay media in B-roll/.');
  check(!(e.audioTracks||[]).some(a=>!fs.existsSync(audioAsset(p.root,a.asset))),'Missing audio track file in references/.');
 }
 if(stage==='final'){
  check(g.render,'Render this revision first.');
  check(digest(p.f('exports','review-'+e.render.key+'.mp4'))===e.render.sha,'Review video changed since render.');
 }
 e.approvals[stage]={hash:stage==='final'?e.render.sha:h[stage],when:now,revision};
 return commit(p,e);
}
export function summary(p){
 const beats=board(p);
 return {project:p.root,revision:p.edit.revision,source:p.cfg.duration,seconds:sec(outputTimes(beats,p.cfg.fps).frames/p.cfg.fps),words:p.words.length,beats:beats.map(b=>b.id),gates:gates(p),notes:p.edit.notes.length};
}
