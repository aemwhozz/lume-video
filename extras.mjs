import {lang} from './language.mjs';
import {typeCSS,typography,fallbacks,stack} from './type.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {app,py,check,read,write,run,update,hash,digest,validStyle,media,board,outputBoard,outputTimes,asset,sec,still} from './core.mjs';
export function proofPage(p,candidate=read(p.f('edit','brand-candidate.json'))){
 const s=validStyle(candidate.style),a=candidate.assets;
 for(const k of ['logo','font'])if(a[k])check(/^brand-[a-f0-9]{16}\.(png|woff2)$/.test(a[k]),'Ficheiro inválido');
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const b=board(p)[0],colors=[s.paper,s.ink,s.accent],sample=p.cfg.reference?'reference.jpg':'../cache/'+still(b);
 const excerpt=lang.split(b.line).slice(0,54).join('');
 const report=typography(a.font?{}:s,[b.title||p.cfg.name,b.label,excerpt],p.language),support=stack(report);
 const body='<!doctype html><html lang="pt"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src '+ "'none'; style-src 'unsafe-inline'; font-src 'self' file: data:; img-src 'self' file:"+'"><title>Prova de identidade</title><style>'+
 typeCSS(s,fallbacks(report))+(a.font?'@font-face{font-family:Marca;src:url(../references/'+a.font+')}':'')+
 'body{background:#191a1b;color:#f2f1ef;max-width:1100px;margin:5vw auto;padding:0 2em;font:16px Segoe UI,sans-serif}article{display:grid;grid-template-columns:1fr 1fr;gap:18px}section{position:relative;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:'+s.paper+';color:'+s.ink+'}img{width:100%;height:100%;object-fit:contain}img.logo{position:absolute;top:7%;right:6%;width:13%;height:12%}h2{font:4vw "'+(a.font?'Marca':s.titleFont)+'",'+support+';margin:14% 6% 2%;letter-spacing:'+(lang.natural(b.title||p.cfg.name)?'normal':'-.04em')+'}p{line-height:1.6}small{display:block;font-family:'+support+';letter-spacing:'+(lang.natural(b.label)?'normal':'.15em')+';margin:6%;color:'+s.accent+'}span{display:inline-block;width:80px;height:38px;margin:0 8px;vertical-align:middle;border:1px solid #666}footer{color:#bbb;margin:30px 0}@media(max-width:760px){article{grid-template-columns:1fr}h2{font-size:8vw}}</style>'+
 '<h1>'+esc(p.cfg.name)+' · Prova de identidade</h1><p>Comparar '+(p.cfg.reference?'a referência':'o plano original')+' com a composição proposta.</p><article><section><img alt="Referência" src="'+sample+'"></section><section>'+(a.logo?'<img alt="Logo" class="logo" src="../references/'+a.logo+'">':'')+'<small dir="auto">'+esc(b.label||'01')+'</small><h2 dir="auto">'+esc(b.title||p.cfg.name)+'</h2><div dir="auto" style="margin:0 6%;font-family:'+esc('"'+(a.font?'Marca':s.captionFont)+'",'+support)+'">'+esc(excerpt)+'</div></section></article>'+
 '<p>'+colors.map(c=>'<span style="background:'+c+'"></span>'+c).join(' ')+'</p><p>'+esc(a.font?'Fonte incorporada':s.titleFont+' · '+s.captionFont)+' · '+esc(s.motion)+'</p><footer>Fontes consultadas · '+candidate.sources.map(esc).join(' · ')+'</footer></html>';
 const file=p.f('edit','brand-preview.html');write(file,body);return {file,revision:candidate.revision};
}
const analyse=(...args)=>JSON.parse(run(py,[path.join(app,'analyse.py'),...args]));
export function brand(p,dir,opt){
 check(fs.statSync(dir).isDirectory(),'Indica uma pasta de referências.');
 const proof=analyse('brand',path.resolve(dir),p.f('references'),opt.logo||'',opt.font||'');
 check(proof.sources.length,'Sem fontes de marca reconhecidas.');
 const colors=proof.sources.flatMap(x=>x.declared||[]);
 const known=[...new Set(colors)];
 const candidate={revision:p.edit.revision,style:{...p.edit.style},assets:proof.assets,
    colors:known,observed:proof.sources.flatMap(x=>x.estimated||x.first_frame_estimate||[]),sources:proof.sources.map(x=>x.source)};
 for(const file of ['brand.json','tokens.json','branding.json']){
  if(!fs.existsSync(path.join(dir,file)))continue;
  const raw=read(path.join(dir,file)),kit=raw.branding||raw.data?.branding||raw;
  const c=kit.colors||kit;
  for(const [key,col] of Object.entries({ink:c.ink||c.textPrimary||c.text,paper:c.paper||c.background,accent:c.accent||c.primary})){
   if(/^#[a-fA-F0-9]{6}$/.test(col))candidate.style[key]=col;
  }
  if(kit.titleFont)candidate.style.titleFont=kit.titleFont;
  if(kit.captionFont)candidate.style.captionFont=kit.captionFont;
  break;
 }
 write(p.f('edit','brand-evidence.json'),proof);write(p.f('edit','brand-candidate.json'),candidate);
 proofPage(p,candidate);return candidate;
}
export function applyBrand(p,rev){
 const draft=read(p.f('edit','brand-candidate.json'));
 check(draft.revision===rev,'Gera a proposta para a revisão atual.');
 return update(p,{revision:rev,brand:{...draft.assets,approval:new Date().toISOString()},style:validStyle(draft.style)});
}
export function music(p,file,opt){
 const ext=path.extname(file).toLowerCase();
 check(/^\.(mp3|wav|m4a|flac|ogg|aac)$/.test(ext),'Usa uma faixa de áudio local.');
 const sha=digest(file),n='track-'+sha.slice(0,16)+ext,src=p.f('references',n);
 if(!fs.existsSync(src))fs.copyFileSync(file,src,fs.constants.COPYFILE_EXCL);
 check(digest(src)===sha,'Ficheiro alterado');
 const m=analyse('music',src);
 const offset=Number(opt.offset||0),gain=Number(opt.gain??-16);
 check(offset>=0&&offset<m.seconds,'Posição fora da música');
 let beats=m.beats.filter(t=>t>=offset).map(t=>sec(t-offset));
 if(opt.bpm){
  const tempo=Number(opt.bpm);check(tempo>=30&&tempo<=300,'BPM fora do intervalo');
  m.bpm=tempo;beats=[];for(let i=0;i<m.seconds-offset;i+=60/tempo)beats.push(sec(i));
 }
 const matches=outputBoard(p).map(b=>{let best=null;
  for(const beat of beats)if(best===null||Math.abs(beat-b.at)<Math.abs(best-b.at))best=beat;
  return {id:b.id,at:b.at,nearest:best,shiftMs:best===null?null:Math.round((best-b.at)*1000)};
 });
 const score={sha,file:n,gain,offset,beats,bpm:m.bpm,seconds:m.seconds};
 write(p.f('edit','rhythm.json'),{score,matches,review:m.review});
 return update(p,{revision:+opt.revision,score});
}
export function align(p,revision){
 const grid=p.edit.score?.beats;check(grid?.length,'Analisa uma música primeiro.');
 const clips=structuredClone(p.edit.clips),changes=[],fps=p.cfg.fps;
 for(let i=0;i<clips.length-1;i++){
  const c=clips[i],old=c.end;
  // Where the next shot really enters, after speed changes and transition overlaps.
  const beats=board(p,{...p.edit,clips}),at=outputTimes(beats,fps).starts[i+1];
  const target=grid.reduce((a,b)=>Math.abs(b-at)<Math.abs(a-at)?b:a);
  const end=sec(c.start+(beats[i].frames+Math.round((target-at)*fps))*beats[i].speed/fps);
  // Shots can be reordered, so the limit is the next one in the source, not in the edit.
  const limit=c.repeat?p.cfg.duration:clips.reduce((n,x)=>x!==c&&!x.repeat&&x.start>=old?Math.min(n,x.start):n,p.cfg.duration);
  if(Math.abs(target-at)<.16&&end>c.start+.15&&end<=limit&&Math.abs(end-old)>.001&&
     !p.words.some(w=>w.start<Math.max(old,end)+.05&&w.end>Math.min(old,end)-.05)){
    c.end=end;changes.push({id:c.id,old,end});
  }
 }
 return {project:changes.length?update(p,{revision,clips}):p,changes};
}
import {prepare} from './core.mjs';
export function plan(p,file,dryRun=false){
 const spec=read(file);check(spec.revision===p.edit.revision&&Array.isArray(spec.beats),'Plano ou revisão inválidos');
 const designs=structuredClone(p.edit.designs),beats=board(p);
 for(const {id,anchor,...fields} of spec.beats){
  const options=beats.filter(b=>(!id||id===b.id)&&(!anchor||anchor===b.anchor||!!lang.search(anchor)&&lang.search(b.line).includes(lang.search(anchor))));
  check((id||anchor)&&options.length===1,'Âncora inexistente ou ambígua. Usa o ID exato.');
  const key=options[0].id;designs[key]={...designs[key],...fields};
 }
 const patch={revision:spec.revision,designs,corrections:{...p.edit.corrections,...spec.corrections},style:{...p.edit.style,...spec.style},mix:spec.mix};
 if(dryRun)return {...p,edit:prepare(p,patch)};
 const next=update(p,patch);
 write(p.f('edit','brief.json'),spec);return next;
}
const endpoint='https://queue.fal.run/fal-ai/kling-video/ai-avatar/v2/pro';
function source(f,types){
 const type=types[path.extname(f).toLowerCase()];
 check(type&&fs.statSync(f).size<=10*1024*1024,'Formato não suportado ou máximo de 10 MB por ficheiro');
 return 'data:'+type+';base64,'+fs.readFileSync(f).toString('base64');
}
export async function avatar(p,image,voice,opt,transport=fetch){
 const key=process.env.FAL_KEY;
 if(opt.import){
  const info=media(opt.import);check(info.streams.some(s=>s.codec_type==='video')&&/\.mp4$/i.test(opt.import),'Indica um MP4 de avatar');
  const n='avatar-'+digest(opt.import).slice(0,16)+'.mp4';
  fs.copyFileSync(opt.import,asset(p.root,'B-roll',n),fs.constants.COPYFILE_EXCL);return {asset:n};
 }
 const send=async(url,body)=>{
  check(key,'Define FAL_KEY de forma privada no ambiente.');
  const res=await transport(url,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(90000),
   headers:{Authorization:'Key '+key,'Content-Type':'application/json','X-Fal-Store-IO':'0'},body:body?JSON.stringify(body):undefined});
  check(res.ok,'Serviço de avatar HTTP '+res.status+'. Consulta o estado antes de repetir.');return res.json();
 };
 if(opt.job){
  check(/^[0-9a-f]{16}$/.test(opt.job),'ID inválido');
  const log=p.f('edit','avatar-'+opt.job+'.json'),job=read(log);
  check(/^[a-zA-Z0-9_-]{6,96}$/.test(job.id),'Verifica a submissão no fornecedor. Não repitas.');
  const base='https://queue.fal.run/fal-ai/kling-video/requests/'+job.id;
  const status=await send(base+'/status');
  if(status.status!=='COMPLETED')return {status:status.status};
  const result=await send(base),url=new URL(result.video.url);
  check(url.protocol==='https:'&&/(^|\.)fal\.media$/i.test(url.hostname),'Confirma o endereço de saída no fornecedor');
  const res=await transport(url,{redirect:'error',signal:AbortSignal.timeout(180000)});
  check(res.ok,'Falhou a receção do avatar');
  const filename='avatar-'+opt.job+'.mp4',dest=asset(p.root,'B-roll',filename);
  const raw=Buffer.from(await res.arrayBuffer());check(raw.toString('ascii',4,8)==='ftyp','Resposta inválida');
  if(!fs.existsSync(dest))fs.writeFileSync(dest,raw,{flag:'wx'});
  write(log,{...job,status:'received',asset:filename});return {asset:filename};
 }
 check(image&&voice,'Indica uma imagem autorizada e uma gravação de voz.');
 const id=hash([endpoint,digest(image),digest(voice)]).slice(0,16),log=p.f('edit','avatar-'+id+'.json');
 const job={provider:'fal / Kling Avatar v2 Pro',key:id,seconds:media(voice).format.duration,image:path.basename(image),voice:path.basename(voice)};
 if(!opt.submit)return {...job,preview:true,consent:'Só com autorização de imagem e voz, confirmação de custo e envio dos dois ficheiros.'};
 check(opt.submit===id&&opt.consent===true&&opt.paid===true&&key,'Confirma pessoa autorizada, custo, chave e ID da proposta.');
 const body={image_url:source(image,{'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png'}),audio_url:source(voice,{'.wav':'audio/wav','.mp3':'audio/mpeg'}),enable_safety_checker:true};
 fs.writeFileSync(log,JSON.stringify({...job,status:'submission-unknown'}),{flag:'wx'});
 const r=await send(endpoint,body);check(r.request_id,'Confirma estado no fornecedor');
 write(log,{...job,id:r.request_id,status:'submitted'});return {key:id,status:'submitted'};
}
