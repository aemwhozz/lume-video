import fs from 'node:fs';
import {gradeFilter,hdrTonemapFilter,atempoChain,voiceFilter,isHDR,mixdown,meter} from './finish.mjs';
import {scoped} from './privacy.mjs';
import path from 'node:path';
import {app,open,video,videoAsync,media,mediaAsync,hash,write,read,sec,digest,fastDigest,renameSafe,check,board,gates,outputTimes,commit,asset,audioAsset,mkdir,input,fingerprints,validate,mapPool,workerCount,defaultThreads,codecArgs,codecSpec} from './core.mjs';
import {phrases,props,needsBrowserOverlay,overlayAsync} from './motion.mjs';
import {buildAss,assFilter} from './ass.mjs';
import {layoutGraph,primaryLayout} from './layouts.mjs';
import {working,tidy} from './tidy.mjs';
import {VALID_CODECS,encoderInputArgs,encoderVideoFilter} from './hwaccel.mjs';

const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
const fontsDir=path.join(app,'typefaces');

async function shotAsync(p,b,dir,engine,master=false,threads=4,codecFamily='h264'){
 const {fps,width:w,height:h,sound}=p.cfg,duration=b.frames/fps,count=Math.round(b.frames*48000/fps);
 const speed=b.speed||1;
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
 const srcInfo=await mediaAsync(file||p.raw);
 if(file&&!still){
  check(Number(srcInfo.format.duration)+1/fps>=b.offset+duration*speed,'Asset '+b.asset+' is too short for '+b.id+'. Choose another range.');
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
 const hdrSource=isHDR(srcInfo.streams.find(s=>s.codec_type==='video'));
 const tonemap=hdrSource&&process.env.LUME_NO_TONEMAP!=='1'?','+hdrTonemapFilter:'';
 const grade=engine==='rough'?'':gradeFilter(b,p.root);
 const subFilter=assFile?','+assFilter(assFile,fs.existsSync(fontsDir)?fontsDir:null):'';
 const speedV=speed!==1&&!still?'setpts=(PTS-STARTPTS)/'+speed+',':'';
 const base='[0:v]'+speedV+'fps='+fps+','+fit+',setsar=1'+tonemap+fx+grade+',tpad=stop_mode=clone:stop_duration='+duration+',trim=end_frame='+b.frames+',setpts=PTS-STARTPTS'+subFilter;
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
 const codec=master?['-c:v','prores_ks','-profile:v','3','-threads',String(threads)]:codecArgs(engine==='rough'?'rough':'review',{threads,codec:codecFamily});
 const encName=codec[1];
 const hwIn=master?[]:encoderInputArgs(encName);
 const hwVf=master?'':encoderVideoFilter(encName);
 const vGraph=base+(graphic?`[bg];[bg][${overlayIdx}:v]overlay=0:0:format=`+(master?'yuv422p10':'auto')+':eof_action=pass':'')+(hwVf||',format='+(master?'yuv422p10le':'yuv420p'))+'[shot]';
 const speedA=sound&&speed!==1?atempoChain(speed)+',':'';
 const aGraph=`[${audioInputRef}]aresample=48000:async=1:first_pts=0,${speedA}`+(engine!=='rough'&&b.gainDb?'volume='+b.gainDb+'dB,alimiter=limit=0.96:level=0:latency=1,':'')+'apad=whole_len='+count+',atrim=end_sample='+count+',asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st='+Math.max(0,duration-.006)+':d=0.006[aud]';
 // Single FFmpeg invocation encodes both video and audio for this beat.
 await videoAsync([
  ...hwIn,
  ...args,
  '-filter_complex',vGraph+';'+aGraph,
  '-map','[shot]','-frames:v',b.frames,'-an',...codec,'-video_track_timescale',60000,clip,
  '-map','[aud]','-vn','-ac',2,'-ar',48000,'-c:a',master?'pcm_s24le':'pcm_s16le',wav
 ]);
 if(graphic&&fs.existsSync(path.join(dir,'overlay.mov')))fs.unlinkSync(path.join(dir,'overlay.mov'));
 if(assFile&&fs.existsSync(assFile))fs.unlinkSync(assFile);
 const [vInfo,aInfo]=await Promise.all([mediaAsync(clip),mediaAsync(wav)]);
 const v=vInfo.streams[0],a=aInfo.streams[0];
 check(+v.nb_frames===b.frames&&+a.duration_ts===count,'Unexpected duration in shot '+b.id);
 const proof={id:b.id,frames:+v.nb_frames,samples:+a.duration_ts,videoSHA:fastDigest(clip),audioSHA:fastDigest(wav)};
 write(path.join(dir,'proof.json'),proof);return proof;
}

function cached(dir,master){
 try{const r=read(path.join(dir,'proof.json'));return r.videoSHA===fastDigest(path.join(dir,master?'image.mov':'image.mp4'))&&r.audioSHA===fastDigest(path.join(dir,'sound.wav'))?r:null}catch{return null}
}

async function buildTransitionAndJLJoin(p,beats,keys,fps,master,codecFamily,score,key){
 const clipExt=master?'image.mov':'image.mp4';
 const hasTransitions=beats.some((b,i)=>i>0&&b.transition&&b.transition!=='none');
 const hasJL=p.cfg.sound&&beats.some(b=>(b.audioLead||0)>0||(b.audioTrail||0)>0);
 const {overlaps,starts:beatStarts,frames:totalFrames}=outputTimes(beats,fps);
 const duration=totalFrames/fps;
 const totalSamples=Math.round(totalFrames*48000/fps);

 // 1. Build video track (xfade when transitions exist, otherwise fast concat).
 const videoTrack=p.f('cache','tr-video-'+key+(master?'.mov':'.mp4'));
 if(hasTransitions){
  const vArgs=[];
  for(const k of keys)vArgs.push(...input(p.f('cache',k,clipExt)));
  const vFilters=[];
  for(let i=0;i<beats.length;i++)vFilters.push(`[${i}:v]fps=${fps},settb=1/60000[vi${i}]`);
  let prev='vi0';
  for(let i=1;i<beats.length;i++){
   const ovFrames=overlaps[i];
   const outLabel=i===beats.length-1?'vout':'vx'+i;
   if(ovFrames>0){
    const d=(ovFrames/fps).toFixed(6);
    const offset=beatStarts[i].toFixed(6);
    vFilters.push(`[${prev}][vi${i}]xfade=transition=${beats[i].transition}:duration=${d}:offset=${offset},settb=1/60000[${outLabel}]`);
   }else{
    vFilters.push(`[${prev}][vi${i}]concat=n=2:v=1:a=0,settb=1/60000[${outLabel}]`);
   }
   prev=outLabel;
  }
  const vCodec=master?['-c:v','prores_ks','-profile:v','3','-threads',String(defaultThreads)]:codecArgs('review',{threads:defaultThreads,codec:codecFamily});
  const encName=vCodec[1];
  const hwIn=master?[]:encoderInputArgs(encName);
  const hwVf=master?'':encoderVideoFilter(encName);
  await videoAsync([...hwIn,...vArgs,'-filter_complex',vFilters.join(';')+`;[${prev}]fps=${fps},tpad=stop_mode=clone:stop=2,trim=end_frame=${totalFrames},setpts=PTS-STARTPTS${hwVf||',format='+(master?'yuv422p10le':'yuv420p')}[vfinal]`,'-map','[vfinal]','-frames:v',totalFrames,'-an',...vCodec,'-video_track_timescale',60000,videoTrack]);
 }else{
  const vList=p.f('cache',key+'-vlist.txt');
  write(vList,keys.map(k=>"file '"+k+'/'+clipExt+"'").join('\n')+'\n');
  await videoAsync(['-f','concat','-safe','1','-i',vList,'-c:v','copy','-an','-video_track_timescale',60000,videoTrack]);
 }

 // 2. Build audio track (J/L-cut overlap mix or acrossfade).
 const audioTrack=p.f('cache','tr-audio-'+key+'.wav');
 if(!p.cfg.sound&&!score){
  await videoAsync(['-f','lavfi','-t',duration,'-i','anullsrc=r=48000:cl=stereo','-af',`apad=whole_len=${totalSamples},atrim=end_sample=${totalSamples},asetpts=PTS-STARTPTS`,'-ac','2','-ar','48000','-c:a','pcm_s24le',audioTrack]);
 }else if(hasJL){
  const aArgs=[];
  const aFilters=[];
  const mixInputs=[];
  for(let i=0;i<beats.length;i++){
   const b=beats[i],speed=b.speed||1;
   const lead=Math.min(b.audioLead||0,b.start,beatStarts[i]*speed);
   const trail=Math.min(b.audioTrail||0,Math.max(0,p.cfg.duration-b.end));
   const srcStart=Math.max(0,b.start-lead);
   const outDur=((b.end+trail)-srcStart)/speed;
   const delayMs=Math.max(0,Math.round((beatStarts[i]-lead/speed)*1000));
   aArgs.push('-ss',srcStart,...input(p.raw));
   const speedA=speed!==1?atempoChain(speed)+',':'';
   const gainA=b.gainDb?`volume=${b.gainDb}dB,alimiter=limit=0.96:level=0:latency=1,`:'';
   const ovIn=overlaps[i]/fps;
   const ovOut=i+1<beats.length?overlaps[i+1]/fps:0;
   const fadeIn=Math.max(ovIn,lead>0?Math.min(0.06,(lead/speed)/2):0.004);
   const fadeOut=Math.max(ovOut,trail>0?Math.min(0.08,(trail/speed)/2):0.006);
   aFilters.push(`[${i}:a:0]aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo,${speedA}${gainA}atrim=duration=${outDur.toFixed(6)},asetpts=PTS-STARTPTS,afade=t=in:d=${Math.min(fadeIn,outDur/2).toFixed(4)},afade=t=out:st=${Math.max(0,outDur-Math.min(fadeOut,outDur/2)).toFixed(4)}:d=${Math.min(fadeOut,outDur/2).toFixed(4)},adelay=${delayMs}|${delayMs}[ja${i}]`);
   mixInputs.push(`[ja${i}]`);
  }
  aFilters.push(`${mixInputs.join('')}amix=inputs=${beats.length}:duration=longest:normalize=0,alimiter=limit=0.96:level=0:latency=1,apad=whole_len=${totalSamples},atrim=end_sample=${totalSamples},asetpts=PTS-STARTPTS[aout]`);
  await videoAsync([...aArgs,'-filter_complex',aFilters.join(';'),'-map','[aout]','-vn','-ac','2','-ar','48000','-c:a','pcm_s24le',audioTrack]);
 }else{
  const aArgs=[];
  for(const k of keys)aArgs.push(...input(p.f('cache',k,'sound.wav')));
  const aFilters=[];
  let prev='0:a';
  for(let i=1;i<beats.length;i++){
   const ovFrames=overlaps[i];
   const outLabel=i===beats.length-1?'aout':'ax'+i;
   if(ovFrames>0){
    const d=(ovFrames/fps).toFixed(6);
    aFilters.push(`[${prev}][${i}:a]acrossfade=d=${d}:c1=tri:c2=tri[${outLabel}]`);
   }else{
    aFilters.push(`[${prev}][${i}:a]concat=n=2:v=0:a=1[${outLabel}]`);
   }
   prev=outLabel;
  }
  aFilters.push(`[${prev}]aresample=48000:first_pts=0,apad=whole_len=${totalSamples},atrim=end_sample=${totalSamples},asetpts=PTS-STARTPTS[afinal]`);
  await videoAsync([...aArgs,'-filter_complex',aFilters.join(';'),'-map','[afinal]','-vn','-ac','2','-ar','48000','-c:a','pcm_s24le',audioTrack]);
 }

 return {videoTrack,audioTrack,totalFrames,duration,totalSamples,beatStarts};
}

export function overlayBox(o,w,h){
 const mode=o.mode||'pip';
 const defaultsBox=mode==='split-left'?{x:0,y:0,width:0.5,height:1}:mode==='split-right'?{x:0.5,y:0,width:0.5,height:1}:mode==='overlay'?{x:0,y:0,width:1,height:1}:{x:0.68,y:0.68,width:0.28,height:0.28};
 const x=Math.round((o.x??defaultsBox.x)*w);
 const y=Math.round((o.y??defaultsBox.y)*h);
 const ow=Math.max(16,Math.round(((o.width??defaultsBox.width)*w)/2)*2);
 const oh=Math.max(16,Math.round(((o.height??defaultsBox.height)*h)/2)*2);
 return {x,y,ow,oh};
}

async function applyMultiTrackOverlays(p,baseVideo,overlays,totalFrames,fps,master,codecFamily,key){
 const {width:w,height:h}=p.cfg;
 const outFile=p.f('cache','mt-video-'+key+(master?'.mov':'.mp4'));
 const args=[...input(baseVideo)];
 const filters=[];
 let prev='0:v';
 for(let i=0;i<overlays.length;i++){
  const o=overlays[i];
  const file=asset(p.root,'B-roll',o.asset);
  check(fs.existsSync(file),'Missing overlay media: '+o.asset);
  const still=/\.(jpg|jpeg|png|webp)$/i.test(file);
  const dur=Math.max(0.04,o.end-o.start);
  if(still)args.push('-loop','1','-framerate',fps,'-t',dur,...input(file));
  else args.push('-ss',o.offset||0,'-t',dur,...input(file));
  const {x,y,ow,oh}=overlayBox(o,w,h);
  const alpha=o.opacity!==undefined&&o.opacity<0.999?`,format=rgba,colorchannelmixer=aa=${o.opacity.toFixed(3)}`:',format=rgba';
  const ovIdx=i+1;
  filters.push(`[${ovIdx}:v]fps=${fps},scale=${ow}:${oh}:force_original_aspect_ratio=increase,crop=${ow}:${oh},setsar=1${alpha},setpts=PTS-STARTPTS+${o.start.toFixed(6)}/TB[ov${i}]`);
  const nextLabel=i===overlays.length-1?'vmt':'vm'+i;
  filters.push(`[${prev}][ov${i}]overlay=x=${x}:y=${y}:format=${master?'yuv422p10':'auto'}:enable='between(t,${o.start.toFixed(6)},${o.end.toFixed(6)})':eof_action=pass[${nextLabel}]`);
  prev=nextLabel;
 }
 const vCodec=master?['-c:v','prores_ks','-profile:v','3','-threads',String(defaultThreads)]:codecArgs('review',{threads:defaultThreads,codec:codecFamily});
 const encName=vCodec[1];
 const hwIn=master?[]:encoderInputArgs(encName);
 const hwVf=master?'':encoderVideoFilter(encName);
 await videoAsync([...hwIn,...args,'-filter_complex',filters.join(';')+`;[${prev}]fps=${fps},trim=end_frame=${totalFrames},setpts=PTS-STARTPTS${hwVf||',format='+(master?'yuv422p10le':'yuv420p')}[vout]`,'-map','[vout]','-frames:v',totalFrames,'-an',...vCodec,'-video_track_timescale',60000,outFile]);
 return outFile;
}

async function applyMultiTrackAudio(p,baseAudioArgs,audioTracks,totalSamples,duration,key,preVoiceProfile=''){
 const outFile=p.f('cache','mt-audio-'+key+'.wav');
 const args=[...baseAudioArgs];
 const voiceChain=preVoiceProfile?preVoiceProfile+',':'';
 const filters=[`[0:a:0]${voiceChain}aresample=48000:first_pts=0,aformat=channel_layouts=stereo,apad=whole_len=${totalSamples},atrim=end_sample=${totalSamples},asetpts=PTS-STARTPTS[base]`];
 const mixLabels=['[base]'];
 const duckLabels=[];
 for(let i=0;i<audioTracks.length;i++){
  const a=audioTracks[i];
  const file=audioAsset(p.root,a.asset);
  check(fs.existsSync(file),'Missing audio track: '+a.asset);
  const start=a.start??0;
  const trimArg=a.end!==undefined?['-ss',start,'-t',Math.max(0.04,a.end-start)]:(start>0?['-ss',start]:[]);
  args.push(...trimArg,...input(file));
  const idx=i+1;
  const gain=a.gainDb?`volume=${a.gainDb}dB,`:'';
  const delayMs=Math.max(0,Math.round(a.at*1000));
  const label=`sfx${i}`;
  filters.push(`[${idx}:a:0]aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo,${gain}adelay=${delayMs}|${delayMs},apad=whole_len=${totalSamples},atrim=end_sample=${totalSamples},asetpts=PTS-STARTPTS[${label}]`);
  if(a.duck)duckLabels.push(`[${label}]`);
  else mixLabels.push(`[${label}]`);
 }
 if(duckLabels.length){
  if(duckLabels.length===1){
   filters.push(`${duckLabels[0]}asplit=2[voMix][voSide]`);
  }else{
   filters.push(`${duckLabels.join('')}amix=inputs=${duckLabels.length}:duration=first:normalize=0,asplit=2[voMix][voSide]`);
  }
  filters.push(`[base][voSide]sidechaincompress=threshold=0.025:ratio=5:attack=15:release=260[ducked]`);
  mixLabels[0]='[ducked]';
  mixLabels.push('[voMix]');
 }
 filters.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,alimiter=limit=0.95:level=0:latency=1,apad=whole_len=${totalSamples},atrim=end_sample=${totalSamples},asetpts=PTS-STARTPTS[aout]`);
 await videoAsync([...args,'-filter_complex',filters.join(';'),'-map','[aout]','-vn','-ac','2','-ar','48000','-c:a','pcm_s24le','-t',duration,outFile]);
 return outFile;
}

export async function render(p,engine='hyperframes',master=false,layout=null,opt={}){
 const done=working(p);let qa;
 try{qa=await renderFilm(p,engine,master,layout,opt)}finally{done()}
 // The film is ready. Tidying up after it can never make it fail.
 if(!layout)try{tidy(open(p.root))}catch{}
 return qa;
}
async function renderFilm(p,engine,master,layout,opt){
 validate(p.edit,p); const rough=engine==='rough';
 check(['hyperframes','remotion','rough'].includes(engine),'Invalid render engine.');
 check(rough||gates(p).board,'Approve both cut and storyboard for this revision first.');
 check(fastDigest(p.raw)===p.cfg.sha,'Source media file has changed.');
 const codecFamily=opt.codec||process.env.LUME_CODEC?.trim()||'h264';
 check(VALID_CODECS.includes(codecFamily),'Invalid codec. Choose h264, hevc, or av1.');
 const boardHash=fingerprints(p).board;
 const main=layout?null:primaryLayout(p);
 if(main){
  check(rough||!main.skip,main.skip);
  const {shots,...canvas}=main.layout;
  p={...p,cfg:{...p.cfg,layout:canvas}};
 }
 if(layout){
  check(!rough&&!master&&gates(p).final,'Approve the final render before generating social variants.');
  p={...p,cfg:{...p.cfg,width:layout.width,height:layout.height,layout}};
 }
 const beats=board(p).map(b=>layout||main?{...b,...(layout||main.layout).shots[b.id]}:b),fps=p.cfg.fps;
 if(layout){const {shots,...common}=layout;p.cfg.layout=common}
 const version=hash([master,codecFamily,...['core.mjs','hwaccel.mjs','ass.mjs','language.mjs','typefaces/world.json','typefaces/coverage.json','typefaces/manifest.json','type.mjs','finish.mjs','render.mjs','motion.mjs','layouts.mjs','lume-scene.jsx','package-lock.json'].map(f=>fastDigest(path.join(app,f)))]);
 const concurrency=Math.min(workerCount,Math.max(1,beats.length));
 const threadsPerWorker=Math.max(2,Math.floor(defaultThreads/concurrency));
 const brollDigests=new Map();
 const brollHash=name=>{if(!brollDigests.has(name))brollDigests.set(name,fastDigest(asset(p.root,'B-roll',name)));return brollDigests.get(name)};
 const lutDigests=new Map();
 const lutHash=name=>{if(!lutDigests.has(name))lutDigests.set(name,fastDigest(scoped(p.root,'references',name)));return lutDigests.get(name)};
 const prepared=beats.map(b=>{
  const {at,frame,transition,transitionDuration,audioLead,audioTrail,...independent}=b;
  const key=hash([version,engine,p.cfg,p.language,rough?[b.start,b.end,b.frames,b.speed,b.focal]:[independent,p.edit.style,p.edit.brand,b.asset&&brollHash(b.asset),b.lut&&lutHash(b.lut)]]).slice(0,24);
  const dir=p.f('cache',key);mkdir(dir);
  return {b,key,dir};
 });
 const renderedItems=await mapPool(prepared,concurrency,async({b,key,dir})=>{
  const reused=cached(dir,master);
  const proof=reused||await shotAsync(p,b,dir,engine,master,threadsPerWorker,codecFamily);
  const drift=(proof.frames/fps-proof.samples/48000)*1000;
  check(Math.abs(drift)<.01,'A/V sync drift detected in shot '+b.id);
  const flags=p.words.filter(w=>(w.start+.04<b.start&&w.end-.04>b.start)||(w.start+.04<b.end&&w.end-.04>b.end)).map(w=>w.text);
  return {key,beat:b,entry:{beat:b.id,at:sec(b.at),source:b.start,cache:!!reused,key,frames:proof.frames,samples:proof.samples,driftMs:sec(drift),possibleTruncation:flags}};
 });
 const keys=[],report=[];
 for(const item of renderedItems){
  keys.push(item.key);report.push(item.entry);
 }
 const score=p.edit.score;
 const overlays=!rough&&Array.isArray(p.edit.overlays)?p.edit.overlays:[];
 const audioTracks=!rough&&Array.isArray(p.edit.audioTracks)?p.edit.audioTracks:[];
 const useSpecialJoin=!rough&&beats.length>1&&(beats.some((b,i)=>i>0&&b.transition&&b.transition!=='none')||(p.cfg.sound&&beats.some(b=>(b.audioLead||0)>0||(b.audioTrail||0)>0)));
 const overlayHashes=overlays.map(o=>[o,fastDigest(asset(p.root,'B-roll',o.asset))]);
 const audioHashes=audioTracks.map(a=>[a,fastDigest(audioAsset(p.root,a.asset))]);
 const key=hash([keys,score,p.edit.mix,codecFamily,overlayHashes,audioHashes,useSpecialJoin?beats.map(b=>[b.transition,b.transitionDuration,b.audioLead,b.audioTrail]):null]).slice(0,16);
 const out=(rough?'rough':layout?'variant-'+key:'review-'+key),area=layout?'cache':'exports',dest=p.f(area,out+'.mp4'),tmp=p.f('cache',out+'.partial.mp4');
 const list=(name)=>{const f=p.f('cache',key+'-'+name+'.txt');write(f,keys.map(k=>"file '"+k+'/'+name+"'").join('\n')+'\n');return ['-f','concat','-safe','1','-i',f]};
 const silentOnly=!p.cfg.sound&&!score&&!audioTracks.length;

 let total,duration,totalSamples,videoArgs,audioArgs,beatStarts;
 if(useSpecialJoin){
  const built=await buildTransitionAndJLJoin(p,beats,keys,fps,master,codecFamily,score,key);
  total=built.totalFrames;duration=built.duration;totalSamples=built.totalSamples;beatStarts=built.beatStarts;
  videoArgs=input(built.videoTrack);
  audioArgs=input(built.audioTrack);
 }else{
  total=beats.reduce((s,b)=>s+b.frames,0);duration=total/fps;totalSamples=Math.round(total*48000/fps);
  beatStarts=beats.map(b=>b.at);
  videoArgs=list(master?'image.mov':'image.mp4');
  audioArgs=silentOnly?['-f','lavfi','-t',duration,'-i','anullsrc=r=48000:cl=stereo']:list('sound.wav');
 }

 if(overlays.length){
  let baseVideo=useSpecialJoin?videoArgs.at(-1):null;
  if(!baseVideo){
   baseVideo=p.f('cache','mt-base-'+key+(master?'.mov':'.mp4'));
   await videoAsync([...videoArgs,'-c:v','copy','-an','-video_track_timescale',60000,baseVideo]);
  }
  const compositedVideo=await applyMultiTrackOverlays(p,baseVideo,overlays,total,fps,master,codecFamily,key);
  videoArgs=input(compositedVideo);
 }

 let voiceAppliedPreMix=false;
 if(audioTracks.length){
  const baseAudioPart=p.cfg.sound?audioArgs:['-f','lavfi','-t',duration,'-i','anullsrc=r=48000:cl=stereo'];
  const preVoice=p.cfg.sound&&p.edit.mix?.voice&&p.edit.mix.voice!=='original'?voiceFilter(p.edit.mix.voice):'';
  if(preVoice)voiceAppliedPreMix=true;
  const mixedAudio=await applyMultiTrackAudio(p,baseAudioPart,audioTracks,totalSamples,duration,key,preVoice);
  audioArgs=input(mixedAudio);
 }
 const join=[...videoArgs,...audioArgs];

 const subs=[];
 let lastSubEnd=0;
 for(let i=0;i<renderedItems.length;i++){
  const item=renderedItems[i],atSec=beatStarts[i];
  report[i].at=sec(atSec);
  for(const c of phrases(item.beat,fps)){
   const s0=Math.max(lastSubEnd,atSec+c.startMs/1000);
   const s1=atSec+c.endMs/1000;
   if(s1>s0){subs.push((subs.length+1)+'\n'+stamp(s0)+' --> '+stamp(s1)+'\n'+c.text+'\n');lastSubEnd=s1}
  }
 }

 if(score){
  const music=p.f('references',score.file);check(fastDigest(music)===score.sha,'Music track file has changed.');
  join.push('-ss',score.offset,...input(music),'-filter_complex','[1:a]asplit=2[voice][side];[2:a]aresample=48000,volume='+score.gain+'dB,apad,atrim=duration='+duration+',afade=t=in:d=0.18,afade=t=out:st='+Math.max(0,duration-.55)+':d=0.55[m];[m][side]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=320[bed];[voice][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.93:level=0:latency=1,apad=whole_len='+totalSamples+',atrim=end_sample='+totalSamples+',asetpts=PTS-STARTPTS[mix]','-map','0:v:0','-map','[mix]');
 }else join.push('-map','0:v:0','-map','1:a:0');
 const stripVoice=voiceAppliedPreMix||(audioTracks.length>0&&!p.cfg.sound);
 const mixProject=stripVoice?{...p,edit:{...p.edit,mix:p.edit.mix?.lufs!=null?{voice:'original',lufs:p.edit.mix.lufs}:null}}:p;
 const mix=silentOnly?null:mixdown(mixProject,join,key,total,fps);
 if(mix&&voiceAppliedPreMix)mix.profile=p.edit.mix.voice;
 const audioClamp=(!score&&!mix)?['-af','aresample=48000:first_pts=0,apad=whole_len='+totalSamples+',atrim=end_sample='+totalSamples+',asetpts=PTS-STARTPTS']:[];
 const masterFile=p.f('exports',out+'.mov');
 if(master){
  const tmpMaster=p.f('cache',out+'.partial.mov');
  await videoAsync([...join,...audioClamp,'-t',duration,'-c:v','copy','-c:a','pcm_s24le','-video_track_timescale',60000,tmpMaster]);
  const [mv,ma]=(await mediaAsync(tmpMaster)).streams;
  check(+mv.nb_frames===total&&Math.abs(+mv.duration- +ma.duration)<.01,'Unexpected master duration.');
  renameSafe(tmpMaster,masterFile);
  const mc=codecSpec('review',{threads:defaultThreads,codec:codecFamily});
  await videoAsync([...mc.hwIn,...input(masterFile),...(mc.hwVf?['-vf',mc.hwVf.slice(1)]:['-pix_fmt','yuv420p']),...mc.codec,'-c:a','aac','-b:a','256k','-t',duration,'-movflags','+faststart',tmp]);
 }else await videoAsync([...join,...audioClamp,'-t',duration,'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-video_track_timescale',60000,tmp]);
 const info=await mediaAsync(tmp),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
 const driftMs=a?sec(Math.abs(+v.duration- +a.duration)*1000):0;
 const maxDrift=silentOnly?Math.max(250,1000/fps):Math.max(25,1000/fps);
 check(+v.nb_frames===total&&Math.abs(+v.duration-duration)<.003&&driftMs<=maxDrift,`A/V verification failed (frames ${v.nb_frames}/${total}, video ${v.duration}s, audio ${a?.duration}s, drift ${driftMs}ms).`);
 if(opt.verify===true||process.env.LUME_STRICT_VERIFY==='1'){
  await videoAsync(['-xerror',...input(tmp),'-map','0:v','-map','0:a','-f','null','-']);
 }
 renameSafe(tmp,dest);
 const qa={engine,codec:codecFamily,file:dest,sha:fastDigest(dest),fps,duration:sec(duration),frames:total,driftMs,joins:report,rendered:report.filter(x=>!x.cache).length,reused:report.filter(x=>x.cache).length};
 if(mix)qa.audio={...mix,after:meter(dest,mix.targetLUFS??-16)};
 else if(voiceAppliedPreMix)qa.audio={profile:p.edit.mix.voice,targetLUFS:null,after:meter(dest,-16)};
 if(master)qa.master={file:masterFile,sha:fastDigest(masterFile)};
 write(p.f(area,out+'.qa.json'),qa);write(p.f(area,out+'.srt'),subs.join('\n'));
 // One film, one current version. Earlier working renders move to the cache. Exported finals stay.
 if(!rough&&!layout)for(const f of fs.readdirSync(p.f('exports'))){
  if(!/^review-[a-f0-9]{16}\.(mp4|mov|srt|qa\.json)$/.test(f)||f.startsWith(out+'.'))continue;
  try{fs.rmSync(p.f('cache',f),{force:true});fs.renameSync(p.f('exports',f),p.f('cache',f))}catch{}
 }
 if(!rough&&!layout){
  const e=structuredClone(p.edit);e.render={key,sha:qa.sha,engine,board:boardHash,master:qa.master?.sha};delete e.approvals.final;commit(p,e);
 }
 return qa;
}
export function publish(p){
 check(gates(p).final,'Final approval is required for the current revision.');
 const r=p.edit.render,src=p.f('exports','review-'+r.key);
 check(digest(src+'.mp4')===r.sha,'Review video changed after approval.');
 const base=p.f('exports','final-'+r.key);
 if(r.master)check(digest(src+'.mov')===r.master,'Master file changed after approval.');
 for(const ext of ['.mp4','.srt','.qa.json',...(r.master?['.mov']:[])]){
  if(fs.existsSync(base+ext))check(digest(base+ext)===digest(src+ext),'A different exported version already exists.');
  else fs.copyFileSync(src+ext,base+ext,fs.constants.COPYFILE_EXCL);
 }
 return {file:base+'.mp4',sha:r.sha};
}
