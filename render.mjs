import fs from 'node:fs';
import {gradeFilter,isHDR,mixdown,meter} from './finish.mjs';
import path from 'node:path';
import {app,ff,run,video,media,hash,write,read,sec,digest,check,board,gates,commit,asset,mkdir,input,fingerprints,validate} from './core.mjs';
import {phrases,overlay} from './motion.mjs';
import {layoutGraph,primaryLayout} from './layouts.mjs';

const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
function shot(p,b,dir,engine,master=false){
 const {fps,width:w,height:h,sound}=p.cfg,duration=b.frames/fps,count=b.frames*48000/fps;
 const clip=path.join(dir,master?'image.mov':'image.mp4'),wav=path.join(dir,'sound.wav');
 const graphic=engine!=='rough'&&overlay(p,b,dir,engine);
 const file=engine!=='rough'&&b.asset?asset(p.root,'B-roll',b.asset):null;
 const still=file&&/\.(jpg|jpeg|png|webp)$/i.test(file);
 const args=still?['-loop','1','-framerate',fps,...input(file)]:['-ss',file?b.offset:b.start,...input(file||p.raw)];
 if(file&&!still)check(Number(media(file).format.duration)+1/fps>=b.offset+duration,'O plano '+b.asset+' é curto para '+b.id+'. Seleciona outro excerto.');
 const effect=engine==='rough'?'natural':b.effect;
 const zoom=effect==='aproximar'||effect==='afastar';
 const ratio=effect==='aproximar'?'1+0.082*on/'+b.frames:'1.082-0.082*on/'+b.frames;
 const fit=p.cfg.layout?layoutGraph(w,h,b.focal):
 file?'scale='+w+':'+h+':force_original_aspect_ratio=increase,crop='+w+':'+h:
 'scale='+w+':'+h+':force_original_aspect_ratio=decrease:force_divisible_by=2,pad='+w+':'+h+':(ow-iw)/2:(oh-ih)/2:color=0x121212';
 const fx=zoom?",scale=iw*2:ih*2,zoompan=z='"+ratio+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s="+w+'x'+h+':fps='+fps:
 effect==='mono'?',hue=s=0':effect==='contraste'?',eq=contrast=1.09:saturation=1.06':'';
 const grade=engine==='rough'?'':gradeFilter(b);
 if(grade)check(!isHDR(media(file||p.raw).streams.find(s=>s.codec_type==='video')),'Converte o plano HDR para SDR antes de aplicar a cor.');
 const base='[0:v]fps='+fps+','+fit+',setsar=1'+fx+grade+',tpad=stop_mode=clone:stop_duration='+duration+',trim=end_frame='+b.frames+',setpts=PTS-STARTPTS';
 if(graphic)args.push(...input(path.join(dir,'overlay.mov')));
 const pipe=base+(graphic?'[bg];[bg][1:v]overlay=0:0:format='+(master?'yuv422p10':'auto')+':eof_action=pass':'')+',format='+(master?'yuv422p10le':'yuv420p')+'[shot]';
 const codec=master?['-c:v','prores_ks','-profile:v','3','-threads',4]:['-c:v','libx264','-threads',4,'-preset',engine==='rough'?'veryfast':'medium','-crf',engine==='rough'?20:16,'-bf',0];
 video([...args,'-filter_complex',pipe,'-map','[shot]','-frames:v',b.frames,'-an',...codec,'-video_track_timescale',60000,clip]);
 const audio=sound?['-ss',b.start,...input(p.raw),'-map','0:a:0']:['-f','lavfi','-i','anullsrc=r=48000:cl=stereo'];
 video([...audio,'-af','aresample=48000:async=1:first_pts=0,'+(engine!=='rough'&&b.gainDb?'volume='+b.gainDb+'dB,alimiter=limit=0.96:level=0:latency=1,':'')+'apad=whole_len='+count+',atrim=end_sample='+count+',asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st='+Math.max(0,duration-.006)+':d=0.006','-ac',2,'-ar',48000,'-c:a',master?'pcm_s24le':'pcm_s16le',wav]);
 if(graphic)fs.unlinkSync(path.join(dir,'overlay.mov'));
 const v=media(clip).streams[0],a=media(wav).streams[0];
 check(+v.nb_frames===b.frames&&+a.duration_ts===count,'Duração inesperada em '+b.id);
 const proof={id:b.id,frames:+v.nb_frames,samples:+a.duration_ts,videoSHA:digest(clip),audioSHA:digest(wav)};
 write(path.join(dir,'proof.json'),proof);return proof;
}
function cached(dir,master){
 try{const r=read(path.join(dir,'proof.json'));return r.videoSHA===digest(path.join(dir,master?'image.mov':'image.mp4'))&&r.audioSHA===digest(path.join(dir,'sound.wav'))?r:null}catch{return null}
}
export function render(p,engine='hyperframes',master=false,layout=null){
 validate(p.edit,p); const rough=engine==='rough';
 check(['hyperframes','remotion','rough'].includes(engine),'Motor inválido');
 check(rough||gates(p).board,'É preciso aprovar o corte e o storyboard desta versão.');
 check(digest(p.raw)===p.cfg.sha,'A cópia do original mudou');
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
 const version=hash([master,...['core.mjs','language.mjs','typefaces/world.json','typefaces/coverage.json','typefaces/manifest.json','type.mjs','finish.mjs','render.mjs','motion.mjs','layouts.mjs','lume-scene.jsx','package-lock.json'].map(f=>digest(path.join(app,f)))]);
 const keys=[],report=[],subs=[];
 for(const b of beats){
  const {at,frame,...independent}=b;
  const key=hash([version,engine,p.cfg,p.language,rough?[b.start,b.end,b.frames]:[independent,p.edit.style,p.edit.brand,b.asset&&digest(asset(p.root,'B-roll',b.asset))]]).slice(0,24);
  keys.push(key);const dir=p.f('cache',key);mkdir(dir);
  const reused=cached(dir,master);const proof=reused||shot(p,b,dir,engine,master);
  const drift=(proof.frames/fps-proof.samples/48000)*1000;
  check(Math.abs(drift)<.01,'Desvio audiovisual no plano '+b.id);
  const flags=p.words.filter(w=>(w.start+.04<b.start&&w.end-.04>b.start)||(w.start+.04<b.end&&w.end-.04>b.end)).map(w=>w.text);
  report.push({beat:b.id,at:sec(at),source:b.start,cache:!!reused,key,frames:proof.frames,samples:proof.samples,driftMs:sec(drift),possibleTruncation:flags});
  for(const c of phrases(b,fps))subs.push((subs.length+1)+'\n'+stamp(at+c.startMs/1000)+' --> '+stamp(at+c.endMs/1000)+'\n'+c.text+'\n');
 }
 const score=p.edit.score;
 const key=hash([keys,score,p.edit.mix]).slice(0,16),out=(rough?'rough':layout?'variant-'+key:'review-'+key),area=layout?'cache':'exports',dest=p.f(area,out+'.mp4'),tmp=p.f('cache',out+'.partial.mp4');
 const list=(name)=>{const f=p.f('cache',key+'-'+name+'.txt');write(f,keys.map(k=>"file '"+k+'/'+name+"'").join('\n')+'\n');return ['-f','concat','-safe','1','-i',f]};
 const total=beats.reduce((s,b)=>s+b.frames,0),duration=total/fps;
 const join=[...list(master?'image.mov':'image.mp4'),...list('sound.wav')];
 if(score){
  const music=p.f('references',score.file);check(digest(music)===score.sha,'Faixa de música alterada');
  join.push('-ss',score.offset,...input(music),'-filter_complex','[1:a]asplit=2[voice][side];[2:a]aresample=48000,volume='+score.gain+'dB,apad,atrim=duration='+duration+',afade=t=in:d=0.18,afade=t=out:st='+Math.max(0,duration-.55)+':d=0.55[m];[m][side]sidechaincompress=threshold=0.03:ratio=5:attack=12:release=320[bed];[voice][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.93:latency=1[mix]','-map','0:v:0','-map','[mix]');
 }else join.push('-map','0:v:0','-map','1:a:0');
 const mix=mixdown(p,join,key,total,fps);
 const masterFile=p.f('exports',out+'.mov');
 if(master){
  const tmpMaster=p.f('cache',out+'.partial.mov');
  video([...join,'-c:v','copy','-c:a','pcm_s24le','-video_track_timescale',60000,tmpMaster]);
  const [mv,ma]=media(tmpMaster).streams;
  check(+mv.nb_frames===total&&Math.abs(+mv.duration- +ma.duration)<.01,'Duração do master incorreta');
  fs.renameSync(tmpMaster,masterFile);
  video([...input(masterFile),'-c:v','libx264','-crf',15,'-preset','medium','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-movflags','+faststart',tmp]);
 }else video([...join,'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-video_track_timescale',60000,tmp]);
 const info=media(tmp),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
 const driftMs=sec(Math.abs(+v.duration- +a.duration)*1000);
 check(+v.nb_frames===total&&Math.abs(+v.duration-duration)<.003&&driftMs<=Math.max(25,1000/fps),'Verificação audiovisual falhou');
 // Decode both streams, including all joins, before publishing the review file.
 video(['-xerror',...input(tmp),'-map','0:v','-map','0:a','-f','null','-']);
 fs.renameSync(tmp,dest);
 const qa={engine,file:dest,sha:digest(dest),fps,duration:sec(duration),frames:total,driftMs,joins:report,rendered:report.filter(x=>!x.cache).length,reused:report.filter(x=>x.cache).length};
 if(mix)qa.audio={...mix,after:meter(dest,mix.targetLUFS??-16)};
 if(master)qa.master={file:masterFile,sha:digest(masterFile)};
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
