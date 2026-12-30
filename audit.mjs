import {lang} from './language.mjs';
import fs from 'node:fs';
import {asset,read,board,outputBoard,gates,media,digest,hash,check,sec,video,input} from './core.mjs';
import {report,meter,isHDR} from './finish.mjs';
import {phrases} from './motion.mjs';
import {preview} from './preview.mjs';
import {dimensions} from './layouts.mjs';
export function stageFile(p,stage){
 check(['source','rough','review'].includes(stage),'Usa source, rough ou review.');
 if(stage==='source')return p.raw;
 if(stage==='review'){
  check(gates(p).render,'É preciso renderizar esta revisão.');
  const file=p.f('exports','review-'+p.edit.render.key+'.mp4');
  check(digest(file)===p.edit.render.sha,'O vídeo de revisão mudou.');
  return file;
 }
 const file=p.f('exports','rough.mp4');
 check(fs.existsSync(file),'Executa rough primeiro.');
 const qa=read(p.f('exports','rough.qa.json')),cuts=board(p);
 check(qa.sha===digest(file)&&cuts.length===qa.joins.length&&cuts.every((b,i)=>b.start===qa.joins[i].source&&b.frames===qa.joins[i].frames),'Corte alterado. Executa rough novamente.');
 return file;
}
export async function frame(p,opt){
 if(opt.asset){
  check(!opt.beat&&!opt.stage&&!opt.target,'Para examinar B-roll indica apenas asset e at.');
  const source=asset(p.root,'B-roll',opt.asset),time=Number(opt.at??0);
  const picture=/\.(png|webp|jpe?g)$/i.test(opt.asset);
  check(Number.isFinite(time)&&time>=0&&(picture?time===0:time<+media(source).format.duration),'Posição fora do plano.');
  const file=p.f('cache','asset-'+hash([opt.asset,time,fs.statSync(source).mtimeMs]).slice(0,20)+'.jpg');
  if(!fs.existsSync(file)||!fs.statSync(file).size){
   video([...(picture?[]:['-ss',time]),...input(source),'-frames:v',1,'-vf','scale=960:960:force_original_aspect_ratio=decrease','-q:v',2,file]);
  }
  check(fs.existsSync(file)&&fs.statSync(file).size>0,'Sem fotograma neste tempo.');
  return {file,asset:opt.asset,time,kind:'B-roll'};
 }
 if(opt.beat){
  check(opt.at==null&&!opt.stage,'Para o storyboard usa beat e target, sem tempo nem stage.');
  const target=opt.target||p.cfg.target|| (p.cfg.height>p.cfg.width?'instagram-reels':p.cfg.height===p.cfg.width?'instagram-square':'youtube');
  const r=await preview(p,target,opt.beat);
  return {...r,target,beat:opt.beat,kind:'storyboard',file:p.f('cache',r.filename)};
 }
 check(!opt.target&&opt.at!=null,'Usa --beat ID ou --stage source|rough|review --at SEGUNDOS.');
 const stage=opt.stage||'source',source=stageFile(p,stage),t=Number(opt.at);
 const meta=media(source),v=meta.streams.find(s=>s.codec_type==='video');
 const duration=Number(v.duration||meta.format.duration);
 check(Number.isFinite(t)&&t>=0&&t<duration,'Tempo fora do vídeo.');
 const [n,d]=String(v.avg_frame_rate).split('/').map(Number);
 const time=Math.min(t,Math.max(0,duration-(d/n||.04)));
 const file=p.f('cache','inspect-'+hash([stage,time,p.edit.revision]).slice(0,20)+'.jpg');
 if(!fs.existsSync(file)||!fs.statSync(file).size){
  video(['-ss',time,...input(source),'-frames:v',1,'-vf','scale=960:960:force_original_aspect_ratio=decrease','-q:v',2,file]);
 }
 check(fs.existsSync(file)&&fs.statSync(file).size>0,'Sem fotograma nesse tempo.');
 return {kind:stage,time,file};
}
export function audit(p,stage='source'){
 const file=stageFile(p,stage);
 const m=media(file),v=m.streams.find(s=>s.codec_type==='video'),a=m.streams.find(s=>s.codec_type==='audio');
 const [width,height]=dimensions(v),seconds=+v.duration||+m.format.duration;
 const audio=a?meter(file):null;
 const driftMs=a&&Number.isFinite(+a.duration)&&Number.isFinite(+v.duration)?sec(Math.abs(+v.duration- +a.duration)*1000):null;
 const log=report([...input(file),'-map','0:v:0','-vf','scale=480:-2,blackdetect=d=0.3:pix_th=0.08,freezedetect=n=-52dB:d=1.2,fps=1,format=yuv420p,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG',...(a?['-map','0:a:0','-af','silencedetect=n=-43dB:d=0.8']:[])]);
 const levels=[...log.matchAll(/lavfi\.signalstats\.YAVG=([0-9.]+)/g)].map(x=>Number(x[1]));
 const luma=levels.length?{metric:'YAVG 8-bit, 1 fps',samples:levels.length,min:sec(levels.reduce((a,b)=>Math.min(a,b))),mean:sec(levels.reduce((a,b)=>a+b,0)/levels.length),max:sec(levels.reduce((a,b)=>Math.max(a,b)))}:null;
 const warnings=[],add=(code,time,detail)=>{if(warnings.length<300)warnings.push({code,time,detail})};
 for(const [key,code] of [['black_start','DARK'],['freeze_start','STILL'],['silence_start','QUIET']]){
  for(const x of log.matchAll(new RegExp(key+'[:= ]+([0-9.]+)','g')))add(code,sec(+x[1]),'Inspect in context');
 }
 if(!a||audio.lufs===null)add('NO_MEASURABLE_AUDIO',0,'No measurable programme loudness');
 if(audio?.truePeakDb!=null&&audio.truePeakDb> -1)add('PEAK_HEADROOM',0,audio.truePeakDb);
 if(stage==='review'&&p.edit.mix?.lufs!=null&&audio?.lufs!=null&&Math.abs(audio.lufs-p.edit.mix.lufs)>1)add('LOUDNESS_TARGET',0,audio.lufs);
 if(isHDR(v))add('HDR',0,'Review colour management before SDR output');
 if(driftMs>Math.max(46,1000/p.cfg.fps))add('AV_DURATION',0,driftMs);
 const beats=stage==='review'?outputBoard(p):board(p),opening=stage==='source'?p.words:beats.flatMap(b=>b.words.map(w=>({...w,start:sec(b.at+Math.max(0,w.start-b.start)/(b.speed||1))})));
 if(opening.length&&opening[0].start>1.2)add('LATE_SPEECH',0,opening[0].start);
 const captions=[];
 if(stage!=='source')for(const b of beats){
  if(p.words.some(w=>[b.start,b.end].some(t=>t>w.start+.04&&t<w.end-.04)))add('WORD_BOUNDARY',sec(b.at),b.id);
  if(stage==='review'&&!b.captions)continue;
  for(const c of phrases(b,p.cfg.fps)){
   const cps=sec(lang.length(c.text)*1000/(c.endMs-c.startMs));
   const at=sec(b.at+c.startMs/1000);
   captions.push(cps);
   if(cps>22||c.endMs-c.startMs<300)add('FAST_CAPTION',at,{beat:b.id,cps,text:c.text});
  }
 }
 return {revision:p.edit.revision,stage,file,seconds,video:{width,height,luma,codec:v.codec_name,fps:v.avg_frame_rate,transfer:v.color_transfer||'unknown',space:v.color_space||'unknown',hdr:isHDR(v)},driftMs,audio,
  opening:lang.words(opening.filter(w=>w.start<3)),captions:{count:captions.length,maxCps:captions.reduce((n,x)=>Math.max(n,x),0)},warnings,limit:300,
  note:'Os avisos são pistas para revisão. Confirma imagem, voz, pausas, cor e sincronismo labial no vídeo.'};
}
