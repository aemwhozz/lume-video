import {choices,colors,startPrompt,setDirection,templates,template} from './creative.mjs';
import {interview,briefText} from './brief.mjs';
import {libraryFolder,openLine,post,lineState} from './live.mjs';
import {localHeaders,childEnv,requestAllowed,scoped,publicError} from './privacy.mjs';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {app,open,check} from './core.mjs';
import {serve,stream} from './server.mjs';
import {projects,findProject,projectId,picture,rename,archive,duplicate,remove} from './projects.mjs';
import {clean} from './tidy.mjs';
import {notice} from './updates.mjs';
import {typeFile} from './type.mjs';
import {profiles} from './layouts.mjs';
import {assistants,plannerZip,plannerText} from './assistants.mjs';
import {createCollection,collections,locate,accept,inventory,importMedia,itemInfo,original,sample,include,handoff,saveRequest,versionFolder,parsePlan,prepareAssembly} from './inbox.mjs';

async function body(req){
 let buffer='';req.setEncoding('utf8');
 for await(const chunk of req){buffer+=chunk;check(buffer.length<500000,'Pedido demasiado longo.')}
 return JSON.parse(buffer);
}
function execute(args,plan){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[path.join(app,'nooncut.mjs'),...args,'--json'],{windowsHide:true,stdio:['pipe','pipe','pipe'],env:childEnv(process.env,{engine:true})});
  let result='',log='';
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',s=>result+=s);
  child.stderr.on('data',s=>log=(log+s).slice(-900));
  child.on('error',reject);child.stdin.on('error',()=>{});
  child.on('close',code=>{
   try{
    const data=JSON.parse(result);
    if(code!==0||!data.ok)throw Error(data.error?.message||log||'O motor não conseguiu criar a montagem.');
    resolve(data.data);
   }catch(err){reject(new Error(err instanceof SyntaxError?log||'Tarefa interrompida.':err.message))}
  });child.stdin.end(plan?JSON.stringify(plan):'');
 });
}
export function desk(directory,opt={}){
 const parent=libraryFolder(directory);
 const base='/'+randomBytes(24).toString('hex')+'/';
 const busy=new Set(),opened=new Map();
 let origin;
 const editor=async project=>{
  const key=projectId(project);
  if(!opened.has(key)){
   const child=serve(open(project),{quiet:true});opened.set(key,child);
   await once(child,'listening');
  }
  const url=opened.get(key).localURL;
  check(url,'Tenta abrir o editor novamente.');return url;
 };
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
  localHeaders(res);
  const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))};
  try{
   if(!requestAllowed(req,origin,base))return json({error:'Pedido desconhecido.'},404);
   const [route,id,key,extra]=req.url.slice(base.length).split('?')[0].split('/');
   check(!extra,'Pedido desconhecido.');
   if(req.method==='GET'||req.method==='HEAD'){
    if(['','desk.js','words.js','news.js','desk.css'].includes(route))return stream(req,res,path.join(app,'ui',route||'desk.html'));
    if(route==='heading.ttf'||route==='body.ttf')return stream(req,res,typeFile(route==='body.ttf'?'hankengrotesk':'bacasimeantique'));
    if(route==='planner.txt'){
     const file=Buffer.from(plannerText());
     res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="Nooncut-for-AI.txt"','Content-Length':file.length});
     return res.end(req.method==='HEAD'?undefined:file);
    }
    if(route==='skill.zip'){
     const file=plannerZip();
     res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="nooncut-planner.zip"','Content-Length':file.length});
     return res.end(req.method==='HEAD'?undefined:file);
    }
    if(route==='library')return json({parent,creative:{choices,colors},collections:collections(parent),assistants:assistants(),accept,targets:profiles().map(f=>[f.id,f.name])});
    if(route==='news')return json(await notice());
    if(route==='live')return json(lineState(parent));
    if(route==='films')return json(projects(parent));
    if(route==='film'){
     const {root}=findProject(parent,id);
     if(key==='picture')return stream(req,res,picture(root));
     check(key==='open'&&req.method==='GET','Pedido desconhecido.');
     res.writeHead(302,{Location:await editor(root)});return res.end();
    }
    const root=locate(parent,id);
    if(route==='state')return json({...inventory(root,false),busy:busy.has(id)});
    if(/^sample[012]$/.test(route))return stream(req,res,sample(root,key,Number(route.at(-1))));
    if(route==='media')return stream(req,res,original(root,key));
    if(route==='thumbnail'){itemInfo(root,key);return stream(req,res,scoped(root,'cache',key+'.jpg'))}
    if(route==='excerpt'){
     check(/^nooncut-[a-f0-9-]{36}\.(gif|mp4)$/.test(key),'Excerto inválido.');
     return stream(req,res,scoped(root,'exports',key));
    }
    if(route==='rough')return stream(req,res,scoped(versionFolder(root,key),'exports','rough.mp4'));
    if(route==='editor'){
     res.writeHead(302,{Location:await editor(versionFolder(root,key))});return res.end();
    }
    throw Error('Ficheiro desconhecido.');
   }
   check(req.method==='POST'&&req.headers.origin===origin&&req.headers['x-lume']==='studio','Pedido inválido.');
   if(route!=='upload')check(req.headers['content-type']?.split(';')[0]==='application/json','Usa um pedido JSON.');
   if(route==='close'){
    check(!busy.size&&![...opened.values()].some(child=>child.isBusy?.()),'Espera que a tarefa termine.');
    for(const child of opened.values()){child.close();child.closeAllConnections()}
    opened.clear();
    origin=null;
    res.setHeader('Connection','close');
    res.once('finish',()=>{server.close();server.closeAllConnections()});
    return json({closed:true});
   }
   if(route==='idea')return json({text:startPrompt(await body(req))});
   if(route==='brief'){
    const {answers,lang}=await body(req),step=interview(answers,lang);
    return json(step.stage==='ready'?{...step,text:briefText(step,lang)}:step);
   }
   // The person pressed Send. The text goes to the agent on this computer and nowhere else.
   if(route==='send'&&!id){
    const input=await body(req);
    post(parent,{kind:'request',brief:input.brief||'',target:input.target||'',text:startPrompt(input)});
    return json(lineState(parent));
   }
   if(route==='new'){
    const {name}=await body(req);return json(inventory(createCollection(parent,name),false));
   }
   if(route==='film'){
    const {root}=findProject(parent,id),input=await body(req),child=opened.get(id);
    check(!busy.has(id)&&!child?.isBusy(),'Espera que a tarefa termine.');
    busy.add(id);
    try{
     if(key==='rename')rename(root,input.name);
     else if(key==='archive')archive(root,input.archived);
     else if(key==='duplicate')await duplicate(root,input.name);
     else if(key==='clean')return json(clean(open(root)));
     else if(key==='delete'){
      check(input.confirm===true,'Pedido inválido.');
      if(child){const closed=once(child,'close');child.close();child.closeAllConnections();await closed;opened.delete(id)}
      await remove(root);
     }else throw Error('Operação inválida.');
     return json({ok:true});
    }finally{busy.delete(id)}
   }
   const root=locate(parent,id);
   check(!busy.has(id),'A preparar o projeto. Aguarda.');
   busy.add(id);
   try{
    if(route==='upload')return json(await importMedia(root,decodeURIComponent(req.headers['x-name']||''),req));
    const input=await body(req);
    if(route==='moments'||route==='excerpt'){
     check(itemInfo(root,key).kind==='video','Escolhe um vídeo.');original(root,key);
     check(input.revision===inventory(root,false).revision,'A seleção mudou. Atualiza o projeto.');
     const args=[root,'--asset',key,'--revision',input.revision];
     if(route==='moments'){
      check(typeof input.query==='string'&&input.query.length<=300,'Procura uma frase curta.');
      return json(await execute(['moments',...args,'--query='+input.query]));
     }
     check(['gif','mp4'].includes(input.format)&&Number.isFinite(input.start)&&Number.isFinite(input.end),'Indica os dois tempos.');
     const gif=input.format==='gif';
     const result=await execute([gif?'gif':'clip',...args,'--start',String(input.start),'--end',String(input.end)]);
     return json({...result,file:path.basename(result.file)});
    }
    if(route==='direction')return json(setDirection(root,input.direction,input.revision));
    if(route==='templates')return json(templates(root));
    if(route==='template')return json(template(root,input.op,input.scope,input.name,input));
    if(route==='include'){check(typeof input.keep==='boolean','Seleção inválida.');include(root,key,input.keep);return json({ok:true})}
    if(route==='listen'){itemInfo(root,key);const {language,text}=await execute(['listen',root,key]);return json({language,text})}
    if(route==='remember'){saveRequest(root,input);return json({ok:true})}
    if(route==='send'){
     const text=handoff(root,{...input,mode:'local',agent:undefined}),{direction,revision}=inventory(root,false);
     saveRequest(root,input);
     post(root,{kind:'request',brief:input.brief||'',target:input.target||'',direction,revision,text});
     return json(lineState(parent));
    }
    if(route==='handoff'){
     const text=handoff(root,input);
     if(input.remember===true)saveRequest(root,input);
     return json({text});
    }
    if(route==='validate'||route==='assemble'){
     const plan=parsePlan(input.text),spec=prepareAssembly(root,plan);
     if(route==='validate')return json(spec);
     const result=await execute(['assemble',root,'-'],plan);
     return json({id:result.id,seconds:result.seconds,warnings:result.warnings});
    }
    throw Error('Operação inválida.');
   }finally{busy.delete(id)}
  }catch(err){if(!res.headersSent)json({error:publicError(err)},409);else res.destroy()}
 });
 server.requestTimeout=2*60*60*1000;
 server.on('close',()=>{for(const child of opened.values())child.close()});
 openLine(directory?parent:undefined);
 server.listen(Number(opt.port||0),'127.0.0.1',()=>{
  origin='http://127.0.0.1:'+server.address().port;
  server.localURL=origin+base;console.log(server.localURL);
  if(opt.open){
   const url=server.localURL;
   const [bin,args]=process.platform==='win32'?['explorer.exe',[url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]];
   spawn(bin,args,{env:childEnv(),windowsHide:true,stdio:'ignore'}).on('error',()=>console.error('Abre o endereço acima.'));
  }
 });
 return server;
}
