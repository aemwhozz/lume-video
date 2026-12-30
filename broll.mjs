import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {app,ff,py,open,check,read,write,run,fastDigest,media,nameOK,asset} from './core.mjs';
import {dimensions} from './layouts.mjs';
import {scoped} from './privacy.mjs';
import {inventory,isCollection,original} from './inbox.mjs';

const SYNONYMS={
 escuro:['dark','night','moody'],
 noite:['night','dark'],
 claro:['bright','daylight','clean'],
 dia:['daylight','bright'],
 quente:['warm','golden','amber'],
 dourado:['golden','warm','amber'],
 frio:['cool','blue'],
 azul:['blue','cool'],
 verde:['green'],
 vermelho:['red'],
 amarelo:['yellow','amber','golden'],
 rosto:['face','person','closeup'],
 cara:['face','person'],
 pessoa:['person','face'],
 close:['closeup','face'],
 movimento:['motion','dynamic','fast','action'],
 rapido:['fast','dynamic','action'],
 acao:['action','dynamic','fast'],
 parado:['static','still','calm'],
 estatico:['static','still','calm'],
 calmo:['calm','static','soft'],
 vertical:['vertical','portrait'],
 retrato:['portrait','vertical'],
 horizontal:['horizontal','landscape','wide'],
 paisagem:['landscape','horizontal','wide'],
 quadrado:['square'],
 foto:['photo','image','still'],
 imagem:['image','photo','still'],
 video:['video'],
 preto:['dark','monochrome','bw'],
 branco:['bright','clean','bw'],
 monocromatico:['monochrome','bw'],
 colorido:['colorful','vivid'],
 suave:['soft','muted']
};

const normToken=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9-]+/g,'').trim();

function expandTokens(query){
 const raw=String(query||'').split(/[\s,;/]+/).map(normToken).filter(Boolean);
 const out=new Set();
 for(const tok of raw){
  out.add(tok);
  for(const syn of SYNONYMS[tok]||[])out.add(syn);
 }
 return [...out];
}

// Bump when stored tags would differ for the same file.
const indexVersion=2;
function listAssets(root){
 root=path.resolve(root);
 if(isCollection(root)){
  const inv=inventory(root,false);
  const items=[];
  for(const m of inv.items){
   if(m.removed||!['video','image'].includes(m.kind))continue;
   const file=original(root,m.id);
   const wordsFile=scoped(root,'cache',m.id+'.words.json');
   items.push({
    id:m.id,name:m.name,kind:m.kind,file,sha:m.sha,
    width:m.width,height:m.height,duration:m.duration||0,
    wordsFile:fs.existsSync(wordsFile)?wordsFile:null
   });
  }
  return {scope:'collection',root,cacheFile:scoped(root,'cache','broll-index.json'),items};
 }
 const p=open(root);
 const brollDir=p.f('B-roll');
 const items=[];
 for(const name of fs.readdirSync(brollDir)){
  if(!nameOK(name)||!/\.(png|jpg|jpeg|webp|mp4|mov|mkv|webm|m4v)$/i.test(name))continue;
  const file=asset(p.root,'B-roll',name);
  const kind=/\.(png|jpg|jpeg|webp)$/i.test(name)?'image':'video';
  let width=0,height=0,duration=0;
  try{
   const info=media(file);
   const v=info.streams.find(s=>s.codec_type==='video');
   if(v)[width,height]=dimensions(v);
   duration=kind==='video'?Number(v?.duration||info.format?.duration||0):0;
  }catch{}
  items.push({id:name,name,kind,file,sha:fastDigest(file),width,height,duration,wordsFile:null});
 }
 return {scope:'project',root:p.root,cacheFile:p.f('cache','broll-index.json'),items};
}

export function indexBroll(root,prelisted=null){
 const {scope,cacheFile,items}=prelisted||listAssets(root);
 let existing={version:indexVersion,entries:{}};
 if(fs.existsSync(cacheFile)){
  try{const saved=read(cacheFile);if(saved.version===indexVersion)existing=saved}catch{}
 }
 const entries={};
 const toAnalyze=[];
 for(const item of items){
  const prev=existing.entries?.[item.id];
  if(prev&&prev.sha===item.sha&&!prev.error){
   entries[item.id]=prev;
  }else{
   toAnalyze.push(item);
  }
 }
 if(toAnalyze.length){
  const tmpFile=path.join(path.dirname(cacheFile),'broll-req-'+randomUUID()+'.json');
  write(tmpFile,toAnalyze.map(({id,file,kind,width,height,duration})=>({id,file,kind,width,height,duration})));
  try{
   const modelPath=path.join(app,'models','yunet-face.onnx');
   const args=[path.join(app,'broll_index.py'),ff,'--assets',tmpFile];
   if(fs.existsSync(modelPath))args.push('--model',modelPath);
   const analyzed=JSON.parse(run(py,args));
   const byId=new Map(toAnalyze.map(x=>[x.id,x]));
   for(const res of analyzed.items||[]){
    const src=byId.get(res.id);
    if(!src)continue;
    entries[res.id]={...res,sha:src.sha};
   }
  }finally{
   if(fs.existsSync(tmpFile))fs.unlinkSync(tmpFile);
  }
 }
 const saved={version:indexVersion,scope,updatedAt:new Date().toISOString(),entries};
 write(cacheFile,saved);
 return {scope,total:items.length,analyzed:toAnalyze.length,cached:items.length-toAnalyze.length,items:items.map(it=>entries[it.id])};
}

export function findBroll(root,query,opt={}){
 check(typeof query==='string'&&query.trim().length>0,'Provide a non-empty search query.');
 const limit=Number(opt.limit??5);
 check(Number.isInteger(limit)&&limit>=1&&limit<=50,'limit must be an integer between 1 and 50.');
 const shareText=opt.shareText!==false;
 const listed=listAssets(root);
 const {scope,items}=listed;
 const idx=indexBroll(root,listed);
 const byId=new Map(items.map(x=>[x.id,x]));
 const tokens=expandTokens(query);
 const scored=[];
 for(const entry of idx.items){
  if(!entry)continue;
  const meta=byId.get(entry.id);
  const tagSet=new Set((entry.tags||[]).map(normToken));
  const reasons=[];
  let score=0;
  for(const tok of tokens){
   if(tagSet.has(tok)){score+=3;reasons.push('tag:'+tok)}
  }
  if(shareText&&meta?.name){
   const cleanName=meta.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
   const nameTokens=new Set(cleanName.split(/[^a-zA-Z0-9]+/).map(normToken).filter(Boolean));
   for(const tok of tokens){
    if(nameTokens.has(tok)){score+=2;reasons.push('name:'+tok)}
   }
  }
  if(shareText&&meta?.wordsFile&&fs.existsSync(meta.wordsFile)){
   try{
    const tr=read(meta.wordsFile);
    const spoken=new Set((tr.words||[]).map(w=>normToken(w.text)).filter(Boolean));
    for(const tok of tokens){
     if(spoken.has(tok)){score+=4;reasons.push('speech:'+tok)}
    }
   }catch{}
  }
  if(score>0){
   scored.push({
    id:entry.id,
    score,
    reasons:[...new Set(reasons)],
    kind:entry.kind,
    orientation:entry.orientation,
    duration:entry.duration,
    hasFace:entry.hasFace,
    palette:entry.palette,
    tags:entry.tags,
    ...(shareText&&meta?.name&&scope==='collection'?{name:meta.name}:{})
   });
  }
 }
 scored.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 return {scope,query:query.trim(),indexed:idx.total,matches:scored.slice(0,limit)};
}
