import fs from 'node:fs';
import {gradeFilter,isHDR,mixdown,meter} from './finish.mjs';
import path from 'node:path';
import {app,video,videoAsync,media,mediaAsync,hash,write,read,sec,digest,fastDigest,renameSafe,check,board,gates,commit,asset,mkdir,input,fingerprints,validate,mapPool,workerCount,defaultThreads,codecArgs} from './core.mjs';
import {phrases,props,needsBrowserOverlay,overlayAsync} from './motion.mjs';
import {buildAss,assFilter} from './ass.mjs';
import {layoutGraph,primaryLayout} from './layouts.mjs';

const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
const fontsDir=path.join(app,'typefaces');

async function shotAsync(p,b,dir,engine,master=false,threads=4){
 const {fps,width:w,height:h,sound}=p.cfg,duration=b.frames/fps,count=b.frames*48000/fps;
 const clip=path.join(dir,master?'image.mov':'image.mp4'),wav=path.join(dir,'sound.wav');
 const x=engine!=='rough'?props(p,b):null;
 const useBrowser=Boolean(x&&needsBrowserOverlay(x));
 const useAss=Boolean(x&&!useBrowser&&x.captions.length&&!x.font);
 const graphic=useBrowser?await overlayAsync(p,b,dir,engine,x):(x&&!useAss&&x.captions.length?await overlayAsync(p,b,dir,engine,x):false);
 let assFile=null;
 if(useAss){
  assFile=path.join(dir,'captions.ass');
  write(assFile,buildAss(x));
 }
 const file=engine!=='rough'&&b.asset?asset(p.root,'B-roll',b.asset):null;
 const still=file&&/\.(jpg|jpeg|png|webp)$/i.test(file);
 const args=still?['-loop','1','-framerate',fps,...input(file)]:['-ss',file?b.offset:b.start,...input(file||p.raw)];
 if(file&&!still){
  const bInfo=await mediaAsync(file);
  check(Number(bInfo.format.duration)+1/fps>=b.offset+duration,'O plano '+b.asset+' é curto para '+b.id+'. Seleciona outro excerto.');
 }
 const effect=engine==='rough'?'natural':b.effect;
 const zoom=effect==='aproximar'||effect==='afastar'||effect==='zoom-in'||effect==='zoom-out';
 const zoomIn=effect==='aproximar'||effect==='zoom-in';
 const ratio=zoomIn?'1+0.082*on/'+b.frames:'1.082-0.082*on/'+b.frames;
 const fit=p.cfg.layout?layoutGraph(w,h,b.focal):
  file?'scale='+w+':'+h+':force_original_aspect_ratio=increase,crop='+w+':'+h:
  'scale='+w+':'+h+':force_original_aspect_ratio=decrease:force_divisible_by=2,pad='+w+':'+h+':(ow-iw)/2:(oh-ih)/2:color=0x121212';
 const fx=zoom?",scale=iw*2:ih*2,zoompan=z='"+ratio+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s="+w+'x'+h+':fps='+fps:
  effect==='mono'?',hue=s=0':(effect==='contraste'||effect==='contrast')?',eq=contrast=1.09:saturation=1.06':'';
 const grade=engine==='rough'?'':gradeFilter(b);
 if(grade){
  const srcInfo=await mediaAsync(file||p.raw);
  check(!isHDR(srcInfo.streams.find(s=>s.codec_type==='video')),'Converte o plano HDR para SDR antes de aplicar a cor.');
 }
 const subFilter=assFile?','+assFilter(assFile,fs.existsSync(fontsDir)?fontsDir:null):'';
 const base='[0:v]fps='+fps+','+fit+',setsar=1'+fx+grade+',tpad=stop_mode=clone:stop_duration='+duration+',trim=end_frame='+b.frames+',setpts=PTS-STARTPTS'+subFilter;
 let nextInput=1;
 let overlayIdx=-1;
 if(graphic){args.push(...input(path.join(dir,'overlay.mov')));overlayIdx=nextInput++}
 let audioInputRef='0:a:0';
 if(!sound){
  args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
  audioInputRef=`${nextInput++}:a:0`;
 }else if(file){
  args.push('-ss',b.start,...input(p.raw));
  audioInputRef=`${nextInput++}:a:0`;
 }
 const vGraph=base+(graphic?`[bg];[bg][${overlayIdx}:v]overlay=0:0:format=`+(master?'yuv422p10':'auto')+':eof_action=pass':'')+',format='+(master?'yuv422p10le':'yuv420p')+'[shot]';
 const aGraph=`[${audioInputRef}]aresample=48000:async=1:first_pts=0,`+(engine!=='rough'&&b.gainDb?'volume='+b.gainDb+'dB,alimiter=limit=0.96:level=0:latency=1,':'')+'apad=whole_len='+count+',atrim=end_sample='+count+',asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st='+Math.max(0,duration-.006)+':d=0.006[aud]';
 const codec=master?['-c:v','prores_ks','-profile:v','3','-threads',String(threads)]:codecArgs(engine==='rough'?'rough':'review',{threads});
 // Single FFmpeg invocation encodes both video and audio for this beat.
 await videoAsync([
  ...args,
  '-filter_complex',vGraph+';'+aGraph,
  '-map','[shot]','-frames:v',b.frames,'-an',...codec,'-video_track_timescale',60000,clip,
  '-map','[aud]','-vn','-ac',2,'-ar',48000,'-c:a',master?'pcm_s24le':'pcm_s16le',wav
 ]);
 if(graphic&&fs.existsSync(path.join(dir,'overlay.mov')))fs.unlinkSync(path.join(dir,'overlay.mov'));
 if(assFile&&fs.existsSync(assFile))fs.unlinkSync(assFile);
 const [vInfo,aInfo]=await Promise.all([mediaAsync(clip),mediaAsync(wav)]);
 const v=vInfo.streams[0],a=aInfo.streams[0];
 check(+v.nb_frames===b.frames&&+a.duration_ts===count,'Duração inesperada em '+b.id);
 const proof={id:b.id,frames:+v.nb_frames,samples:+a.duration_ts,videoSHA:fastDigest(clip),audioSHA:fastDigest(wav)};
 write(path.join(dir,'proof.json'),proof);return proof;
}
function cached(dir,master){
 try{const r=read(path.join(dir,'proof.json'));return r.videoSHA===fastDigest(path.join(dir,master?'image.mov':'image.mp4'))&&r.audioSHA===fastDigest(path.join(dir,'sound.wav'))?r:null}catch{return null}
}
export async function render(p,engine='hyperframes',master=false,layout=null,opt={}){
 validate(p.edit,p); const rough=engine==='rough';
 check(['hyperframes','remotion','rough'].includes(engine),'Motor inválido');
 check(rough||gates(p).board,'É preciso aprovar o corte e o storyboard desta versão.');
 check(fastDigest(p.raw)===p.cfg.sha,'A cópia do original mudou');
 const boardHash=fingerprints(p).board;
 const main=layout?null:primaryLayout(p);
 if(main){
  check(rough||!main.skip,main.skip);
  const {shots,...canvas}=main.layout;
  p={...p,cfg:{...p.cfg,layout:canvas}};
 }
 if(layout){
  check(!rough&&!master&&gates(p).final,'Aprova a montagem antes das variantes sociais.');
  p={...p,cfg:{...p.cfg,width:layout.width,height:layout.height,layout}};
 }
 const beats=board(p).map(b=>layout||main?{...b,...(layout||main.layout).shots[b.id]}:b),fps=p.cfg.fps;
 if(layout){const {shots,...common}=layout;p.cfg.layout=common}
 const version=hash([master,...['core.mjs','hwaccel.mjs','ass.mjs','language.mjs','typefaces/world.json','typefaces/coverage.json','typefaces/manifest.json','type.mjs','finish.mjs','render.mjs','motion.mjs','layouts.mjs','lume-scene.jsx','package-lock.json'].map(f=>fastDigest(path.join(app,f)))]);
 const concurrency=Math.min(workerCount,Math.max(1,beats.length));
 const threadsPerWorker=Math.max(2,Math.floor(defaultThreads/concurrency));
 const brollDigests=new Map();
 const brollHash=name=>{if(!brollDigests.has(name))brollDigests.set(name,fastDigest(asset(p.root,'B-roll',name)));return brollDigests.get(name)};
 const prepared=beats.map(b=>{
  const {at,frame,...independent}=b;
  const key=hash([version,engine,p.cfg,p.language,rough?[b.start,b.end,b.frames]:[independent,p.edit.style,p.edit.brand,b.asset&&brollHash(b.asset)]]).slice(0,24);
  const dir=p.f('cache',key);mkdir(dir);
  return {b,key,dir};
 });
 const renderedItems=await mapPool(prepared,concurrency,async({b,key,dir})=>{
  const reused=cached(dir,master);
  const proof=reused||await shotAsync(p,b,dir,engine,master,threadsPerWorker);
  const drift=(proof.frames/fps-proof.samples/48000)*1000;
  check(Math.abs(drift)<.01,'Desvio audiovisual no plano '+b.id);
  const flags=p.words.filter(w=>(w.start+.04<b.start&&w.end-.04>b.start)||(w.start+.04<b.end&&w.end-.04>b.end)).map(w=>w.text);
  return {key,beat:b,entry:{beat:b.id,at:sec(b.at),source:b.start,cache:!!reused,key,frames:proof.frames,samples:proof.samples,driftMs:sec(drift),possibleTruncation:flags}};
 });
 const keys=[],report=[],subs=[];
 for(const item of renderedItems){
  keys.push(item.key);report.push(item.entry);
  for(const c of phrases(item.beat,fps))subs.push((subs.length+1)+'\n'+stamp(item.beat.at+c.startMs/1000)+' --> '+stamp(item.beat.at+c.endMs/1000)+'\n'+c.text+'\n');
 }
 const score=p.edit.score;
 const key=hash([keys,score,p.edit.mix]).slice(0,16),out=(rough?'rough':layout?'variant-'+key:'review-'+key),area=layout?'cache':'exports',dest=p.f(area,out+'.mp4'),tmp=p.f('cache',out+'.partial.mp4');
 const list=(name)=>{const f=p.f('cache',key+'-'+name+'.txt');write(f,keys.map(k=>"file '"+k+'/'+name+"'").join('\n')+'\n');return ['-f','concat','-safe','1','-i',f]};
 const total=beats.reduce((s,b)=>s+b.frames,0),duration=total/fps;
 const join=[...list(master?'image.mov':'image.mp4'),...list('sound.wav')];
 if(score){
  const music=p.f('references',score.file);check(fastDigest(music)===score.sha,'Faixa de música alterada');
  join.push('-ss',score.offset,...input(music),'-filter_complex','[1:a]asplit=2[voice][side];[2:a]aresample=48000,volume='+score.gain+'dB,apad,atrim=duration='+duration+',afade=t=in:d=0.18,afade=t=out:st='+Math.max(0,duration-.55)+':d=0.55[m];[m][side]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=320[bed];[voice][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.93:latency=1[mix]','-map','0:v:0','-map','[mix]');
 }else join.push('-map','0:v:0','-map','1:a:0');
 const mix=mixdown(p,join,key,total,fps);
 const masterFile=p.f('exports',out+'.mov');
 if(master){
  const tmpMaster=p.f('cache',out+'.partial.mov');
  await videoAsync([...join,'-c:v','copy','-c:a','pcm_s24le','-video_track_timescale',60000,tmpMaster]);
  const [mv,ma]=(await mediaAsync(tmpMaster)).streams;
  check(+mv.nb_frames===total&&Math.abs(+mv.duration- +ma.duration)<.01,'Duração do master incorreta');
  renameSafe(tmpMaster,masterFile);
  await videoAsync([...input(masterFile),...codecArgs('review',{threads:defaultThreads}),'-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-movflags','+faststart',tmp]);
 }else await videoAsync([...join,'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-video_track_timescale',60000,tmp]);
 const info=await mediaAsync(tmp),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
 const driftMs=sec(Math.abs(+v.duration- +a.duration)*1000);
 check(+v.nb_frames===total&&Math.abs(+v.duration-duration)<.003&&driftMs<=Math.max(25,1000/fps),'Verificação audiovisual falhou');
 if(opt.verify===true||process.env.LUME_STRICT_VERIFY==='1'){
  await videoAsync(['-xerror',...input(tmp),'-map','0:v','-map','0:a','-f','null','-']);
 }
 renameSafe(tmp,dest);
 const qa={engine,file:dest,sha:fastDigest(dest),fps,duration:sec(duration),frames:total,driftMs,joins:report,rendered:report.filter(x=>!x.cache).length,reused:report.filter(x=>x.cache).length};
 if(mix)qa.audio={...mix,after:meter(dest,mix.targetLUFS??-16)};
 if(master)qa.master={file:masterFile,sha:fastDigest(masterFile)};
 write(p.f(area,out+'.qa.json'),qa);write(p.f(area,out+'.srt'),subs.join('\n'));
 if(!rough&&!layout){
  const e=structuredClone(p.edit);e.render={key,sha:qa.sha,engine,board:boardHash,master:qa.master?.sha};delete e.approvals.final;commit(p,e);
 }
 return qa;
}
export function publish(p){
 check(gates(p).final,'Falta a aprovação final da versão atual.');
 const r=p.edit.render,src=p.f('exports','review-'+r.key);
 check(digest(src+'.mp4')===r.sha,'Vídeo alterado depois da aprovação');
 const base=p.f('exports','final-'+r.key);
 if(r.master)check(digest(src+'.mov')===r.master,'Master alterado');
 for(const ext of ['.mp4','.srt','.qa.json',...(r.master?['.mov']:[])]){
  if(fs.existsSync(base+ext))check(digest(base+ext)===digest(src+ext),'Já existe uma versão diferente');
  else fs.copyFileSync(src+ext,base+ext,fs.constants.COPYFILE_EXCL);
 }
 return {file:base+'.mp4',sha:r.sha};
}
