import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {app,py,open,outputTimes,asset,audioAsset,hash,digest,renameSafe,check,read,write,run,input,video,media,board,gates,sec} from './core.mjs';
import {primaryLayout,layoutGraph} from './layouts.mjs';
import {isHDR,atempoChain} from './finish.mjs';
import {phrases,overlay} from './motion.mjs';
import {overlayBox} from './render.mjs';
import {itemInfo,original} from './inbox.mjs';
import {validateTimeline,otio,fcpxml,premiere} from './interchange.mjs';

export const timelineFormats=['resolve','premiere','finalcut','otio','all'];
const token=()=>randomUUID().replaceAll('-','').slice(0,12);
const safe=(dir,...parts)=>{
 const f=path.join(dir,...parts);
 check(fs.realpathSync(f)===path.join(fs.realpathSync(dir),...parts),'Ligação fora do projeto.');
 return f;
};
const still=file=>/\.(jpg|jpeg|png|webp|tiff?|avif|heic|bmp)$/i.test(file);
const ts=ms=>new Date(ms).toISOString().slice(11,23).replace('.',',');
export function subtitles(beats,fps){
 const lines=[];let end=0;
 for(const b of beats){
  const offset=Math.round(1000*b.frame/fps),stop=Math.round(1000*(b.frame+b.frames)/fps);
  for(const cue of phrases(b,fps)){
   const start=Math.max(end,offset+cue.startMs),out=Math.min(stop,offset+cue.endMs);
   if(out>start){lines.push((lines.length+1)+'\n'+ts(start)+' --> '+ts(out)+'\n'+cue.text+'\n');end=out}
  }
 }
 return lines.join('\n');
}
function load(dir){
 if(fs.existsSync(path.join(dir,'project.json')))return open(dir);
 // A rendered standalone product showcase keeps its scene boundaries in report.json.
 const root=path.resolve(dir),f=(...xs)=>path.join(root,...xs),report=read(safe(root,'report.json')),raw=safe(root,'review.mp4');
 check(report.stage==='review'&&Array.isArray(report.timeline)&&report.timeline.length&&/^[a-f0-9]{16}$/.test(report.revision),'Pasta de montagem ou showcase inválida.');
 const {streams}=media(raw),v=streams.find(s=>s.codec_type==='video');
 check(+v.nb_frames===report.frames&&Math.abs(+v.duration-report.frames/30)<.002,'Duração inesperada no showcase.');
 const cfg={width:v.width,height:v.height,duration:report.frames/30,fps:30,sha:report.sha256,sound:streams.some(s=>s.codec_type==='audio')};
 const beats=report.timeline.map((b,i)=>{
  const frame=Math.round(b.at*30),frames=Math.round(b.duration*30);
  check(typeof b.title==='string'&&frames>0,'Cena inválida.');
  return {id:'scene'+(i+1),frame,frames,start:frame/30,end:(frame+frames)/30,title:b.title,words:[]};
 });
 const cues=fs.existsSync(f('captions.srt'))?fs.readFileSync(safe(root,'captions.srt'),'utf8'):report.cues||'';
 return {root,f,raw,cfg,showcase:true,beats,cues,edit:{revision:report.revision,notes:[]}};
}
export function handles(at,frames,seconds,fps,padding){
 const before=Math.min(padding,Math.max(0,Math.floor(at*fps+1e-5)));
 const after=Math.min(padding,Math.max(0,Math.floor((seconds-at)*fps+1e-5)-frames));
 return {seek:Math.max(0,at-before/fps),inPoint:before,length:frames+before+after};
}
function prepare(p,opt){
 const format=opt.format||'resolve',padding=Number(opt.handles??0),{fps,width,height}=p.cfg;
 check(timelineFormats.includes(format),'Escolhe resolve, premiere, finalcut, otio ou all.');
 check(Number.isFinite(padding)&&padding>=0&&padding<=2,'Escolhe uma margem entre 0 e 2 segundos.');
 check(opt.revision===undefined||String(opt.revision)===String(p.edit.revision),'Revisão desatualizada.');
 const layout=p.showcase?null:primaryLayout(p);
 const shots=p.showcase?p.beats:board(p).map(b=>({...b,...layout?.layout.shots[b.id]}));
 // Shots start where the render puts them, so overlays, extra audio and music land on the same picture.
 const times=p.showcase?null:outputTimes(shots,fps);
 const beats=times?shots.map((b,i)=>({...b,frame:Math.round(times.starts[i]*fps)})):shots;
 const frames=times?times.frames:shots.reduce((n,b)=>n+b.frames,0);
 const graphics=opt.graphics===true,engine=opt.engine||p.edit.render?.engine||'hyperframes';
 if(graphics){
  check(!p.showcase,'O showcase já inclui o grafismo nas cenas.');
  check(gates(p).board,'Aprova o corte e o storyboard antes de criar os grafismos.');
  check(!layout?.skip,layout?.skip);
  check(['hyperframes','remotion'].includes(engine),'Motor inválido.');
 }
 // A plain dissolve stays editable. Wipes, slides and joins that involve several
 // layers have no portable equivalent, so they travel as a rendered clip above a hard cut.
 const transitions=[];
 if(times)for(const [i,b] of beats.entries()){
  const length=times.overlaps[i];if(!length)continue;
  const rendered=!['fade','dissolve'].includes(b.transition)||!!b.asset||!!beats[i-1].asset||graphics;
  transitions.push({id:b.id,kind:b.transition,frame:b.frame,frames:length,before:Math.floor(length/2),rendered});
 }
 const warnings=[];
 if(p.showcase)warnings.push('Showcase renderizado. Cada cena inclui os gráficos. O som disponível é a mistura da revisão.');
 else{
  if(!graphics)warnings.push('Os títulos ficam em marcadores. As legendas seguem em SRT quando há transcrição.');
  if(layout?.skip)warnings.push(layout.skip);
  if(p.edit.score||p.edit.mix)warnings.push('A mistura dinâmica e a normalização ficam para o editor de destino. Confirma os níveis.');
  warnings.push('A pista principal inclui a imagem por baixo do B-roll. A cor criativa e o zoom ficam descritos em timeline.json.');
 }
 if(transitions.some(x=>x.rendered))warnings.push('Some transitions are rendered on their own track because they use a wipe, a slide, another visible effect, B-roll or graphics. Disable a clip there to reach the cut underneath and apply your own.');
 if(transitions.some(x=>x.kind==='dissolve'&&!x.rendered))warnings.push('The grainy Nooncut dissolve becomes a standard cross dissolve.');
 if(p.edit.overlays?.length)warnings.push('Overlays keep their position, size and opacity as transparent clips. Areas outside the Nooncut box are cropped.');
 if(beats.some(b=>(b.audioLead||0)>0||(b.audioTrail||0)>0)||transitions.length)warnings.push('Overlapping dialogue alternates between two tracks, with its fades included in the WAV files.');
 if(padding)warnings.push('As margens podem conter imagem e som fora do corte.');
 const name='Nooncut '+(p.showcase?'showcase ':'v')+p.edit.revision;
 const markers=beats.filter(b=>b.title||b.label).map(b=>({frame:b.frame,text:[b.label,b.title].filter(Boolean).join(' · ')}));
 if(opt.notes)for(const n of p.edit.notes){
  const b=beats.find(x=>x.id===n.beat&&n.source>=x.start&&n.source<x.end)||beats.find(x=>n.source>=x.start&&n.source<x.end);
  if(b)markers.push({frame:b.frame+Math.min(b.frames-1,Math.max(0,Math.round(((n.source-b.start)/(b.speed||1))*fps))),text:n.text});
 }
 markers.sort((a,b)=>a.frame-b.frame);
 const stats={name,revision:p.edit.revision,format,width,height,fps,frames,seconds:sec(frames/fps),shots:beats.length,graphics,handleFrames:Math.round(padding*fps),markers,transitions,warnings};
 return {stats,beats,engine,layout};
}

// Recover a collection source only when the shot belongs to one verified camera take.
// Standalone versions can always use their local master.
function sources(p,warnings){
 const {fps,duration,sound}=p.cfg,master={file:p.raw,duration},base=b=>({
  image:{...master,at:b.start},audio:sound?{...master,at:b.start}:null
 });
 if(p.showcase||!fs.existsSync(p.f('assembly.json')))return base;
 const parent=path.dirname(p.root),collection=path.dirname(parent);
 const folded='Versão autónoma. Usei a cópia de montagem quando a origem já não estava disponível.';
 const fallback=b=>{if(!warnings.includes(folded))warnings.push(folded);return base(b)};
 if(path.basename(parent)!=='versions'||!fs.existsSync(path.join(collection,'lume-inbox.json')))return fallback;
 const record=read(safe(p.root,'assembly.json'));
 if(record.id!==path.basename(p.root)||record.plan.project!==path.basename(collection)||hash(record)!==hash(read(safe(p.root,'edit','source-map.json'))))return fallback;
 let head=0;
 const timeline=record.sourceMap.map(s=>{const frame=head;head+=s.frames;return {...s,frame}});
 const cache=new Map();
 function get(id){
  if(!cache.has(id)){
   const item=itemInfo(collection,id),file=original(collection,id);
   check(digest(file)===item.sha,'O material original mudou.');
   cache.set(id,{id,file,duration:item.duration,kind:item.kind});
  }
  return cache.get(id);
 }
 return b=>{
  const srcFrames=Math.max(1,Math.round((b.end-b.start)*fps));
  const frame=Math.round(b.start*fps),part=timeline.find(s=>s.frame<=frame&&s.frame+s.frames>=frame+srcFrames);
  if(!part)return fallback(b);
  const delta=b.start-part.frame/fps;
  try{
   const picture=get(part.source);
   const image=picture.kind==='audio'?base(b).image:{...picture,at:still(picture.file)?0:Math.max(0,part.start+delta),focus:part.focus};
   const audio=part.audio?{...get(part.audio),at:Math.max(0,part.audioStart+delta)}:null;
   return {image,audio};
  }catch{return fallback(b)}
 };
}
function picture(src,b,ctx,dest,fit,alpha=false){
 const {fps,width:w,height:h,handleFrames}=ctx;
 const speed=b.speed||1;
 const photo=still(src.file);
 const pad=photo||speed!==1?0:handleFrames;
 const srcFramesNeeded=Math.max(1,Math.round(b.frames*speed));
 const margin=handles(src.at,srcFramesNeeded,src.duration||0,fps,pad);
 check(photo||src.at+(b.frames/fps)*speed<=src.duration+1.01/fps,'Insufficient video duration in '+b.id);
 const outLength=speed!==1?b.frames:margin.length;
 const outInPoint=speed!==1?0:margin.inPoint;
 const args=photo?['-loop','1','-framerate',fps]:['-ss',margin.seek];
 const speedV=speed!==1&&!photo?'setpts=(PTS-STARTPTS)/'+speed+',':'';
 const filter=speedV+'fps='+fps+','+fit+',setsar=1,tpad=stop_mode=clone:stop_duration='+Math.ceil(outLength/fps+1)+',format='+(alpha?'yuva444p10le':'yuv422p10le');
 video([...args,...input(src.file),'-map','0:v:0','-vf',filter,'-an','-frames:v',outLength,'-c:v','prores_ks','-profile:v',alpha?'4444':'3','-threads',4,'-map_metadata','-1','-video_track_timescale',60000,dest]);
 const v=media(dest).streams[0];
 check(v.codec_name==='prores'&&+v.nb_frames===outLength&&v.width===w&&v.height===h,'Unexpected video frame count in '+b.id);
 return {seek:margin.seek,inPoint:outInPoint,length:outLength};
}
function soundFile(src,b,ctx,dest,db=0,fades=null){
 const {fps,handleFrames}=ctx;
 const speed=b.speed||1;
 const pad=speed!==1||fades?0:handleFrames;
 const srcFramesNeeded=Math.max(1,Math.round(b.frames*speed));
 const margin=handles(src.at,srcFramesNeeded,src.duration,fps,pad);
 const outLength=speed!==1?b.frames:margin.length;
 const outInPoint=speed!==1?0:margin.inPoint;
 const samples=Math.round(outLength*(48000/fps));
 check(src.at<src.duration,'Audio start is outside source duration.');
 const speedA=speed!==1?atempoChain(speed)+',':'';
 const fx='aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo,'+speedA+'apad=whole_len='+samples+',atrim=end_sample='+samples+(db?',volume='+db+'dB':'')+
  (fades?.in?',afade=t=in:d='+fades.in.toFixed(6):'')+(fades?.out?',afade=t=out:st='+(outLength/fps-fades.out).toFixed(6)+':d='+fades.out.toFixed(6):'');
 video(['-ss',margin.seek,...input(src.file),'-map','0:a:0','-af',fx,'-ar','48000','-ac','2','-map_metadata','-1','-c:a','pcm_s24le',dest]);
 const stream=media(dest).streams[0];
 check(+stream.duration_ts===samples&&stream.codec_name==='pcm_s24le','Unexpected audio sample count in '+b.id);
 return {seek:margin.seek,inPoint:outInPoint,length:outLength};
}
// Join the last frames of one shot with the first frames of the next, using every layer of both.
function joint(kind,length,from,to,ctx,dest){
 const {fps,width:w,height:h}=ctx,args=[],filters=[];let n=0;
 const side=(clips,label,start)=>{
  const marks=clips.map(c=>{
   // The intermediates are intra-only. Aim a quarter frame early so rounding never skips one.
   args.push('-ss',Math.max(0,(c.first+start-.25)/fps),...input(c.path));
   filters.push('['+n+':v]fps='+fps+',setpts=PTS-STARTPTS[s'+n+']');return '[s'+n++ +']';
  });
  filters.push((marks.length>1?marks.join('')+'overlay=format=yuv422p10,':marks[0])+'format=yuv422p10le,trim=end_frame='+length+',tpad=stop_mode=clone:stop=2,settb=1/60000['+label+']');
 };
 side(from.layers,'a',from.frames-length);side(to.layers,'b',0);
 filters.push('[a][b]xfade=transition='+kind+':duration='+(length/fps).toFixed(6)+':offset=0,fps='+fps+',format=yuv422p10le[v]');
 video([...args,'-filter_complex',filters.join(';'),'-map','[v]','-an','-frames:v',length,'-c:v','prores_ks','-profile:v','3','-threads',4,'-map_metadata','-1','-video_track_timescale',60000,dest]);
 const v=media(dest).streams[0];
 check(+v.nb_frames===length&&v.width===w&&v.height===h,'Unexpected transition length in '+path.basename(dest));
 return {inPoint:0,length};
}
function build(p,prepared,tmp){
 const {stats:t,beats,engine,layout}=prepared,{width:w,height:h,fps}=t;
 const lanes=[
  {lane:0,name:'V1 · Picture',kind:'Video',clips:[]},
  {lane:1,name:'V2 · B-roll',kind:'Video',clips:[]},
  {lane:2,name:'V3 · Graphics',kind:'Video',clips:[]},
  {lane:3,name:'V3 · Transitions',kind:'Video',clips:[]},
  {lane:4,name:'V4 · Overlays',kind:'Video',clips:[]},
  {lane:-1,name:p.showcase?'A1 · Mix':'A1 · Dialogue & Direct Sound',kind:'Audio',clips:[]},
  {lane:-2,name:'A2 · Music',kind:'Audio',clips:[]},
  {lane:-3,name:'A3 · SFX & Voiceover',kind:'Audio',clips:[]}
 ];
 const source=sources(p,t.warnings),info=new Map();
 function inspect(file){
  if(!info.has(file))info.set(file,media(file));
  return info.get(file);
 }
 // `cut` is the part of the shot on screen. The file keeps the rest for the transitions.
 function add(lane,b,file,src,make,cut={skip:0,frames:b.frames}){
  const track=typeof lane==='number'?lanes[lane]:lane,dest=path.join(tmp,'media',file);
  const {inPoint,length}=make(dest);
  const sourceStart=src&&cut.skip&&!still(src.file)?src.at+cut.skip*(b.speed||1)/fps:src?.at;
  track.clips.push({id:b.id,name:b.id+' · '+track.name.split(' · ')[1],file,at:b.frame+cut.skip,inPoint:inPoint+cut.skip,frames:cut.frames,length,sourceStart,sourceId:src?.id,sha256:digest(dest)});
  return {path:dest,first:inPoint};
 }
 const fit=(src,b,insert)=>{
  const v=inspect(src.file).streams.find(x=>x.codec_type==='video');
  check(v&&!isHDR(v),'Convert HDR source to SDR before creating an editable NLE timeline.');
  if(src.focus)return layoutGraph(w,h,{x:src.focus[0],y:src.focus[1]});
  if(insert)return layoutGraph(w,h,{x:.5,y:.5});
  if(layout&&b.focal)return layoutGraph(w,h,b.focal);
  return 'scale='+w+':'+h+':force_original_aspect_ratio=decrease:force_divisible_by=2,pad='+w+':'+h+':(ow-iw)/2:(oh-ih)/2:color=0x121212';
 };
 const joins=new Map((t.transitions||[]).map(x=>[x.id,x]));
 const cutAt=i=>i<beats.length?beats[i].frame+(joins.get(beats[i].id)?.before||0):t.frames;
 const composed=[],voices=[lanes[5]];
 for(const [i,b] of beats.entries()){
  const cut={skip:cutAt(i)-b.frame,frames:cutAt(i+1)-cutAt(i)},layers=[];
  const key=String(i+1).padStart(5,'0'),{image,audio}=source(b);
  layers.push(add(0,b,'v1-'+key+'.mov',image,dest=>picture(image,b,t,dest,fit(image,b,false)),cut));
  if(b.asset){
   const file=asset(p.root,'B-roll',b.asset);
   check(fs.existsSync(file),'Falta '+b.asset+' em B-roll.');
   const src={file,at:still(file)?0:b.offset,duration:still(file)?null:+inspect(file).format.duration};
   layers[0]=add(1,b,'v2-'+key+'.mov',src,dest=>picture(src,b,t,dest,fit(src,b,true)),cut);
  }
  if(t.graphics){
   const folder=path.join(tmp,'graphics-'+key);
   fs.mkdirSync(folder);
   const project=layout?{...p,cfg:{...p.cfg,layout:layout.layout}}:p;
   if(overlay(project,b,folder,engine))layers.push(add(2,b,'v3-'+key+'.mov',null,dest=>{
    const layer=path.join(folder,'overlay.mov'),v=media(layer).streams[0];
    check(v.width===w&&v.height===h&&+v.nb_frames===b.frames&&/yuva|gbrap|rgba|argb|bgra/.test(v.pix_fmt),'Verifica a transparência da camada '+b.id);
    fs.renameSync(layer,dest);return {inPoint:0,length:b.frames};
   },cut));
   fs.rmSync(folder,{recursive:true,force:true});
  }
  composed.push({layers,frames:b.frames});
  if(audio)voice(b,i,key,audio);
 }
 for(const [i,b] of beats.entries()){
  const x=joins.get(b.id);
  if(x?.rendered)add(3,{id:b.id,frame:x.frame,frames:x.frames},'vt-'+String(i+1).padStart(5,'0')+'.mov',null,dest=>joint(x.kind,x.frames,composed[i-1],composed[i],t,dest));
 }
 // J-cuts, L-cuts and crossfades overlap, so they take the first dialogue track that is free.
 function voice(b,i,key,audio){
  const speed=b.speed||1,before=(joins.get(b.id)?.frames||0)/fps,after=(joins.get(beats[i+1]?.id)?.frames||0)/fps;
  const lead=Math.min(Math.round(Math.min(b.audioLead||0,b.start)/speed*fps),b.frame);
  const room=Math.max(0,p.cfg.duration-b.end);
  const trail=Math.min(Math.floor(Math.min(b.audioTrail||0,room)/speed*fps+1e-5),t.frames-b.frame-b.frames);
  const clip={id:b.id,frame:b.frame-lead,frames:b.frames+lead+trail,speed};
  // Sound outside the shot comes from the project master, which holds what plays around the cut.
  const src=lead||trail?{file:p.raw,duration:p.cfg.duration,at:Math.max(0,b.start-lead*speed/fps)}:audio;
  const long=clip.frames/fps/2;
  const fades={in:Math.min(long,Math.max(before,lead?Math.min(.06,lead/fps/2):0)),out:Math.min(long,Math.max(after,trail?Math.min(.08,trail/fps/2):0))};
  let track=voices.find(l=>{const last=l.clips.at(-1);return !last||last.at+last.frames<=clip.frame});
  if(!track){track={name:'A1 · Dialogue & Direct Sound '+(voices.length+1),kind:'Audio',clips:[]};voices.push(track)}
  add(track,clip,'a1-'+key+'.wav',src,dest=>soundFile(src,clip,t,dest,0,fades.in||fades.out?fades:null));
 }
 const allocLane=(kind,baseName,atFrame,baseIdx,step)=>{
  const same=lanes.filter(l=>l.kind===kind&&(step>0?l.lane>=lanes[baseIdx].lane:l.lane<=lanes[baseIdx].lane));
  for(const l of same){
   const last=l.clips.at(-1);
   if(!last||last.at+last.frames<=atFrame)return lanes.indexOf(l);
  }
  const nextLaneNum=step>0?Math.max(...same.map(l=>l.lane))+1:Math.min(...same.map(l=>l.lane))-1;
  const idx=lanes.length;
  lanes.push({lane:nextLaneNum,name:`${baseName} ${same.length+1}`,kind,clips:[]});
  return idx;
 };
 const sortedOverlays=[...(p.edit.overlays||[])].sort((a,b)=>a.start-b.start);
 for(const [i,o] of sortedOverlays.entries()){
  const file=asset(p.root,'B-roll',o.asset);
  check(fs.existsSync(file),'Missing overlay media: '+o.asset);
  const atFrame=Math.max(0,Math.round(o.start*fps));
  const src={file,at:still(file)?0:(o.offset||0),duration:still(file)?null:+inspect(file).format.duration};
  // The render lets a short overlay end early. Do the same here.
  const available=src.duration===null?Infinity:Math.floor((src.duration-src.at)*fps+1e-5);
  const rawOvFrames=Math.min(t.frames-atFrame,Math.round((o.end-o.start)*fps),available);
  if(atFrame>=t.frames||rawOvFrames<1)continue;
  const clip={id:o.id,frame:atFrame,frames:rawOvFrames};
  const box=overlayBox(o,w,h),seen=[Math.min(box.ow,w-box.x),Math.min(box.oh,h-box.y)];
  if(seen.some(n=>n<1))continue;
  const crop=fit(src,clip,true),pixels=inspect(file).streams.find(x=>x.codec_type==='video').pix_fmt;
  const opacity=o.opacity??1,full=!box.x&&!box.y&&box.ow>=w&&box.oh>=h;
  const alpha=!full||opacity<.999||/yuva|gbrap|rgba|bgra|argb|abgr|ya8|ya16|pal8/.test(pixels);
  // Same geometry as the render, on a transparent canvas that any editor can place as is.
  const placed='scale='+box.ow+':'+box.oh+':force_original_aspect_ratio=increase,crop='+box.ow+':'+box.oh+',format=rgba'+
   (opacity<.999?',colorchannelmixer=aa='+opacity.toFixed(3):'')+',crop='+seen.join(':')+':0:0,pad='+w+':'+h+':'+box.x+':'+box.y+':color=black@0';
  const laneIdx=allocLane('Video','V4 · Overlays',atFrame,4,1);
  add(laneIdx,clip,'v4-'+String(i+1).padStart(4,'0')+'.mov',src,dest=>picture(src,clip,t,dest,alpha?placed:crop,alpha));
 }
 const score=p.edit.score;
 if(score){
  const file=safe(p.root,'references',score.file);
  check(digest(file)===score.sha,'Music track file changed.');
  const src={file,at:score.offset,duration:+inspect(file).format.duration};
  const bed={id:'music',frame:0,frames:t.frames};
  add(6,bed,'a2-music.wav',src,dest=>soundFile(src,bed,t,dest,score.gain));
  t.musicGainDb=score.gain;
 }
 const sortedAudio=[...(p.edit.audioTracks||[])].sort((a,b)=>a.at-b.at);
 for(const [i,a] of sortedAudio.entries()){
  const file=audioAsset(p.root,a.asset);
  check(fs.existsSync(file),'Missing audio track: '+a.asset);
  const dur=+inspect(file).format.duration;
  const start=a.start??0,end=Math.min(dur,a.end??dur);
  if(start>=dur||end<=start)continue;
  const atFrame=Math.max(0,Math.round(a.at*fps));
  const rawAFrames=Math.min(t.frames-atFrame,Math.round((end-start)*fps));
  if(atFrame>=t.frames||rawAFrames<1)continue;
  const src={file,at:start,duration:dur};
  const clip={id:a.id,frame:atFrame,frames:rawAFrames};
  const laneIdx=allocLane('Audio','A3 · SFX & Voiceover',atFrame,7,-1);
  add(laneIdx,clip,'a3-'+String(i+1).padStart(4,'0')+'.wav',src,dest=>soundFile(src,clip,t,dest,a.gainDb||0));
 }
 voices.slice(1).forEach((l,i)=>{l.lane=Math.min(...lanes.map(x=>x.lane))-1;lanes.splice(6+i,0,l)});
 t.tracks=lanes.filter(l=>l.clips.length);
 t.direction=beats.map(({id,frame,frames,title,label,motion,effect,grade,lut,speed,transition,transitionDuration,audioLead,audioTrail,placement,focus,captions,gainDb,brightness,contrast,saturation,sharpen,gamma})=>({id,frame,frames,title,label,motion,effect,grade,lut,speed,transition,transitionDuration,audioLead,audioTrail,placement,focus,captions,gainDb,brightness,contrast,saturation,sharpen,gamma}));
 t.mix=p.edit.mix;
 if(p.edit.overlays?.length)t.overlays=p.edit.overlays;
 validateTimeline(t);
 return p.showcase?p.cues:subtitles(beats,fps);
}

function links(t,root,dest,prefix){
 const files=[];
 const save=(ext,data)=>{const name=prefix+'.'+ext;write(path.join(dest,name),data);files.push(name)};
 if(t.format==='premiere'||t.format==='all')save('xml',premiere(t,root));
 if(t.format==='finalcut'||t.format==='all')save('fcpxml',fcpxml(t,root));
 if(t.format==='otio'||t.format==='all')save('otio',otio(t,root));
 return files;
}
export function relink(folder){
 const root=path.resolve(folder),t=read(safe(root,'timeline.json'));
 check(t.schema==='lume.timeline.1'&&timelineFormats.includes(t.format)&&t.format!=='resolve','Para OTIOZ basta importar o próprio arquivo.');
 validateTimeline(t);
 for(const track of t.tracks)for(const c of track.clips){
  check(digest(safe(root,'media',c.file))===c.sha256,'Ficheiro alterado · '+c.file);
 }
 return {folder:root,files:links(t,root,root,'Nooncut-'+token())};
}
function guide(t,files){
 const lines=['Nooncut · Projeto editável','',t.width+' × '+t.height+' · '+t.fps+' fps · '+t.frames+' fotogramas',''];
 if(files.includes('Nooncut.otioz'))lines.push('DaVinci Resolve · File > Import > Timeline. Seleciona Nooncut.otioz. O arquivo inclui os ficheiros usados. Confirma a resolução e os fps na importação.');
 if(files.includes('Nooncut.xml'))lines.push('Premiere Pro · File > Import. Escolhe Nooncut.xml (Final Cut Pro 7 XML).');
 if(files.includes('Nooncut.fcpxml'))lines.push('Final Cut Pro · File > Import > XML. Escolhe Nooncut.fcpxml.');
 if(files.includes('Nooncut.otio'))lines.push('OpenTimelineIO · Abre Nooncut.otio numa aplicação compatível.');
 if(t.format!=='resolve')lines.push('Transporta a pasta completa. Se a moveres, volta a ligar os ficheiros em media ou executa nooncut relink "PASTA" para obter novas sequências com caminhos locais.');
 lines.push('',...t.tracks.map(tr=>tr.name+' · '+tr.clips.length), '');
 if(files.includes('Captions.srt'))lines.push('Import Captions.srt starting at 00:00:00. If using the baked graphics overlay with captions, avoid duplicating subtitles.');
 if(t.graphics)lines.push('A pista de grafismo é uma camada transparente por plano. Para alterar o texto, volta ao Nooncut ou recria o título no editor.');
 lines.push(...t.warnings,'','Confirma a primeira e a última imagem, os cortes, a cadência, o som e a leitura das legendas. A transferência não aprova nem publica o filme.');
 return lines.join('\n')+'\n';
}
export function timeline(folder,opt={}){
 const p=load(folder),prepared=prepare(p,opt),t=prepared.stats;
 if(opt['dry-run'])return {...t,dryRun:true};
 check(digest(p.raw)===p.cfg.sha,'A origem do projeto mudou.');
 const root=p.f('exports');
 if(!fs.existsSync(root))fs.mkdirSync(root);
 safe(p.root,'exports');
 const name='timeline-'+token(),dest=path.join(root,name),tmp=fs.mkdtempSync(path.join(root,'.prepare-'));
 try{
  fs.mkdirSync(path.join(tmp,'media'));
  const srt=build(p,prepared,tmp);
  const files=links(t,dest,tmp,'Nooncut');
  if(t.format==='resolve'||t.format==='all'){
   write(path.join(tmp,'content.otio'),otio(t,null));
   run(py,[path.join(app,'otio_bundle.py'),tmp]);
   fs.unlinkSync(path.join(tmp,'content.otio'));
   if(t.format==='resolve')fs.rmSync(path.join(tmp,'media'),{recursive:true,force:true});
   files.unshift('Nooncut.otioz');
  }
  if(srt?.trim()){write(path.join(tmp,'Captions.srt'),srt);files.push('Captions.srt')}
  if(!p.showcase)check(hash(open(p.root).edit)===hash(p.edit),'Project changed during timeline export.');
  write(path.join(tmp,'timeline.json'),{schema:'lume.timeline.1',...t});
  write(path.join(tmp,'README.txt'),guide(t,files));
  renameSafe(tmp,dest);
  return {folder:dest,file:path.join(dest,files[0]),files,revision:t.revision,fps:t.fps,frames:t.frames,seconds:t.seconds,tracks:t.tracks.map(tr=>({name:tr.name,clips:tr.clips.length})),warnings:t.warnings};
 }finally{if(fs.existsSync(tmp))fs.rmSync(tmp,{recursive:true,force:true})}
}
