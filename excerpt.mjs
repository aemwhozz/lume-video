import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {input,run,probe,video,media,check,read,sec,open,mkdir,renameSafe,codecSpec} from './core.mjs';
import {scoped} from './privacy.mjs';
import {inventory,isCollection,original} from './inbox.mjs';

export function time(value){
 if(typeof value==='number'&&Number.isFinite(value)&&value>=0)return value;
 check(typeof value==='string'&&/^(?:\d+:)?(?:[0-5]?\d:)?\d+(?:[.,]\d{1,9})?$/.test(value),'Indica segundos ou HH:MM:SS.mmm.');
 const parts=value.replace(',','.').split(':').map(Number);
 check(parts.every((n,i)=>Number.isFinite(n)&&(!i||n<60)),'Minutos ou segundos inválidos.');
 return parts.reduce((x,n)=>x*60+n,0);
}
function number(v,min,max){
 const n=Number(v);
 check((typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))&&Number.isSafeInteger(n)&&n>=min&&n<=max,'Usa um número inteiro de '+min+' a '+max+'.');
 return n;
}
function material(root,opt,text=false){
 check(typeof root==='string'&&root,'Indica o vídeo local ou a coleção.');
 root=path.resolve(root);
 let file=root,words=[],folder=path.dirname(root);
 if(fs.statSync(root).isDirectory()){
  folder=scoped(root,'exports');
  if(isCollection(root)){
   const inv=inventory(root),item=inv.items.find(i=>i.id===opt.asset&&!i.removed&&i.kind==='video');
   check(item,'Escolhe um vídeo ativo com --asset ID.');
   if(opt.revision!==undefined)check(opt.revision===inv.revision,'A seleção mudou. Atualiza o projeto.');
   file=original(root,item.id);
   if(text&&item.transcript)words=read(item.transcript).words;
  }else{
   check(!opt.asset,'Indica a coleção a que o ID pertence.');
   const p=open(root);file=p.raw;
   if(text)words=p.words.map(w=>({...w,text:p.edit.corrections?.[w.id]??w.text}));
  }
 }else check(!opt.asset&&fs.statSync(scoped(folder,path.basename(file))).isFile(),'Indica um vídeo local.');
 const info=media(file),v=info.streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic);
 const duration=Number(v?.duration)||Number(info.format.duration);
 check(v&&Number.isFinite(duration)&&duration>0,'Escolhe uma gravação com imagem e duração conhecida.');
 return {file,words,folder,duration,stream:v.index,hasAudio:info.streams.some(s=>s.codec_type==='audio'),offset:Number(v.start_time||0)-Number(info.format.start_time||0)};
}
// Use decoded presentation order, including B-frames and variable frame rates.
function frameRange(m,opt){
 const first=number(opt['from-frame'],0,Number.MAX_SAFE_INTEGER),last=number(opt['to-frame'],first+1,Number.MAX_SAFE_INTEGER);
 const rows=run(probe,['-v','error','-select_streams',m.stream,'-show_frames','-show_entries','frame=best_effort_timestamp_time:frame_side_data=','-of','default=nw=1',...input(m.file)]).split(/\r?\n/).filter(s=>s.startsWith('best_effort_timestamp_time=')).map(s=>Number(s.split('=')[1]));
 check(rows.every(Number.isFinite),'Faltam tempos dos fotogramas. Seleciona por segundos.');
 check(last<=rows.length,'O intervalo ultrapassa os fotogramas do vídeo.');
 const from=rows[first]-rows[0],to=last===rows.length?m.duration:rows[last]-rows[0];
 return {from,to,first,last};
}
export function windowOf(m,opt){
 const byFrame=opt['from-frame']!==undefined||opt['to-frame']!==undefined;
 check(!byFrame||[opt.start,opt.end,opt.duration].every(v=>v===undefined),'Escolhe tempos ou fotogramas.');
 check(opt.end===undefined||opt.duration===undefined,'Escolhe fim ou duração.');
 const range=byFrame?frameRange(m,opt):{from:time(opt.start??0)};
 if(!byFrame)range.to=opt.duration===undefined?time(opt.end??m.duration):range.from+time(opt.duration);
 check(range.from>=0&&range.to>range.from&&range.from<m.duration&&range.to<=m.duration+.00051,'O intervalo deve caber no vídeo, com fim depois do início.');
 range.to=Math.min(m.duration,range.to);
 return {...range,seconds:range.to-range.from};
}
const fixed=t=>t.toFixed(9);
export function excerpt(root,opt={}){
 const m=material(root,opt),r=windowOf(m,opt),format=opt.format??'mp4';
 check(['mp4','gif'].includes(format),'Usa mp4 ou gif.');
 const gif=format==='gif',audio=!gif&&!opt.silent&&m.hasAudio;
 const width=gif?number(opt.width??540,64,1600):null,fps=gif?number(opt.fps??20,1,50):null;
 check(gif||opt.fps===undefined&&opt.width===undefined,'Usa --fps e --width apenas para GIF.');
 if(gif)check(r.seconds<=60.000001,'Escolhe até 60 s por GIF.');
 if(!opt.output)mkdir(m.folder);
 const dest=opt.output?path.resolve(opt.output):path.join(m.folder,'nooncut-'+randomUUID()+'.'+format);
 const dir=path.dirname(dest);
 check(path.extname(dest).toLowerCase()==='.'+format&&fs.statSync(dir).isDirectory()&&!fs.existsSync(scoped(dir,path.basename(dest))),'Escolhe um nome novo com extensão .'+format+' numa pasta existente.');
 const tmp=scoped(dir,'.lume-'+randomUUID()+'.'+format),pal=scoped(dir,'.lume-'+randomUUID()+'.png');
 const exact=r.first!==undefined;
 const seek=Math.max(0,r.from+m.offset),end=Math.max(0,r.to+m.offset);
 const source=exact?['-t',fixed(end+1),...input(m.file)]:['-ss',fixed(seek),'-t',fixed(r.seconds),...input(m.file)];
 const trim=exact?'trim=start_frame='+r.first+':end_frame='+r.last:'trim=duration='+fixed(r.seconds);
 const vf=trim+',setpts=PTS-STARTPTS';
 try{
  if(gif){
   // Two passes keep palette generation independent of clip length in memory.
   const filter=vf+',fps='+fps+':round=near:eof_action=pass,scale='+width+':-1:flags=lanczos,setsar=1';
   video([...source,'-map','0:'+m.stream,'-an','-vf',filter+',palettegen=stats_mode=full:reserve_transparent=0','-frames:v',1,'-update',1,pal]);
   check(fs.existsSync(pal),'Sem fotogramas para o GIF. Aumenta o intervalo.');
   video([...source,...input(pal),'-filter_complex','[0:'+m.stream+']'+filter+'[rgb];[rgb][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[out]','-map','[out]','-an','-map_metadata','-1','-loop','0',tmp]);
  }else if(opt.fast&&!exact){
   video(['-ss',fixed(seek),'-t',fixed(r.seconds),...input(m.file),'-map','0:'+m.stream,...(audio?['-map','0:a:0']:['-an']),'-c','copy','-avoid_negative_ts','make_zero','-map_metadata','-1','-map_chapters','-1','-movflags','+faststart',tmp]);
  }else{
   const af=exact?'aresample=async=1:first_pts=0,atrim=start='+fixed(seek)+':end='+fixed(end)+',asetpts=PTS-STARTPTS':'aresample=async=1:first_pts=0,atrim=duration='+fixed(r.seconds)+',asetpts=PTS-STARTPTS';
   const cs=codecSpec('clip');
   video([...cs.hwIn,...source,'-map','0:'+m.stream,'-vf',vf+',pad=ceil(iw/2)*2:ceil(ih/2)*2'+(cs.hwVf||',format=yuv420p'),'-fps_mode','passthrough',...cs.codec,
    ...(audio?['-map','0:a:0','-af',af,'-c:a','aac','-b:a','256k']:['-an']),'-map_metadata','-1','-map_chapters','-1','-movflags','+faststart',tmp]);
  }
  const info=gif?JSON.parse(run(probe,['-v','error','-protocol_whitelist','file','-format_whitelist','gif','-show_streams','-show_format','-of','json',tmp])):media(tmp);
  const v=info.streams.find(s=>s.codec_type==='video');
  check(v&&Number(v.nb_frames)>0,'O intervalo não tem fotogramas.');
  if(exact&&!gif)check(+v.nb_frames===r.last-r.first,'A contagem de fotogramas mudou.');
  const sound=info.streams.find(s=>s.codec_type==='audio');
  if(exact&&audio&&sound&&Number.isFinite(+sound.duration))check(Math.abs(+sound.duration-r.seconds)<.055,'O som não cobre o intervalo pedido. Revê o áudio ou exporta em silêncio.');
  renameSafe(tmp,dest);
  return {file:dest,format,start:r.from,end:r.to,frames:+v.nb_frames,width:v.width,height:v.height,seconds:+info.format.duration,audio:info.streams.some(s=>s.codec_type==='audio'),bytes:fs.statSync(dest).size};
 }finally{
  for(const f of [tmp,pal])if(fs.existsSync(f))fs.unlinkSync(f);
 }
}
// Scores locate changes for review. They are not judgements about meaning.
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu,'');
export function phrases(words,query=''){
 const out=[],target=norm(query);
 if(query)check(target.length>0,'Procura uma palavra ou frase.');
 const span=(i,j)=>({start:words[i].start,end:words[j].end,text:words.slice(i,j+1).map(w=>w.text).join(' ').replace(/\s+([!?,.;])/g,'$1').trim()});
 if(target){
  for(let i=0;i<words.length;i++){
   let s='';
   for(let j=i;j<words.length&&j<i+120&&s.length<target.length;j++){
    if(j>i&&words[j].start-words[j-1].end>1.5)break;
    s+=norm(words[j].text);
    if(!target.startsWith(s))break;
    if(s===target){out.push(span(i,j));break}
   }
  }
 }else{
  let begin=0;
  for(let i=0;i<words.length;i++){
   if(i===words.length-1||words[i+1].start-words[i].end>.6||/[.!?。！？؟]$/u.test(words[i].text)||i-begin>=35){
    out.push(span(begin,i));begin=i+1;
   }
  }
 }
 return out;
}
export function moments(root,opt={}){
 const m=material(root,opt,!opt.withoutText),limit=number(opt.limit??4,1,20),query=opt.query?.trim()||'';
 const length=Math.min(time(opt.duration??Math.min(5,m.duration/3)),m.duration);
 check(length>0&&query.length<=300,'Confirma a duração ou o texto.');
 const words=m.words.filter(w=>typeof w.text==='string'&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.end<=m.duration+.01&&w.end>w.start);
 const sentences=phrases(words,query),note='Tempos na origem. Revê imagem e contexto antes de escolher um excerto.';
 if(query){
  check(words.length,'Transcreve primeiro o vídeo no projeto ou com nooncut listen.');
  return {method:'transcript',seconds:m.duration,note,candidates:sentences.slice(0,limit).map(s=>({...s,at:s.start,reasons:['phrase']}))};
 }
 const hz=Math.min(6,36000/m.duration),size=48*27,signals=[];
 const frames=video([...input(m.file),'-map','0:'+m.stream,'-an','-filter_threads','2','-vf','fps='+hz+':eof_action=pass,scale=48:27:flags=area,format=gray','-frames:v',36000,'-f','rawvideo','pipe:1'],undefined,true);
 const pcm=m.hasAudio?video([...input(m.file),'-vn','-map','0:a:0','-af','aresample=async=1:first_pts=0','-ac',1,'-ar',1000,'-f','s16le','pipe:1'],undefined,true):null;
 let previous=0;
 for(let i=0;i<frames.length/size;i++){
  let delta=0,power=0;
  if(i)for(let j=i*size;j<(i+1)*size;j++)delta+=Math.abs(frames[j]-frames[j-size]);
  const sample=Math.floor(i*1000/hz),until=Math.min((pcm?.length||0)/2,Math.floor((i+1)*1000/hz));
  if(pcm)for(let j=sample;j<until;j++)power+=pcm.readInt16LE(j*2)**2;
  const rms=Math.sqrt(power/Math.max(1,until-sample))/32768;
  signals.push({at:i/hz,motion:delta/size,attack:Math.max(0,rms-previous)});previous=rms;
 }
 const motion=Math.max(6,...signals.map(s=>s.motion)),attack=Math.max(.025,...signals.map(s=>s.attack));
 const pool=signals.map(s=>{
  const start=Math.max(0,Math.min(m.duration-length,s.at-length*.4)),end=start+length;
  return {start,end,at:s.at,reasons:[...(s.motion>1?['visual_change']:[]),...(s.attack>.005?['sound_attack']:[])],rank:s.motion/motion+.7*s.attack/attack};
 }).filter(x=>x.reasons.length);
 for(const s of sentences){
  if(s.end-s.start>Math.max(2,length*1.75)||s.end-s.start<.3)continue;
  const cues=[...( /[?？؟]/u.test(s.text)?['question']:[]),...(/\p{N}/u.test(s.text)?['number']:[])];
  pool.push({...s,at:s.start,reasons:['speech',...cues],rank:.45+.4*cues.length+.2*Math.min(1,(s.end-s.start)/length)});
 }
 const candidates=[];
 for(const s of pool.sort((a,b)=>b.rank-a.rank||a.at-b.at)){
  let {start,end}=s;
  if(!s.text&&words.length){
   start=words.find(w=>w.start<start&&w.end>start)?.start??start;
   end=words.find(w=>w.start<end&&w.end>end)?.end??end;
  }
  start=sec(start);end=sec(Math.min(end,m.duration));
  if(end<=start||candidates.some(c=>Math.min(c.end,end)-Math.max(c.start,start)>.15*Math.min(c.end-c.start,end-start)))continue;
  candidates.push({start,end,at:sec(s.at),reasons:s.reasons,...(s.text?{text:s.text}:{})});
  if(candidates.length>=limit)break;
 }
 return {method:'sampled',seconds:m.duration,samplesPerSecond:hz,audio:m.hasAudio,transcript:!!words.length,note,candidates};
}
