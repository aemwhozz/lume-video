#!/usr/bin/env node
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {home,mkdir,windows} from './core.mjs';
import {updateRelease,notice} from './updates.mjs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {app,rt,py,ff,probe,hf,gsap,chrome,playwright,read,write,open,init,approve,update,summary,check,run,validStyle,styleFile} from './core.mjs';
import {brand,applyBrand,music,align,plan,avatar,proofPage} from './extras.mjs';
import {render,publish} from './render.mjs';
import {serve} from './server.mjs';
import {reviewLayouts} from './preview.mjs';
import {profiles,design,saveDesign,primaryLayout} from './layouts.mjs';
import {social} from './social.mjs';
const options=Object.fromEntries(['lang','size','fps','words','hook','style','reference','engine','revision','logo','font','gain','offset','bpm','submit','job','import','brief','port'].map(k=>[k,{type:'string'}]));
options.model={type:'string'};options.version={type:'boolean'};
for(const k of ['target','targets','fit','focus'])options[k]={type:'string'};
options['dry-run']={type:'boolean'};
for(const k of ['open','silent','consent','paid','help','master'])options[k]={type:'boolean'};
async function main(){
 const {positionals:[cmd,root,a,b],values:opt}=parseArgs({options,allowPositionals:true});
 const rev=Number(opt.revision);
 const release=read(path.join(app,'release.json'));
 const marker=path.join(home,'.lume-install');
 if(cmd==='version'||opt.version)return {version:release.version,app,source:fs.existsSync(marker)?read(marker).source:app};
 if(!cmd||cmd==='help'||opt.help)return fs.readFileSync(path.join(app,'GUIA.md'),'utf8');
 const feedback=path.join(home,'ideas');
 if(cmd==='ideas')return fs.existsSync(feedback)?fs.readdirSync(feedback).filter(f=>/^[a-f0-9-]{36}\.json$/.test(f)).map(f=>read(path.join(feedback,f))).sort((a,b)=>a.date.localeCompare(b.date)):[];
 if(cmd==='idea'){
  check(root&&root.length<=1800&&!a,'Usa lume idea "Uma sugestão geral sem dados do vídeo"');
  const item={id:randomUUID(),date:new Date().toISOString(),version:release.version,idea:root,state:'open'};
  mkdir(feedback);write(path.join(feedback,item.id+'.json'),item);return item;
 }
 if(cmd==='update'||cmd==='check-update')return updateRelease(cmd==='update');
 if(cmd==='serve')notice();
 if(cmd==='doctor'){
  const ready=[...(windows?[ff,probe]:[]),hf,gsap,chrome,py,path.join(rt,'model/model.bin'),path.join(rt,'lume-scene.jsx')].every(x=>x&&fs.existsSync(x));
  run(probe,['-version']);
  const pkgs=read(path.join(rt,'package.json')).dependencies;
  const python=run(py,['-c','import faster_whisper,librosa,pypdf,PIL,fontTools;print(faster_whisper.__version__,librosa.__version__,pypdf.__version__)']).trim();
  const browser=await playwright().launch({executablePath:chrome});const version=browser.version();await browser.close();
  return {ready,version:release.version,rt,python,chrome:version,ffmpeg:run(ff,['-version']).split('\n')[0].trim(),packages:pkgs,turbo:fs.existsSync(path.join(rt,'turbo/model.bin'))};
 }
 if(cmd==='formats')return profiles();
 check(root,'Indica a pasta do vídeo');
 if(cmd==='social')return social(root,{...opt,dryRun:opt['dry-run']});
 if(cmd==='init'){
  if(opt.target){
   const spec=profiles().find(x=>x.id===opt.target);check(spec,'Escolhe um destino de lume formats.');
   const size=spec.width+'x'+spec.height;
   check(!opt.size||opt.size===size,'Usa '+size+' para '+spec.name);
   check(!opt.fps||+opt.fps>=spec.minFPS,'Usa pelo menos '+spec.minFPS+' fps.');
   opt.size=size;
  }
  const p=init(root,a,opt);
  if(opt.brief)write(p.f('edit','request.txt'),opt.brief);
  return summary(p);
 }
 const p=open(root);let next;
 switch(cmd){
  case 'social-plan':if(a)saveDesign(p,read(a));return design(p);
  case 'status':return summary(p);
  case 'serve':return serve(p,opt);
  case 'rough':return render(p,'rough');
  case 'approve':next=approve(p,a,rev);break;
  case 'render':{
   const main=primaryLayout(p);
   if(main){
    if(!main.skip)await reviewLayouts(p,[main]);
    check(!main.skip,main.skip);
   }
   return render(p,opt.engine||'hyperframes',!!opt.master);
  }
  case 'export':return publish(p);
  case 'edit':next=update(p,read(a));break;
  case 'plan':next=plan(p,a);break;
  case 'brand':return brand(p,a,opt);
  case 'brand-preview':return proofPage(p);
  case 'apply-brand':next=applyBrand(p,rev);break;
  case 'music':next=music(p,a,opt);break;
  case 'align':{const result=align(p,rev);return {changes:result.changes,...summary(result.project)}}
  case 'avatar':return avatar(p,a,b,opt);
  case 'restore':{
   check(/^\d+$/.test(a),'Indica o número de revisão a recuperar');
   const old=read(p.f('history',a.padStart(5,'0')+'.json'));
   next=update(p,{...old,brand:old.brand??null,score:old.score??null,corrections:old.corrections??{},revision:rev});break;
  }
  case 'save-style':{
   const dest=styleFile(a);check(!fs.existsSync(dest),'Nome já utilizado');
   write(dest,validStyle(p.edit.style));return {style:dest};
  }
  case 'use-style':next=update(p,{revision:rev,style:read(styleFile(a))});break;
  default:throw Error('Comando desconhecido. Consulta lume help');
 }
 return summary(next);
}
main().then(r=>{if(r)console.log(typeof r==='string'?r:JSON.stringify(r,null,2))}).catch(e=>{console.error('Lume · '+e.message);process.exitCode=1});
