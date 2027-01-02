#!/usr/bin/env node
import {privacyInfo,privateDefaults} from './privacy.mjs';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {home,mkdir,windows} from './core.mjs';
import {updateRelease,notice,news,newsLine,checksUpdates} from './updates.mjs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {app,rt,py,ff,probe,hf,gsap,chrome,playwright,read,write,open,init,replaceSource,approve,update,restore,versions,summary,check,run,validStyle,styleFile} from './core.mjs';
import {brand,applyBrand,music,align,plan,avatar,proofPage} from './extras.mjs';
import {render,publish} from './render.mjs';
import {serve} from './server.mjs';
import {checkedRender,stdio,serveHttp} from './bridge.mjs';
import {inspect,contract,apply,hooks,fillers,guide,agentError} from './agent.mjs';
import {reframe} from './reframe.mjs';
import {indexBroll,findBroll} from './broll.mjs';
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
import {interview,terminal} from './brief.mjs';
import {sfx} from './sfx.mjs';
import {tracks,sounds as recordings,addSound,bringSound,matchSounds,checkSounds} from './sounds.mjs';
import {libraryFolder,listenForApp,say,activity} from './live.mjs';
import {projects,remember} from './projects.mjs';
import {clean} from './tidy.mjs';
import {colors,choices,creativePlan,directionState,setDirection,template,templates} from './creative.mjs';
import {assistants,discovery} from './assistants.mjs';
import {timeline,relink} from './timeline.mjs';
import {inventory,handoff,listen,assemble,parsePlan} from './inbox.mjs';
import {catalog,typography,supportCatalog} from './type.mjs';
import {checkCopy} from './copy.mjs';
privateDefaults();
const options=Object.fromEntries(['title','brand','music','treatment','profile','variation','lang','size','fps','words','hook','style','reference','engine','revision','logo','font','gain','offset','bpm','submit','job','import','brief','port','seed'].map(k=>[k,{type:'string'}]));
options.model={type:'string'};options.codec={type:'string'};options.version={type:'boolean'};
for(const k of ['end','from-frame','to-frame','width','output','cli','scope','provider','agent','format','handles','target','targets','fit','focus','query','limit','beat','at','stage','asset','approved','start','duration','url','smooth','speakers','timeout'])options[k]={type:'string'};
for(const k of ['subject-known','dry-run','include-words','json','write','capture','preview','render','share-text','share-media','allow-web','allow-writes','scan','speech','gemini','cut-fillers','diarize','apply'])options[k]={type:'boolean'};
const payload=file=>file==='-'?JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')):read(file);
for(const k of ['notes','graphics','open','list-support','silent','consent','paid','help','master','fast','verify','strict-copy','http'])options[k]={type:'boolean'};
async function main(){
 const {positionals:[cmd,root,a,b],values:opt}=parseArgs({options,allowPositionals:true});
 const rev=Number(opt.revision);
 if(opt['dry-run'])check(['clean','edit','plan','apply','social','showcase','assemble','timeline','reframe'].includes(cmd),'This command does not support --dry-run. No changes applied.');
 if(opt.write)check(['mcp','connect'].includes(cmd),'--write is only valid with mcp and connect.');
 if(opt['share-text']||opt['share-media'])check(root&&['connect','mcp'].includes(cmd),'Sharing flags require an MCP connection to a project or collection.');
 if(cmd==='privacy')return privacyInfo(checksUpdates());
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
  check(!a&&!opt.paid&&!opt.submit,'Use nooncut provider higgsfield or nooncut provider higgsfield quote REQUEST. No automatic generation.');
  return providerPlan(root);
 }
 if(cmd==='brief'){
  const seconds=opt.duration===undefined?undefined:Number(opt.duration),given=root?payload(root):{};
  const answers={...given,...(opt.brief?{subject:opt.brief}:{}),...(opt.target?{target:opt.target}:{}),...(seconds===undefined?{}:{seconds})};
  // A person at a terminal answers by number. Agents and scripts get the structured round.
  if(!root&&!opt.json&&process.stdin.isTTY&&process.stdout.isTTY)return terminal(answers,opt.lang||Intl.DateTimeFormat().resolvedOptions().locale);
  return interview(answers,opt.lang);
 }
 if(cmd==='sfx')return sfx(root,{output:opt.output,seconds:opt.duration===undefined?undefined:Number(opt.duration),seed:opt.seed===undefined?undefined:Number(opt.seed)});
 if(cmd==='tracks')return tracks([root,a,b].filter(Boolean).join(' '));
 if(cmd==='sounds'){
  if(root==='add')return addSound(open(a),b);
  if(root==='match'&&a&&b)return matchSounds(open(a),payload(b));
  if(root==='bring'&&a&&b)return bringSound(open(a),path.resolve(b),{name:opt.title,start:opt.start,duration:opt.duration});
  if(root==='check'&&a)return checkSounds(open(a),{offset:opt.offset});
  return recordings([root,a,b].filter(Boolean).join(' '));
 }
 if(cmd==='cues')return cues(root,opt);
 if(cmd==='scene')return scene(root,opt);
 if(cmd==='studio')return studio(root,opt);
 if(cmd==='copy'){
  const data=payload(root);
  const plan=typeof data==='string'?{text:data}:data;
  check(plan&&typeof plan==='object','Provide a plan or JSON file with a text field.');
  const profile=opt.profile||plan.profile;
  if(profile)audience(profile);
  const result=checkCopy({...plan,profile});
  check(result.checked,'Provide text to review.');return result;
 }
 if(cmd==='guide')return guide(root);
 const release=read(path.join(app,'release.json'));
 const marker=path.join(home,'.lume-install');
 if(cmd==='version'||opt.version)return {version:release.version,build:release.build,app,source:fs.existsSync(marker)?read(marker).source:app};
 if(!cmd||cmd==='help'||opt.help)return fs.readFileSync(path.join(app,'GUIDE.md'),'utf8');
 const feedback=path.join(home,'ideas');
 if(cmd==='ideas')return fs.existsSync(feedback)?fs.readdirSync(feedback).filter(f=>/^[a-f0-9-]{36}\.json$/.test(f)).map(f=>read(path.join(feedback,f))).sort((a,b)=>a.date.localeCompare(b.date)):[];
 if(cmd==='idea'){
  check(root&&root.length<=1800&&!a,'Use: nooncut idea "A general suggestion without private video data"');
  const item={id:randomUUID(),date:new Date().toISOString(),version:release.version,idea:root,state:'open'};
  mkdir(feedback);write(path.join(feedback,item.id+'.json'),item);return item;
 }
 if(cmd==='update'||cmd==='check-update')return updateRelease(cmd==='update');
 if(cmd==='serve')notice().then(n=>{if(n)console.error(newsLine(n))});
 if(cmd==='doctor'){
  const ready=[...(windows?[ff,probe]:[]),hf,gsap,chrome,py,path.join(rt,'model/model.bin'),path.join(rt,'lume-scene.jsx')].every(x=>x&&fs.existsSync(x));
  run(probe,['-version']);
  const pkgs=read(path.join(rt,'package.json')).dependencies;
  const python=run(py,['-c','import faster_whisper,librosa,pypdf,PIL,fontTools,onnxruntime,scipy.cluster.hierarchy;print(faster_whisper.__version__,librosa.__version__,onnxruntime.__version__,scipy.__version__)']).trim();
  const browser=await playwright().launch({executablePath:chrome});const version=browser.version();await browser.close();
  const models={rnnoise:fs.existsSync(path.join(app,'models','rnnoise-sh.rnnn')),yunet:fs.existsSync(path.join(app,'models','yunet-face.onnx'))};
  const update=news();
  return {ready,version:release.version,...(update?{update}:{}),rt,python,chrome:version,ffmpeg:run(ff,['-version']).split('\n')[0].trim(),packages:pkgs,turbo:fs.existsSync(path.join(rt,'turbo/model.bin')),models};
 }
 if(cmd==='direct'){
  const options={brief:opt.brief,target:opt.target,subjectKnown:!!opt['subject-known'],seconds:opt.duration===undefined?undefined:Number(opt.duration)};
  const direction=a?payload(a):root?directionState(root).direction:{};
  const plan=creativePlan({...options,direction});
  const state=!root?{choices,colors}:a?setDirection(root,direction,opt.revision):directionState(root);
  return {...state,plan};
 }
 if(cmd==='template'){
  check(root,'Specify a collection or project folder.');
  if(a==='list')return templates(root);
  const result=template(root,a,opt.scope,b,{revision:opt.revision});
  return a==='load'?setDirection(root,result,opt.revision):result;
 }
 if(cmd==='assistants')return assistants(root);
 if(cmd==='discovery')return discovery();
 if(cmd==='formats')return profiles();
 if(cmd==='start'){desk(root,opt);notice().then(n=>{if(n)console.error(newsLine(n))});return}
 if(cmd==='wait')return listenForApp(root,{timeout:opt.timeout===undefined?undefined:Number(opt.timeout)});
 if(cmd==='say'){check(root&&a,'Usage: nooncut say FOLDER "What you are doing now"');return say(root,a)}
 if(cmd==='inbox'){check(root,'Specify a collection folder.');return inventory(root)}
 if(cmd==='listen'){check(root&&a,'Usage: nooncut listen COLLECTION MEDIA_ID');return listen(root,a,opt.lang)}
 if(cmd==='handoff'){check(root,'Specify a collection folder.');return handoff(root,{mode:a||'chat',agent:opt.agent,provider:opt.provider,brief:opt.brief,target:opt.target,speech:!!opt.speech})}
 if(cmd==='assemble'){
  check(root&&a,'Usage: nooncut assemble COLLECTION plan.json|-');
  const data=parsePlan(fs.readFileSync(a==='-'?0:a,'utf8'));
  return assemble(root,data,!!opt['dry-run']);
 }
 if(cmd==='mcp'||cmd==='connect'){
  check(root||!opt.write,'Specify a project or collection folder to enable write access.');
  const dir=root?path.resolve(root):undefined;
  const grants={shareText:!!opt['share-text'],shareMedia:!!opt['share-media']};
  if(cmd==='mcp'&&opt.http){
   let port=0;
   if(opt.port!==undefined){
    check(/^\d+$/.test(opt.port)&&Number(opt.port)>=0&&Number(opt.port)<=65535,'--port must be an integer between 0 and 65535.');
    port=Number(opt.port);
   }
   const srv=serveHttp(dir,!!opt.write,grants,port);
   await new Promise((resolve,reject)=>{srv.once('listening',resolve);srv.once('error',reject)});
   console.error(`Nooncut MCP (Streamable HTTP) listening on ${srv.mcpUrl}`);
   console.error(`Authorization: Bearer ${srv.token}`);
   return;
  }
  if(cmd==='mcp')return stdio(dir,!!opt.write,grants);
  return {mcpServers:{'nooncut':{command:process.execPath,args:[path.join(app,'nooncut.mjs'),'mcp',...(dir?[dir]:[]),...['share-text','share-media','write'].filter(k=>opt[k]).map(k=>'--'+k)]}}};
 }
 if(cmd==='projects')return projects(libraryFolder(root));
 check(root,'Specify a project or video path.');
 if(['clip','gif','moments'].includes(cmd)){
  check(!a&&!b,'Use --output to specify the destination file.');
  if(cmd==='moments')return moments(root,opt);
  check(!opt.query,'Search phrases first with nooncut moments and confirm exact timestamps.');
  return excerpt(root,{...opt,format:cmd==='gif'?'gif':'mp4'});
 }
 if(cmd==='timeline')return timeline(root,opt);
 if(cmd==='relink')return relink(root);
 if(cmd==='index')return indexBroll(root);
 if(cmd==='find-broll')return findBroll(root,opt.query,{limit:opt.limit});
 if(cmd==='compare')return compare(root,a,b,opt);
 if(cmd==='watch')return watch(root,a,opt);
 if(cmd==='showcase'&&opt.scan)return discover(root,opt);
 if(cmd==='showcase')return showcase(root,a,opt);
 if(cmd==='social')return social(root,{...opt,dryRun:opt['dry-run']});
 if(cmd==='init'){
  if(opt.target){
   const spec=profiles().find(x=>x.id===opt.target);check(spec,'Choose a valid target from nooncut formats.');
   const size=spec.width+'x'+spec.height;
   check(!opt.size||opt.size===size,'Use '+size+' for '+spec.name);
   check(!opt.fps||+opt.fps>=spec.minFPS,'Use at least '+spec.minFPS+' fps.');
   opt.size=size;
  }
  if(opt.profile)opt.profileStyle=look(opt.profile,opt.variation);
  else check(!opt.variation,'Specify --profile when selecting a variation.');
  const p=init(root,a,opt);remember(p.root);
  if(opt.brief)write(p.f('edit','request.txt'),opt.brief);
  return summary(p);
 }
 const p=open(root);let next;
 remember(p.root);
 switch(cmd){
  case 'social-plan':if(a)saveDesign(p,read(a));return design(p);
  case 'status':return summary(p);
  case 'history':return versions(p,opt.limit===undefined?{}:{limit:Number(opt.limit)});
  case 'clean':return clean(p,{dryRun:!!opt['dry-run']});
  case 'inspect':return inspect(p,{...opt,includeWords:opt['include-words']});
  case 'apply':check(a,'Specify an operations JSON file or - for stdin.');return apply(p,payload(a),!!opt['dry-run']);
  case 'audit':return audit(p,opt.stage);
  case 'frame':return frame(p,opt);
  case 'hooks':return hooks(p);
  case 'fillers':return fillers(p);
  case 'reframe':return reframe(p,opt);
  // The address is already printed. The server itself is not an answer for the terminal.
  case 'serve':serve(p,opt);return;
  case 'rough':return await render(p,'rough',false,null,{verify:!!opt.verify});
  case 'approve':next=approve(p,a,rev,{strictCopy:!!opt['strict-copy']});break;
  case 'render':return await checkedRender(p,opt.engine,!!opt.master,{fast:!!opt.fast,verify:!!opt.verify,codec:opt.codec});
  case 'export':return publish(p);
  case 'edit':{
   const data=payload(a); if(opt['dry-run'])return {...summary({...p,edit:prepare(p,data)}),dryRun:true};
   next=update(p,data);break;
  }
  case 'plan':next=plan(p,a,opt['dry-run']);if(opt['dry-run'])return {...summary(next),dryRun:true};break;
  case 'brand':return brand(p,a,opt);
  case 'brand-preview':return proofPage(p);
  case 'apply-brand':next=applyBrand(p,rev);break;
  case 'replace':check(a,'Usage: nooncut replace PROJECT NEW_TAKE.mp4');next=replaceSource(p,a,opt.revision===undefined?undefined:rev);break;
  case 'music':next=music(p,a,opt);break;
  case 'align':{const result=align(p,rev);return {changes:result.changes,...summary(result.project)}}
  case 'avatar':return avatar(p,a,b,opt);
  case 'restore':{
   check(/^\d+$/.test(a),'Specify the revision number to restore.');
   next=restore(p,Number(a),rev);break;
  }
  case 'save-style':{
   const dest=styleFile(a);check(!fs.existsSync(dest),'Style name already exists.');
   write(dest,validStyle(p.edit.style));return {style:dest};
  }
  case 'use-style':next=update(p,{revision:rev,style:read(styleFile(a))});break;
  default:throw Error('Unknown command. Run nooncut help');
 }
 return summary(next);
}
const asJSON=process.argv.includes('--json');
// Long steps show up in the open app, whoever started them.
const [step,folder]=process.argv.slice(2),visible=['inbox','listen','assemble','init','apply','reframe','index','audit','rough','render','social','export','timeline','showcase','music','align'].includes(step)&&folder&&!folder.startsWith('-')&&!process.argv.includes('--dry-run');
if(visible)activity(folder,{cmd:step,state:'working',pid:process.pid});
main().then(r=>{if(visible)activity(folder,{cmd:step,state:'done'});return r},e=>{if(visible)activity(folder,{cmd:step,state:'failed'});throw e}).then(r=>{if(r!==undefined)console.log(asJSON?JSON.stringify({ok:true,data:r}):typeof r==='string'?r:JSON.stringify(r,null,2))}).catch(e=>{
 if(asJSON)console.log(JSON.stringify({ok:false,error:agentError(e)}));else console.error('Nooncut · '+e.message);
 process.exitCode=1;
});
