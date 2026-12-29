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
import {checkedRender,stdio} from './bridge.mjs';
import {inspect,contract,apply,hooks,guide,agentError} from './agent.mjs';
import {audit,frame} from './audit.mjs';
import {prepare} from './core.mjs';
import {profiles,design,saveDesign} from './layouts.mjs';
import {discover} from './discover.mjs';
import {watch} from './watch.mjs';
import {compare} from './compare.mjs';
import {showcase} from './showcase.mjs';
import {social} from './social.mjs';
import {audience,audiences,look} from './audiences.mjs';
import {draftMotion,motionInfo} from './orbit.mjs';
import {studio} from './studio.mjs';
import {catalog} from './type.mjs';
import {checkCopy} from './copy.mjs';
const options=Object.fromEntries(['title','brand','music','treatment','profile','variation','lang','size','fps','words','hook','style','reference','engine','revision','logo','font','gain','offset','bpm','submit','job','import','brief','port'].map(k=>[k,{type:'string'}]));
options.model={type:'string'};options.version={type:'boolean'};
for(const k of ['target','targets','fit','focus','query','limit','beat','at','stage','asset','approved','start','duration','url'])options[k]={type:'string'};
for(const k of ['dry-run','include-words','json','write','capture','preview','render','allow-web','allow-writes','scan','speech','gemini'])options[k]={type:'boolean'};
const payload=file=>file==='-'?JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')):read(file);
for(const k of ['open','silent','consent','paid','help','master'])options[k]={type:'boolean'};
async function main(){
 const {positionals:[cmd,root,a,b],values:opt}=parseArgs({options,allowPositionals:true});
 const rev=Number(opt.revision);
 if(opt['dry-run'])check(['edit','plan','apply','social','showcase'].includes(cmd),'Este comando não admite --dry-run. Nenhuma alteração aplicada.');
 if(opt.write)check(['mcp','connect'].includes(cmd),'--write só é válido em mcp e connect.');
 if(cmd==='capabilities')return contract;
 if(cmd==='profiles')return root?audience(root):audiences;
 if(cmd==='fonts')return catalog();
 if(cmd==='motion')return root?draftMotion(root,a,opt):motionInfo();
 if(cmd==='studio')return studio(root,opt);
 if(cmd==='copy'){
  const data=payload(root);
  const plan=typeof data==='string'?{text:data}:data;
  check(plan&&typeof plan==='object','Usa um plano ou um ficheiro JSON com o campo text.');
  const profile=opt.profile||plan.profile;
  if(profile)audience(profile);
  const result=checkCopy({...plan,profile});
  check(result.checked,'Indica o texto a rever.');return result;
 }
 if(cmd==='guide')return guide(root);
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
 if(cmd==='compare')return compare(root,a,b,opt);
 if(cmd==='watch')return watch(root,a,opt);
 if(cmd==='showcase'&&opt.scan)return discover(root,opt);
 if(cmd==='showcase')return showcase(root,a,opt);
 if(cmd==='social')return social(root,{...opt,dryRun:opt['dry-run']});
 if(cmd==='init'){
  if(opt.target){
   const spec=profiles().find(x=>x.id===opt.target);check(spec,'Escolhe um destino de lume formats.');
   const size=spec.width+'x'+spec.height;
   check(!opt.size||opt.size===size,'Usa '+size+' para '+spec.name);
   check(!opt.fps||+opt.fps>=spec.minFPS,'Usa pelo menos '+spec.minFPS+' fps.');
   opt.size=size;
  }
  if(opt.profile)opt.profileStyle=look(opt.profile,opt.variation);
  else check(!opt.variation,'Indica o perfil para escolher uma combinação.');
  const p=init(root,a,opt);
  if(opt.brief)write(p.f('edit','request.txt'),opt.brief);
  return summary(p);
 }
 const p=open(root);let next;
 switch(cmd){
  case 'social-plan':if(a)saveDesign(p,read(a));return design(p);
  case 'status':return summary(p);
  case 'inspect':return inspect(p,{...opt,includeWords:opt['include-words']});
  case 'apply':check(a,'Indica um ficheiro JSON ou -');return apply(p,payload(a),!!opt['dry-run']);
  case 'audit':return audit(p,opt.stage);
  case 'frame':return frame(p,opt);
  case 'hooks':return hooks(p);
  case 'connect':return {mcpServers:{'lume-video':{command:process.execPath,args:[path.join(app,'lume.mjs'),'mcp',p.root,...opt.write?['--write']:[]]}}};
  case 'mcp':return stdio(p.root,!!opt.write);
  case 'serve':return serve(p,opt);
  case 'rough':return render(p,'rough');
  case 'approve':next=approve(p,a,rev);break;
  case 'render':return checkedRender(p,opt.engine,!!opt.master);
  case 'export':return publish(p);
  case 'edit':{
   const data=payload(a); if(opt['dry-run'])return {...summary({...p,edit:prepare(p,data)}),dryRun:true};
   next=update(p,data);break;
  }
  case 'plan':next=plan(p,a,opt['dry-run']);if(opt['dry-run'])return {...summary(next),dryRun:true};break;
  case 'brand':return brand(p,a,opt);
  case 'brand-preview':return proofPage(p);
  case 'apply-brand':next=applyBrand(p,rev);break;
  case 'music':next=music(p,a,opt);break;
  case 'align':{const result=align(p,rev);return {changes:result.changes,...summary(result.project)}}
  case 'avatar':return avatar(p,a,b,opt);
  case 'restore':{
   check(/^\d+$/.test(a),'Indica o número de revisão a recuperar');
   const old=read(p.f('history',a.padStart(5,'0')+'.json'));
   next=update(p,{...old,mix:old.mix??null,brand:old.brand??null,score:old.score??null,corrections:old.corrections??{},revision:rev});break;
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
const asJSON=process.argv.includes('--json');
main().then(r=>{if(r!==undefined)console.log(asJSON?JSON.stringify({ok:true,data:r}):typeof r==='string'?r:JSON.stringify(r,null,2))}).catch(e=>{
 if(asJSON)console.log(JSON.stringify({ok:false,error:agentError(e)}));else console.error('Lume · '+e.message);
 process.exitCode=1;
});
