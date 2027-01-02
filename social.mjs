import fs from 'node:fs';
import path from 'node:path';
import {open,gates,check,media,video,write,sec,input,digest,fastDigest,renameSafe,hash,mkdir,read,codecSpec} from './core.mjs';
import {gallery} from './gallery.mjs';
import {reviewLayouts} from './preview.mjs';
import {render} from './render.mjs';
import {working,tidy} from './tidy.mjs';
import {presets,resolveTargets,shapes,framing,layoutGraph,dimensions,blueprint} from './layouts.mjs';

const videoStream=m=>m.streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic);
const audioStream=m=>m.streams.find(s=>s.codec_type==='audio');
function rate(s){
 const [a,b]=String(s).split('/').map(Number);
 return a/(b||1);
}
function outputRate(v,minimum){
 const native=rate(v.avg_frame_rate)||rate(v.r_frame_rate)||30;
 return Math.max(minimum,[24,25,30,50,60].reduce((a,b)=>Math.abs(native-b)<Math.abs(native-a)?b:a));
}
function variant(source,file,layout,isProject,limit){
 const meta=media(source),v=videoStream(meta),a=audioStream(meta);
 const {width:w,height:h,minFPS}=layout;
 const duration=Number(v.duration||meta.format.duration),fps=outputRate(v,minFPS);
 const filter=isProject?'setsar=1':layoutGraph(w,h,layout,...dimensions(v));
 const cs=codecSpec('review',{codec:'h264'});
 const graph='[0:'+v.index+']'+filter+',fps='+fps+(cs.hwVf||',format=yuv420p')+'[v]';
 const bitrate=limit?Math.min(15000,Math.floor((limit*.93*8/1000)/duration)-192):fps>30?20000:15000;
 check(bitrate>800,'Vídeo demasiado longo para o orçamento de tamanho.');
 const tmp=file+'.partial.mp4';
 const canCopy=isProject&&v.width===w&&v.height===h&&v.pix_fmt==='yuv420p'&&v.codec_name==='h264'&&Math.abs(rate(v.avg_frame_rate)-fps)<.01&&(!a||(a.codec_name==='aac'&&+a.sample_rate===48000))&&(!limit||fs.statSync(source).size<=limit);
 if(canCopy){
  video([...input(source),'-map','0:'+v.index,...(a?['-map','0:'+a.index]:['-an']),'-c','copy','-map_metadata','-1','-map_chapters','-1','-movflags','+faststart',tmp]);
 }else{
  const targetSamples=Math.round(duration*48000);
  video([...cs.hwIn,...input(source),'-filter_complex',graph,'-map','[v]',...(a?['-map','0:'+a.index,'-af','aresample=48000:async=1:first_pts=0,apad=whole_len='+targetSamples+',atrim=end_sample='+targetSamples+',asetpts=PTS-STARTPTS','-ar',48000,'-ac',2,'-c:a','aac','-b:a','192k']:['-an']),
   ...cs.codec,'-g',fps*2,'-maxrate',bitrate+'k','-bufsize',2*bitrate+'k','-t',duration,
   '-map_metadata','-1','-map_chapters','-1','-movflags','+faststart',tmp]);
 }
 const final=media(tmp),out=videoStream(final),sound=audioStream(final);
 const driftMs=sound?sec(1000*Math.abs(+out.duration- +sound.duration)):null;
 check(out.width===w&&out.height===h&&out.pix_fmt==='yuv420p'&&out.codec_name==='h264'&&Math.abs(rate(out.avg_frame_rate)-fps)<.01,'Perfil de vídeo inesperado.');
 check(!a||(sound?.codec_name==='aac'&&+sound.sample_rate===48000&&driftMs<=Math.max(46,1020/fps)),'Sincronização ou formato de áudio inválido.');
 check(Math.abs(+out.duration-duration)<1.1/fps,'Alteração inesperada da duração.');
 check(!limit||+final.format.size<=limit,'Ficheiro demasiado grande para este destino.');
 if(process.env.LUME_STRICT_VERIFY==='1')video(['-xerror',...input(tmp),'-map','0:v','-map','0:a?','-f','null','-']);
 renameSafe(tmp,file);
 video(['-ss',Math.min(1.08,duration*.4),...input(file),'-frames:v',1,'-vf','scale=432:-2','-q:v',2,file.replace(/\.mp4$/,'.jpg')]);
 const {top:T,bottom:B,left:L,right:R}=layout;
 const rect=(x,y,w,h,c='black@0.60',t='fill')=>'drawbox=x=iw*'+x+'/100:y=ih*'+y+'/100:w=iw*'+w+'/100:h=ih*'+h+'/100:color='+c+':t='+t;
 const bars=[rect(0,0,100,T),rect(0,100-B,100,B),rect(0,T,L,100-T-B),rect(100-R,T,R,100-T-B),rect(L,T,100-L-R,100-T-B,'0xf7e4ae@0.94',2)];
 video(['-ss',Math.min(1.08,duration*.4),...input(file),'-frames:v',1,'-vf','scale=432:-2,'+bars.join(','),'-q:v',2,file.replace(/\.mp4$/,'.guide.jpg')]);
 return {width:w,height:h,fps,safePercent:{top:T,bottom:B,left:L,right:R},audio:sound?'AAC 48 kHz':null,seconds:sec(+out.duration),driftMs,bytes:+final.format.size,sha256:digest(file)};
}
export async function social(root,opt={}){
 const original=path.resolve(root),isProject=fs.statSync(original).isDirectory(),p=isProject?open(original):null;
 const ids=resolveTargets(opt.targets),fr=framing(opt.focus);
 check(!opt.fit,'Usa os enquadramentos por plano em edit/social.json.');
 let source=original;
 if(p){
  check(gates(p).final,'É preciso aprovar a versão final desta montagem.');
  const r=p.edit.render;
  source=p.f('exports','review-'+r.key+'.mp4');
  check(digest(source)===r.sha,'A revisão aprovada foi alterada.');
 }else check(/\.(mp4|mov|mkv|webm|m4v)$/i.test(source),'Indica um vídeo local ou um projeto Nooncut.');
 const m=media(source),v=videoStream(m),seconds=Number(v?.duration||m.format.duration);
 check(v&&Number.isFinite(seconds)&&seconds>0,'Vídeo inválido.');
 check(!['smpte2084','arib-std-b67'].includes(v.color_transfer),'Este exportador requer uma fonte SDR.');
 const identity=p?p.edit.render.sha:digest(source);
 const base=p?p.f('exports','social'):path.join(path.dirname(source),path.parse(source).name+'-social');
 const [sw,sh]=dimensions(v);
 const rawPlan=p?blueprint(p,ids,opt.focus):ids.map(id=>{
  const target=presets[id],layout={...shapes[target.shape],...fr};
  return {id,...target,layout,review:Math.abs((sw/sh)/(layout.width/layout.height)-1)>.014?['ficheiro já montado']:[]};
 });
 const plan=rawPlan.map(t=>({...t,skip:t.limit&&seconds>t.limit+.001?'Excede '+t.limit+' s neste perfil. Prepara um corte mais curto.':t.review.length?'Prepara planos nativos ou indica o foco para '+t.review.join(', ')+'. Em vídeos já montados usa o projeto original.':null}));
 if(p&&plan.some(t=>!t.skip))await reviewLayouts(p,plan);
 if(opt.dryRun)return {seconds,plan};
 const batch=hash([identity,ids,fr,p?.edit.revision]).slice(0,10);
 mkdir(base);
 const dir=fs.mkdtempSync(path.join(base,batch+'-'));
 const results=[],manifest=path.join(dir,'manifest.json'),renders=new Map(),outputs=new Map();
 const report={mode:p?'from-project':'from-file',sourceSHA256:identity,seconds,results};
 const save=()=>write(manifest,report);
 save();
 const done=p?working(p):()=>{};
 try{
 for(const {id,name,shape,layout,skip,maxBytes} of plan){
  if(skip){results.push({id,name,status:'skipped',reason:skip});save();continue}
  const filename=id+'.mp4',dest=path.join(dir,filename),designKey=hash(layout),copyKey=designKey+'-'+(maxBytes||0);
  try{
   if(p&&!renders.has(designKey))renders.set(designKey,await render(p,p.edit.render.engine,false,layout,{codec:'h264'}));
   const rendered=renders.get(designKey);
   let proof=outputs.get(copyKey);
   if(proof){
    for(const ext of ['.mp4','.jpg','.guide.jpg'])fs.copyFileSync(path.join(dir,proof.id+ext),path.join(dir,id+ext),fs.constants.COPYFILE_EXCL);
   }else{
    const data=variant(rendered?.file||source,dest,layout,isProject,maxBytes);
    proof={id,data};outputs.set(copyKey,proof);
   }
   if(rendered)fs.copyFileSync(rendered.file.replace(/\.mp4$/,'.srt'),path.join(dir,id+'.srt'));
   results.push({id,name,status:'ready',file:filename,poster:id+'.jpg',guide:id+'.guide.jpg',...proof.data});
  }catch(err){results.push({id,name,status:'error',reason:err.message});}
  save();
 }
 }finally{done()}
 // Each target has its own copy by now.
 if(p)try{tidy(open(p.root))}catch{}
 report.ready=results.filter(r=>r.status==='ready').length;
 report.skipped=results.filter(r=>r.status==='skipped').length;
 report.errors=results.filter(r=>r.status==='error').length;save();
 if(report.ready)write(path.join(dir,'compare.html'),gallery(results));
 if(report.errors)throw Error('Falha em '+report.errors+' destino(s). Ver '+manifest+' · '+results.find(r=>r.status==='error').reason);
 return {dir,manifest,ready:report.ready,skipped:report.skipped,results};
}
