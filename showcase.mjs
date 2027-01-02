import {childEnv} from './privacy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {check,read,write,hash,digest,mkdir,defaults,validStyle,media,ff,video,input,playwright,chrome,sec,app} from './core.mjs';
import {meter} from './finish.mjs';
import {profiles} from './layouts.mjs';
import {capture,rectangle,source,validateStep} from './capture.mjs';
import {reviewPage} from './review.mjs';
import {directionPlan,envelope,layerData} from './direction.mjs';
import {registerPrint} from './print.mjs';
import {look} from './audiences.mjs';
import {checkCopy,requireCopy} from './copy.mjs';
import {mountType,typography,stack} from './type.mjs';
import {languageKit,lang} from './language.mjs';
import {kinetics} from './kinetic.mjs';
import {stage} from './stage.mjs';
import {filmCheck} from './film-check.mjs';
import {compose} from './showcase-scene.mjs';

const fps=30;
const plain=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n*24&&lang.length(s)<=n;
const html=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const time=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
export function storyboard(plan,target='youtube'){
 check(plan.brand!=='[Marca]','Substitui a marca provisória no guião.');
 const profile=profiles().find(x=>x.id===target);
 check(profile&&plain(plan.brand,55)&&Array.isArray(plan.scenes)&&plan.scenes.length>0&&plan.scenes.length<=90,'Indica um destino, a marca e entre 1 e 90 cenas.');
 const style=validStyle({...defaults,...(plan.profile?look(plan.profile,plan.variation):{}),...plan.style});
 check((!plan.viewport||Array.isArray(plan.viewport)&&plan.viewport.length===2&&plan.viewport.every(n=>Number.isInteger(n)&&n>=320&&n<=2560))&&[1,1.5,1.65,2].includes(plan.scale??1.5),'Viewport ou escala inválida.');
 const ids=new Set(),cues=[],timeline=[];let frames=0;
 for(const scene of plan.scenes){
  const {id,duration,title,card,steps=[],line,speech=[0,duration]}=scene;
  if(scene.settle!==undefined)check(Number.isInteger(scene.settle)&&scene.settle>=0&&scene.settle<=15000,'Espera inválida.');
  check(typeof id==='string'&&/^[a-z][a-z0-9_-]{0,42}$/.test(id)&&!ids.has(id)&&!['constructor','prototype'].includes(id),'Usa IDs curtos, únicos e estáveis.');
  ids.add(id);
  check(plain(title,80)&&title.split('\n').length<=2&&(!line||plain(line,180))&&(!scene.subtitle||plain(scene.subtitle,110)),'Revê o título ou a fala de '+id);
  check(Number.isFinite(duration)&&duration>=.5&&duration<=120&&Math.abs(Math.round(duration*fps)-duration*fps)<.0001,'A duração deve corresponder a fotogramas inteiros a 30 fps.');
  check(Array.isArray(speech)&&speech.length===2&&speech.every(Number.isFinite)&&speech[0]>=0&&speech[0]<speech[1]&&speech[1]<=duration,'Tempos da voz fora de '+id);
  check(Array.isArray(steps)&&(!card||['open','close'].includes(card))&&!(card&&scene.media),'Tipo de cena inválido.');
  if(card||scene.media)check(!steps.length&&!scene.url,'Não combines ações e imagens importadas.');
  else check(plain(scene.expect,500),'Define o seletor de confirmação expect em '+id);
  let last=-1;
  for(const step of steps){validateStep(step,duration,last);last=step.at}
  for(const view of [scene.view,...Object.values(scene.views||{}),...(scene.focus&&typeof scene.focus!=='string'?[scene.focus]:[])]){
   if(view===undefined)continue;
   check(rectangle(view)||Array.isArray(view)&&view.length&&view.every((v,i)=>Array.isArray(v)&&v.length===5&&rectangle(v.slice(1))&&Number.isFinite(v[0])&&v[0]>=0&&v[0]<=duration&&(!i||view[i-1][0]<v[0])),'Câmara fora de campo em '+id);
  }
  const at=frames/fps;
  if(line)cues.push((cues.length+1)+'\n'+time(at+speech[0])+' --> '+time(at+speech[1])+'\n'+line+'\n');
  timeline.push({id,at:sec(at),title,duration,line,source:card|| (scene.media?'file':'browser'),checks:steps.length});
  frames+=Math.round(duration*fps);
 }
 const duration=frames/fps;
 check(duration<=1200&&(!profile.limit||duration<=profile.limit),'Reduz a duração para este destino.');
 return {profile,frames,duration,timeline,style,cues:cues.join('\n'),...directionPlan(plan,profile)};
}
function encoder(dir,out){
 const proc=spawn(ff,['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','15','-threads','6',out],{cwd:dir,env:childEnv(),windowsHide:true,stdio:['pipe','ignore','pipe']});
 let err='';proc.stderr.on('data',b=>err+=b);proc.stdin.on('error',()=>{});
 const complete=once(proc,'close');
 return {async add(data){check(!proc.stdin.destroyed,'O codificador parou. '+err.slice(-160));if(!proc.stdin.write(data))await once(proc.stdin,'drain')},
  async close(){proc.stdin.end();const [code]=await complete;check(code===0,'Codificação incompleta. '+err.slice(-450))},stop:()=>proc.kill()};
}
function audio(plan,dir,cache,duration){
 if(!plan.voice&&!plan.music)return null;
 const file=path.join(cache,'mix-'+randomUUID()+'.wav');
 const inputs=[plan.voice,plan.music].filter(Boolean).flatMap(x=>input(source(dir,x)));
 const base='aresample=48000,aformat=channel_layouts=stereo,apad,atrim=duration='+duration+',asetpts=PTS-STARTPTS';
 const bed=base+',afade=t=in:d=0.26,afade=t=out:st='+Math.max(0,duration-1)+':d=1';
 const graph=plan.voice&&plan.music?'[0:a]'+base+',highpass=f=65,asplit=2[v][key];[1:a]'+bed+',volume=-12dB[m];[m][key]sidechaincompress=threshold=0.035:ratio=4:attack=30:release=420[duck];[v][duck]amix=inputs=2:normalize=0[out]':'[0:a]'+(plan.voice?base:bed)+'[out]';
 video([...inputs,'-filter_complex',graph,'-map','[out]','-c:a','pcm_f32le',file]);
 const measured=meter(file);
 const values=[measured.lufs,measured.truePeakDb,measured.rangeLU,measured.threshold,measured.offset];
 check(values.every(Number.isFinite),'Áudio em silêncio ou demasiado curto para normalizar.');
 const filter='loudnorm=I=-16:TP=-1.5:LRA=11:measured_I='+values[0]+':measured_TP='+values[1]+':measured_LRA='+values[2]+':measured_thresh='+values[3]+':offset='+values[4]+':linear=true,aresample=48000,apad,atrim=duration='+duration;
 return {file,args:[...input(file),'-map','0:v','-map','1:a','-af',filter,'-ar',48000,'-b:a','224k','-c:a','aac']};
}
export async function showcase(root,filename,opt={}){
 check(root&&filename,'Usa nooncut showcase PASTA plano.json --dry-run');
 check(['capture','render','preview','dry-run'].filter(k=>opt[k]).length<=1,'Escolhe uma etapa de cada vez.');
 const plan=read(filename),dir=path.dirname(path.resolve(filename));
 const {timeline,profile,duration,frames,style,cues,tracks,issues}=storyboard(plan,opt.target||plan.target),copy=checkCopy(plan),info={target:profile.id,frames,duration,timeline,issues,copy};
 const locale=lang.locale(plan.lang||opt.lang);
 const samples=new Map([[locale,[plan.brand,plan.tag,plan.cta,plan.destination]]]);
 const add=(key,...strings)=>{const id=lang.locale(key||locale);if(!samples.has(id))samples.set(id,[]);samples.get(id).push(...strings)};
 plan.scenes.forEach((s,i)=>{
  add(s.lang,s.title,s.line,s.label,s.subtitle);
  for(const l of tracks[i])if(l.kind==='text')add(l.lang||s.lang,l.text);
 });
 const reports=Array.from(samples,([key,strings])=>typography(style,strings,key));
 const stacks=Object.fromEntries(reports.map(r=>[r.locale,stack(r)]));
 info.typography=reports;
 for(const r of reports)if(r.review)issues.push({kind:'check-font-coverage',locale:r.locale,missing:r.missing,unavailable:r.unavailable});
 if(opt.render)requireCopy(copy);
 const signatures={};
 for(const name of new Set([plan.voice,plan.music,plan.logo,...plan.scenes.map(s=>s.media),...tracks.flat().filter(l=>l.kind==='film').map(l=>l.file)].filter(Boolean))){
  const file=source(dir,name);signatures[name]=digest(file);
  if(name===plan.voice||name===plan.music){
   const m=media(file);check(m.streams.some(x=>x.codec_type==='audio'),'Falta uma pista de áudio.');
   if(name===plan.voice)check(+m.format.duration<=duration+.04,'A locução ultrapassa o fim. Ajusta as cenas.');
  }
 }
 if(plan.logo)check(/\.(png|webp|jpe?g)$/i.test(plan.logo),'Usa um logótipo PNG, WebP ou JPEG.');
 const fingerprint=hash([plan.url,plan.mask,plan.viewport,plan.scale,plan.scenes.filter(s=>!s.card).map(({id,media,url,ready,center,settle,steps,expect,focus,mask,offset,duration})=>[id,media,signatures[media],url,ready,center,settle,steps,expect,typeof focus==='string'?focus:null,mask,offset,media?duration:null])]);
 const base=path.resolve(root,'showcase'),bin=path.join(base,'captures',fingerprint.slice(0,24)),file=path.join(bin,'shots.json');
 if(opt['dry-run']||(!opt.capture&&!opt.render&&!opt.preview))return {...info,cached:fs.existsSync(file),next:'--capture'};
 if(opt.capture){
  const take=randomUUID().replaceAll('-','').slice(0,16),rush=path.join(bin,take);
  mkdir(rush);
  const shots=await capture(plan,dir,rush,opt);
  write(file,{take,shots,fingerprint});
  return {...info,proof:Object.entries(shots).map(([id,s])=>({id,images:s.frames.length,verified:s.verified??'media'})),next:'--preview'};
 }
 check(fs.existsSync(file),'Faz --capture com a versão atual das ações.');
 const {take,shots,fingerprint:captured}=read(file);
 check(captured===fingerprint&&/^[0-9a-f]{16}$/.test(take),'Repete --capture.');
 const rush=path.join(bin,take);
 for(const scene of plan.scenes.filter(s=>!s.card)){
  const s=shots[scene.id];
  check(s?.frames?.length&&(s.media||s.verified),'Falta confirmar '+scene.id);
  for(const f of s.frames)check(/^[a-z0-9_-]+\.jpg$/.test(f.file)&&digest(path.join(rush,f.file))===f.sha,'As capturas mudaram. Repete --capture.');
  if(s.focus)check(rectangle(s.focus),'O foco não cabe no ecrã. Centra o elemento antes de capturar.');
 }
 const renderer=hash(['showcase-scene.mjs','stage.mjs','kinetic.mjs','direction.mjs','audiences.mjs','type.mjs','language.mjs','typefaces/coverage.json','typefaces/world.json','typefaces/manifest.json','print.mjs'].map(n=>digest(path.join(app,n))));
 const vol=tracks.flat().some(l=>l.kind==='wave'||l.pulse)?envelope(plan,dir,duration):[];
 const revision=hash([renderer,locale,stacks,plan,profile,signatures,shots]).slice(0,16);
 const out=path.join(base,profile.id,revision),cache=path.join(base,'cache');
 const board=path.join(out,'storyboard.html'),review=path.join(out,'review.mp4');
 if(opt.render)check(opt.approved===revision&&fs.existsSync(board),'Revê --preview e indica --approved com a revisão aceite do storyboard.');
 mkdir(out);mkdir(cache);
 const logo=plan.logo?'data:image/'+path.extname(plan.logo).slice(1).replace(/^jpg$/,'jpeg')+';base64,'+fs.readFileSync(source(dir,plan.logo),'base64'):null;
 const settings={locale,stacks,brand:plan.brand,tag:plan.tag,style,total:plan.scenes.length,profile,caption:style.captions};
 const rendered=[],reused=[],files=[],tiles=[];
 const browser=await playwright().launch({executablePath:chrome});
 try{
  const page=await browser.newPage({offline:true});
  await mountType(page,style,{families:[...new Set(reports.flatMap(r=>r.families))]});
  await page.addScriptTag({content:'window.lumeText=('+languageKit.toString()+')()'});await page.evaluate(registerPrint);
  await page.addScriptTag({content:'window.lumeMotion=('+kinetics.toString()+')()'});
  await page.evaluate(compose,{...settings,logo});
  if(tracks.some(x=>x.length))await page.evaluate(stage,{...settings,logo,volume:vol});
  for(const [i,scene] of plan.scenes.entries()){
   const shot=shots[scene.id]||{frames:[],events:[]};
   const layers=tracks[i],abs=timeline[i].at;
   const deps=layers.map(l=>l.kind==='capture'?shots[l.from]:l.kind==='film'?signatures[l.file]:null);
   const key=hash([renderer,settings,signatures[plan.logo],i,scene,shot,layers,deps,layers.some(l=>l.kind==='wave'||l.pulse)?[abs,hash(vol)]:null]);
   const target=key.slice(0,32)+'.mp4',dst=path.join(cache,target),receipt=dst+'.json';
   files.push("file '"+target+"'");
   const count=Math.round(scene.duration*fps);
   if(opt.render&&fs.existsSync(dst)&&fs.existsSync(receipt)){
    const prior=read(receipt);
    if(prior.key===key&&prior.sha===digest(dst)&&+media(dst).streams[0].nb_frames===count){
     for(const warning of prior.warnings||[])if(!issues.some(x=>hash(x)===hash(warning)))issues.push(warning);
     reused.push(scene.id);continue;
    }
   }
   const tmp=randomUUID()+'.mp4';
   const dataAt=layers.length?layerData(layers,dir,cache,signatures,shots,rush):null;
   const job=opt.render?encoder(cache,tmp):null;
   let last=null;
   try{
    const sample=Math.min(count-1,Math.floor(count*.71));
    const moments=new Set([0,sample,count-1,...(scene.steps||[]).flatMap(s=>[Math.max(0,Math.round(s.at*fps)-1),Math.min(count-1,Math.ceil(s.at*fps)),Math.min(count-1,Math.ceil((s.at+.12)*fps))])]);
    // Sample key poses and interpolation, even when no browser events exist.
    const poses=new Set();
    for(const l of layers){
     let prev=0;
     for(const key of l.keys||[]){
      for(const tau of [key.at,(prev+key.at)/2]){
       const frame=Math.round((l.start+tau)*fps);
       if(frame>=0&&frame<count)poses.add(frame);
      }
      prev=key.at;
     }
     if(l.read)for(const time of [l.read[0],(l.read[0]+l.read[1])/2,l.read[1]-1/fps]){
      const n=Math.ceil((l.start+time)*fps);
      if(n>=0&&n<count)moments.add(n);
     }
     if(l.stagger)poses.add(Math.round((l.start+l.stagger)*fps));
    }
    const ordered=[...poses].filter(v=>v>=0&&v<count).sort((a,b)=>a-b);
    for(let j=0;j<Math.min(12,ordered.length);j++)moments.add(ordered[Math.round(j*(ordered.length-1)/Math.max(1,Math.min(11,ordered.length-1)))]);
    const evidence=[];
    for(let frame=0;frame<count;frame++){
     if(!job&&!moments.has(frame))continue;
     const t=frame/fps,f=shot.frames.findLast(x=>x.at<=t)||shot.frames[0];
     const jpeg=!dataAt&&f&&last!==f.file?fs.readFileSync(path.join(rush,f.file),'base64'):null;last=f?.file;
     const result=dataAt?await page.evaluate(a=>window.direct(a),{layers,data:dataAt(t),t,abs:abs+t,guide:!job}):
      {jpeg:await page.evaluate(a=>window.paint(a),{scene,shot:{focus:shot.focus,events:shot.events},t,i,jpeg,guide:!job}),issues:[]};
     for(const issue of result.issues)if(!issues.some(x=>x.id===scene.id&&x.kind===issue.kind&&x.text===issue.text&&(issue.kind==='moving-text-outside-safe'||x.at===issue.at)))issues.push({id:scene.id,...issue});
     const bytes=Buffer.from(result.jpeg,'base64');
     if(job){
      await job.add(bytes);
     }else{
      const name=frame===sample?scene.id+'.jpg':scene.id+'.'+frame+'.jpg';
      fs.writeFileSync(path.join(out,name),bytes);
      evidence.push('<a href="'+name+'" aria-label="'+sec(t+abs)+' s"><img src="'+name+'" alt="'+html(scene.title)+'">'+sec(t+abs)+' s</a>');
     }
    }
    if(!job)tiles.push('<figure><img src="'+scene.id+'.jpg" alt="'+html(scene.title)+'"><figcaption><b>'+abs+' s · <bdi>'+html(scene.title)+'</bdi>'+'</b><p dir="auto">'+html(scene.line||'')+'</p></figcaption><div>'+evidence.join('')+'</div></figure>');
    if(job){await job.close();fs.renameSync(path.join(cache,tmp),dst);write(receipt,{key,sha:digest(dst),warnings:issues.filter(x=>x.id===scene.id)});rendered.push(scene.id)}
   }catch(e){job?.stop();throw e}
  }
 }finally{await browser.close()}
 const meta={...info,revision,board};
 if(!opt.render){
  write(board,'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>'+html(plan.brand)+'</title><style>body{background:#111214;color:#eee;font:17px/1.4 system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:24px}img{width:100%;max-height:63vh;object-fit:contain}figure{margin:0}div{display:flex;gap:8px;overflow:auto}a{flex:0 0 27%;color:#e2caa0;text-decoration:none;font-size:14px}figcaption{margin:12px 0}p{color:#b8b8b8}</style><h1>'+html(plan.brand)+' · '+profile.name+'</h1><p>'+duration+' s · '+revision+' · O contorno mostra a área segura. Confirma as ações, as afirmações e a privacidade antes de animar.</p>'+copy.findings.map(f=>'<p>'+html(f.where)+' · '+html(f.excerpt||'')+' '+html(f.advice)+'</p>').join('')+issues.map(q=>'<p>'+html(q.id)+' · '+html(q.kind)+' '+html(q.text||'')+'</p>').join('')+'<main>'+tiles.join('')+'</main>');
  write(path.join(out,'captions.srt'),cues);
  write(path.join(out,'share.md'),'# '+plan.brand+'\n\n'+(plan.share||plan.scenes[0].title)+'\n\n'+(plan.cta||'')+'\n');
  return {...meta,next:'Review storyboard before --render --approved '+revision};
 }
 const list=path.join(cache,randomUUID()+'.txt');
 write(list,files.join('\n')+'\n');
 const mix=audio(plan,dir,cache,duration);
 try{
  video(['-f','concat','-safe',1,'-i',path.basename(list),...(mix?.args||['-an']),'-t',duration,'-c:v','copy','-movflags','+faststart',review],cache);
 }finally{fs.unlinkSync(list);if(mix)fs.unlinkSync(mix.file)}
 const m=media(review),v=m.streams.find(s=>s.codec_type==='video'),a=m.streams.find(s=>s.codec_type==='audio');
 const drift=a?Math.abs(+v.duration-Number(a.duration)):0;
 check(+v.nb_frames===frames&&v.width===profile.width&&v.height===profile.height&&Math.abs(+v.duration-duration)<1/fps&&!!a===!!mix&&drift<1/fps,'Rever duração, formato e sincronismo.');
 check(!profile.maxBytes||Number(m.format.size)<=profile.maxBytes,'Excede o tamanho previsto.');
 video(['-ss',tracks[0].length?0:Math.min(1.45,plan.scenes[0].duration*.68),...input(review),'-frames:v',1,'-q:v',1,path.join(out,'poster.jpg')]);
 const player=path.join(out,'review.html');
 write(player,reviewPage([{name:profile.name,profile,src:'review.mp4',poster:'poster.jpg',timeline,revision,board:'storyboard.html'}]));
 const qc=filmCheck(review,timeline,out);
 const report={...meta,review,player,qc,rendered,reused,size:[v.width,v.height],driftMs:Math.round(drift*1000),sound:a?meter(review):null,sha256:digest(review),stage:'review'};
 write(path.join(out,'report.json'),report);return report;
}
