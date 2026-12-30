#!/usr/bin/env node
import {privacyInfo,privateDefaults} from './privacy.mjs';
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
import {desk} from './desk.mjs';
import {excerpt,moments} from './excerpt.mjs';
import {providerPlan,quote} from './provider.mjs';
import {cues,scene} from './scene.mjs';
import {colors,choices,creativePlan,directionState,setDirection,template,templates} from './creative.mjs';
import {assistants,discovery} from './assistants.mjs';
import {timeline,relink} from './timeline.mjs';
import {inventory,handoff,listen,assemble,parsePlan} from './inbox.mjs';
import {catalog,typography,supportCatalog} from './type.mjs';
import {checkCopy} from './copy.mjs';
privateDefaults();
const options=Object.fromEntries(['title','brand','music','treatment','profile','variation','lang','size','fps','words','hook','style','reference','engine','revision','logo','font','gain','offset','bpm','submit','job','import','brief','port'].map(k=>[k,{type:'string'}]));
options.model={type:'string'};options.version={type:'boolean'};
for(const k of ['end','from-frame','to-frame','width','output','cli','scope','provider','agent','format','handles','target','targets','fit','focus','query','limit','beat','at','stage','asset','approved','start','duration','url'])options[k]={type:'string'};
for(const k of ['subject-known','dry-run','include-words','json','write','capture','preview','render','share-text','share-media','allow-web','allow-writes','scan','speech','gemini'])options[k]={type:'boolean'};
const payload=file=>file==='-'?JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')):read(file);
for(const k of ['notes','graphics','open','list-support','silent','consent','paid','help','master','fast','verify','strict-copy'])options[k]={type:'boolean'};
async function main(){
 const {positionals:[cmd,root,a,b],values:opt}=parseArgs({options,allowPositionals:true});
 const rev=Number(opt.revision);
 if(opt['dry-run'])check(['edit','plan','apply','social','showcase','assemble','timeline'].includes(cmd),'This command does not support --dry-run. No changes applied.');
 if(opt.write)check(['mcp','connect'].includes(cmd),'--write is only valid with mcp and connect.');
 if(opt['share-text']||opt['share-media'])check(root&&['connect','mcp'].includes(cmd),'Sharing flags require an MCP connection to a project or collection.');
 if(cmd==='privacy')return privacyInfo();
 if(cmd==='capabilities')return contract;
 if(cmd==='profiles')return root?audience(root):audiences;
 if(cmd==='fonts'){
  if(opt['list-support'])return supportCatalog();
  if(opt.title!==undefined||root){
   const text=opt.title??(root==='-'?fs.readFileSync(0,'utf8'):fs.readFileSync(root,'utf8'));
   return typography(opt.profile?look(opt.profile,opt.variation):{},[text],opt.lang);
  }
  return catalog();
 }
 if(cmd==='motion')return root?draftMotion(root,a,opt):motionInfo();
 if(cmd==='provider'){
  if(root==='higgsfield'&&a==='quote'&&b)return quote(payload(b),opt);
  check(!a&&!opt.paid&&!opt.submit,'Usa lume provider higgsfield ou lume provider higgsfield quote PEDIDO. Sem geração automática.');
  return providerPlan(root);
 }
 if(cmd==='cues')return cues(root,opt);
 if(cmd==='scene')return scene(root,opt);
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
 if(cmd==='version'||opt.version)return {version:release.version,build:release.build,app,source:fs.existsSync(marker)?read(marker).source:app};
 if(!cmd||cmd==='help'||opt.help)return fs.readFileSync(path.join(app,'GUIDE.md'),'utf8');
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
 if(cmd==='direct'){
  const options={brief:opt.brief,target:opt.target,subjectKnown:!!opt['subject-known'],seconds:opt.duration===undefined?undefined:Number(opt.duration)};
  const direction=a?payload(a):root?directionState(root).direction:{};
  const plan=creativePlan({...options,direction});
  const state=!root?{choices,colors}:a?setDirection(root,direction,opt.revision):directionState(root);
  return {...state,plan};
 }
 if(cmd==='template'){
  check(root,'Indica uma coleção ou montagem.');
  if(a==='list')return templates(root);
  const result=template(root,a,opt.scope,b,{revision:opt.revision});
  return a==='load'?setDirection(root,result,opt.revision):result;
 }
 if(cmd==='assistants')return assistants(root);
 if(cmd==='discovery')return discovery();
 if(cmd==='formats')return profiles();
 if(cmd==='start'){desk(root,opt);return}
 if(cmd==='inbox'){check(root,'Indica o projeto.');return inventory(root)}
 if(cmd==='listen'){check(root&&a,'Usa lume listen PASTA ID');return listen(root,a,opt.lang)}
 if(cmd==='handoff'){check(root,'Indica o projeto.');return handoff(root,{mode:a||'chat',agent:opt.agent,provider:opt.provider,brief:opt.brief,target:opt.target,speech:!!opt.speech})}
 if(cmd==='assemble'){
  check(root&&a,'Usa lume assemble PASTA plano.json ou -');
  const data=parsePlan(fs.readFileSync(a==='-'?0:a,'utf8'));
  return assemble(root,data,!!opt['dry-run']);
 }
 if(cmd==='mcp'||cmd==='connect'){
  check(root||!opt.write,'Escolhe um projeto ou uma coleção para ativar escrita.');
  const dir=root?path.resolve(root):undefined;
  if(cmd==='mcp')return stdio(dir,!!opt.write,{shareText:!!opt['share-text'],shareMedia:!!opt['share-media']});
  return {mcpServers:{'lume-video':{command:process.execPath,args:[path.join(app,'lume.mjs'),'mcp',...(dir?[dir]:[]),...['share-text','share-media','write'].filter(k=>opt[k]).map(k=>'--'+k)]}}};
 }
 check(root,'Indica a pasta do vídeo');
 if(['clip','gif','moments'].includes(cmd)){
  check(!a&&!b,'Usa --output para definir o ficheiro de destino.');
  if(cmd==='moments')return moments(root,opt);
  check(!opt.query,'Procura a frase primeiro com lume moments e confirma os tempos.');
  return excerpt(root,{...opt,format:cmd==='gif'?'gif':'mp4'});
 }
 if(cmd==='timeline')return timeline(root,opt);
 if(cmd==='relink')return relink(root);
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
  case 'serve':return serve(p,opt);
  case 'rough':return await render(p,'rough',false,null,{verify:!!opt.verify});
  case 'approve':next=approve(p,a,rev,{strictCopy:!!opt['strict-copy']});break;
  case 'render':return await checkedRender(p,opt.engine,!!opt.master,{fast:!!opt.fast,verify:!!opt.verify});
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
  default:throw Error('Unknown command. Run lume help');
 }
 return summary(next);
}
const asJSON=process.argv.includes('--json');
main().then(r=>{if(r!==undefined)console.log(asJSON?JSON.stringify({ok:true,data:r}):typeof r==='string'?r:JSON.stringify(r,null,2))}).catch(e=>{
 if(asJSON)console.log(JSON.stringify({ok:false,error:agentError(e)}));else console.error('Lume · '+e.message);
 process.exitCode=1;
});
