import {localHeaders,childEnv,requestAllowed,publicError} from './privacy.mjs';
import http from 'node:http';
import {languageKit} from './language.mjs';
import {typeCSS,typeFile,typography,stack} from './type.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {audiences} from './audiences.mjs';
import {boardCopy} from './copy.mjs';
import {app,open,read,update,restore,versions,approve,board,still,gates,summary,check,fonts,motions,transitions,nameOK,asset,audioAsset,refreshAsync,sharpenPreview} from './core.mjs';
import {publish} from './render.mjs';
import {preview} from './preview.mjs';
import {hash} from './core.mjs';
import {openLine,post,lineState} from './live.mjs';
import {card} from './projects.mjs';
import {notice} from './updates.mjs';
import {profiles,resolveTargets,framing,design,saveDesign} from './layouts.mjs';

export function stream(req,res,f){
 const fileInfo=fs.lstatSync(f);
 check(fileInfo.isFile()&&fileInfo.nlink===1,'Ficheiro indisponível.');
 const size=fileInfo.size,ext=path.extname(f).toLowerCase();
 const type={'.mp4':'video/mp4','.mov':'video/quicktime','.webm':'video/webm','.m4v':'video/mp4','.mkv':'video/x-matroska','.avi':'video/x-msvideo','.mts':'video/mp2t','.m2ts':'video/mp2t',
  '.wav':'audio/wav','.mp3':'audio/mpeg','.flac':'audio/flac','.ogg':'audio/ogg','.m4a':'audio/mp4','.aac':'audio/aac','.opus':'audio/ogg','.aiff':'audio/aiff',
  '.gif':'image/gif','.jpeg':'image/jpeg','.avif':'image/avif','.webp':'image/webp','.bmp':'image/bmp','.tiff':'image/tiff','.tif':'image/tiff','.heic':'image/heic','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[ext];
 check(type,'Formato inválido');
 let start=0,end=size-1,code=200;
 if(req.headers.range){
  const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range),suffix=match&&!match[1];
  if(!match||(suffix?!+match[2]||!size:+match[1]>=size)){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
  // bytes=-500 asks for the last 500 bytes.
  if(suffix)start=Math.max(0,size-+match[2]);
  else{start=+match[1];if(match[2])end=Math.min(end,+match[2])}
  code=206;
  check(end>=start,'Intervalo inválido');res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
 }
 res.writeHead(code,{'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
 if(req.method==='HEAD'||!size)return res.end();
 const file=fs.createReadStream(f,{start,end});file.on('error',()=>res.destroy());res.on('close',()=>file.destroy());file.pipe(res);
}
export function serve(project,opt={}){
 sharpenPreview(project);
 const folders=new Set(),clients=new Set();
 const prefix='/'+randomBytes(24).toString('hex')+'/';
 let origin,busy=false,watcher=null,watchTimer=null;
 // What is saved from this page was decided by the person.
 const current=()=>({...open(project.root),by:'person'});
 const notify=()=>{
  if(!clients.size)return;
  try{
   const rev=read(path.join(project.root,'edit','cuts.json')).revision;
   const msg='event: revision\ndata: '+JSON.stringify({revision:rev})+'\n\n';
   for(const res of clients)try{res.write(msg)}catch{clients.delete(res)}
  }catch{}
 };
 try{
  watcher=fs.watch(path.join(project.root,'edit'),()=>{clearTimeout(watchTimer);watchTimer=setTimeout(notify,120)});
  watcher.unref?.();
 }catch{}
 const server=http.createServer(async(req,res)=>{
  localHeaders(res);
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; form-action 'none'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'");
  const json=(x,s=200)=>{res.writeHead(s,{'Content-Type':'application/json'});res.end(JSON.stringify(x))};
  try{
   if(!requestAllowed(req,origin,prefix))return json({error:'Endereço inválido'},404);
   const route=req.url.slice(prefix.length).split('?')[0];
   if(req.method==='GET'&&route==='events'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});
    clients.add(res);
    req.on('close',()=>clients.delete(res));
    try{const rev=read(path.join(project.root,'edit','cuts.json')).revision;res.write('event: revision\ndata: '+JSON.stringify({revision:rev})+'\n\n')}catch{}
    return;
   }
   let p=current();
   if(req.method==='POST'){
    check(!busy,'A renderizar. Aguarda.');
    check(req.headers.origin===origin&&req.headers['content-type']==='application/json','Origem inválida');
    let data='';req.setEncoding('utf8');for await(const chunk of req){data+=chunk;check(data.length<3000000,'Pedido demasiado grande')}
    const body=JSON.parse(data);
    // Another request may have started while this body was arriving.
    check(!busy,'A renderizar. Aguarda.');
    check(body.revision===p.edit.revision,'O projeto mudou. Recarrega a página.');
    if(route==='save'){
     const {revision,clips,notes,designs,style,corrections,mix,overlays,audioTracks}=body;
     p=update(p,{revision,clips,notes,designs,style,corrections,mix,overlays,audioTracks});
    }else if(route==='approve'){
     p=approve(p,body.stage,body.revision,{strictCopy:body.strictCopy===true});
     // An agent that is waiting can carry on. The approval itself lives in the project, not in this message.
     post(p.root,{kind:'approval',stage:body.stage,revision:p.edit.revision,text:'I approved '+({cut:'the cut',board:'the storyboard',final:'the final video',all:'the cut and the storyboard'})[body.stage]+' in the Nooncut editor at revision '+p.edit.revision+'. Confirm with nooncut status, then do the next step.'});
    }else if(route==='send'){
     check(typeof body.note==='string'&&body.note.length<=2000&&(body.beat===undefined||p.edit.clips.some(c=>c.id===body.beat))&&(body.track===undefined||(p.edit.audioTracks||[]).some(a=>a.id===body.track))&&(body.at===undefined||Number.isFinite(body.at)&&body.at>=0&&body.at<=86400),'Mensagem inválida.');
     const shot=(body.beat===undefined?'':' The selected shot is '+body.beat+'.')+(body.track===undefined?'':' The selected sound is '+body.track+'.')+(body.at===undefined?'':' The playhead is at '+body.at.toFixed(2)+' s of the film.');
     post(p.root,{kind:'edit',revision:p.edit.revision,note:body.note,...(body.beat===undefined?{}:{beat:body.beat}),...(body.track===undefined?{}:{track:body.track}),...(body.at===undefined?{}:{at:body.at}),text:'I am in the Nooncut editor, at revision '+p.edit.revision+'.'+shot+' '+(body.note.trim()?'My note: “'+body.note.trim()+'”.':'I finished my changes.')+' Inspect this revision before editing, keep my changes and edit this same project. I am watching it in the timeline, so do not render or export to show me.'});
     return json(lineState(p.root));
    }
    else if(route==='restore')p=restore(p,body.to,body.revision);
    else if(route==='export')return json(publish(p));
    else if(route==='timeline'){
     check(['resolve','premiere','finalcut','otio','all'].includes(body.format)&&[0,.5,1,2].includes(body.handles),'Formato ou margem inválida.');
     busy=true;
     try{
      const result=await new Promise((resolve,reject)=>{
       const args=[path.join(app,'nooncut.mjs'),'timeline',p.root,'--format',body.format,'--handles',String(body.handles),'--revision',String(p.edit.revision),'--json'];
       if(body.graphics===true)args.push('--graphics');
       if(body.notes===true)args.push('--notes');
       const sub=spawn(process.execPath,args,{env:childEnv(process.env,{engine:true}),windowsHide:true,stdio:['ignore','pipe','pipe']});
       let out='',err='';sub.stdout.setEncoding('utf8');sub.stderr.setEncoding('utf8');
       sub.stdout.on('data',d=>out+=d);sub.stderr.on('data',d=>err=(err+d).slice(-1300));
       sub.on('error',reject);sub.on('close',code=>{
        try{const value=JSON.parse(out);if(code!==0||!value.ok)return reject(Error(value.error?.message||'Transferência incompleta.'));resolve(value.data)}
        catch{reject(Error(err||'Falha a preparar os ficheiros.'))}
       });
      });
      const id=path.basename(result.folder);
      check(/^timeline-[0-9a-f]{12}$/.test(id)&&result.folder===p.f('exports',id),'Pasta inválida.');
      folders.add(id);return json({...result,id});
     }finally{busy=false}
    }else if(route==='open-timeline'){
     check(folders.has(body.id),'Pasta indisponível.');
     const target=p.f('exports',body.id);
     check(fs.realpathSync(target)===path.join(fs.realpathSync(p.root),'exports',body.id),'Pasta inválida.');
     await new Promise((resolve,reject)=>{
      const child=spawn(process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open',[target],{env:childEnv(process.env,{engine:true}),windowsHide:true,stdio:'ignore'});
      child.once('error',reject);child.once('spawn',()=>{child.unref();resolve()});
     });
     return json({ok:true});
    }
    else if(route==='design'){
     check(body.base===hash(design(p)),'Os formatos mudaram. Recarrega a página.');
     saveDesign(p,body.plan);
     return json({plan:design(p),base:hash(design(p))});
    }else if(route==='frame'){
     busy=true;
     try{return json(await preview(p,body.target,body.beat,body.primary===true))}finally{busy=false}
    }else if(route==='social'){
     check(gates(p).final,'Aguarda a aprovação da montagem.');
     const ids=resolveTargets(body.targets);framing(body.focus);check(body.base===hash(design(p)),'O plano mudou. Reabre o editor.');
     busy=true;
     try{
      const result=await new Promise((resolve,reject)=>{
       const sub=spawn(process.execPath,[path.join(app,'nooncut.mjs'),'social',p.root,'--targets',ids.join(','),...(body.focus?['--focus',body.focus]:[])],{env:childEnv(process.env,{engine:true}),windowsHide:true,stdio:['ignore','pipe','pipe']});
       let out='',err='';
       sub.stdout.on('data',d=>out+=d);sub.stderr.on('data',d=>err=(err+d).slice(-1300));
       sub.on('error',reject);sub.on('close',n=>{try{if(n)throw Error(err||'Exportação incompleta');resolve(JSON.parse(out))}catch(e){reject(e)}});
      });
      return json(result);
     }finally{busy=false}
    }
    else if(route==='render'){
     check(['hyperframes','remotion'].includes(body.engine)&&gates(p).board,'Aguarda aprovação do storyboard');
     busy=true;
     try{
      await new Promise((resolve,reject)=>{
       let log='';const sub=spawn(process.execPath,[path.join(app,'nooncut.mjs'),'render',p.root,'--engine',body.engine,...(body.master===true?['--master']:[])],{env:childEnv(process.env,{engine:true}),windowsHide:true,stdio:['ignore','ignore','pipe']});
       sub.stderr.on('data',d=>log=(log+d).slice(-1400));sub.on('error',reject);sub.on('close',n=>n?reject(Error(log||'Falha na renderização')):resolve());
      });p=current();
     }finally{busy=false}
    }else throw Error('Operação desconhecida');
    return json(summary(p));
   }
   check(['GET','HEAD'].includes(req.method),'Método inválido');
   if(['','ui.js','play.js','merge.js','words.js','news.js','ui.css'].includes(route))return stream(req,res,path.join(app,'ui',route||'index.html'));
   if(route==='language.js'){
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});return res.end('window.lumeText=('+languageKit.toString()+')()');
   }
   if(route==='type.css'){
    res.writeHead(200,{'Content-Type':'text/css; charset=utf-8'});return res.end(typeCSS());
   }
   if(/^type-[a-z0-9]+\.ttf$/.test(route))return stream(req,res,typeFile(route.slice(5,-4)));
   if(route==='preview')return stream(req,res,p.f('cache','preview.mp4'));
   if(route==='review'&&gates(p).render)return stream(req,res,p.f('exports','review-'+p.edit.render.key+'.mp4'));
   if(route==='reference'&&p.cfg.reference)return stream(req,res,p.f('edit','reference.jpg'));
   if(route.startsWith('broll/')){
    let name;
    try{name=decodeURIComponent(route.slice(6))}catch{return json({error:'Invalid B-roll path.'},400)}
    const file=asset(p.root,'B-roll',name);
    if(fs.existsSync(file))return stream(req,res,file);
   }
   if(['font','logo'].includes(route)&&p.edit.brand?.[route])return stream(req,res,p.f('references',p.edit.brand[route]));
   if(route==='score'&&p.edit.score)return stream(req,res,p.f('references',p.edit.score.file));
   if(route.startsWith('sound/')){
    let name;
    try{name=decodeURIComponent(route.slice(6))}catch{return json({error:'Invalid sound path.'},400)}
    // Undo can bring back a sound that the saved film no longer uses, so any sound of this project plays.
    if(fs.existsSync(audioAsset(p.root,name)))return stream(req,res,audioAsset(p.root,name));
   }
   if(route==='news')return json(await notice());
   if(route==='live')return json(lineState(p.root));
   if(route==='history'){
    const before=new URL(req.url,origin).searchParams.get('before');
    return json(versions(p,before===null?{}:{before:Number(before)}));
   }
   if(route==='state'){
    await refreshAsync(p);
    const currentBoard=board(p);
    const type=typography(p.edit.style,[...p.words.map(w=>w.text),...currentBoard.flatMap(b=>[b.title,b.label,b.line])],p.language);
    // When a file is replaced under the same name, its stamp changes and the players fetch it again.
    const stamps={},used=[...(p.edit.audioTracks||[]).map(a=>['references',a.asset]),...(p.edit.score?[['references',p.edit.score.file]]:[]),...currentBoard.filter(b=>b.asset).map(b=>['B-roll',b.asset]),...(p.edit.overlays||[]).map(o=>['B-roll',o.asset])];
    for(const [where,name] of used)try{stamps[name]=Math.round(fs.statSync(p.f(where,name)).mtimeMs).toString(36)}catch{}
    return json({cfg:{...p.cfg,...card(p.root)},typography:type,stack:stack(type),audience:audiences.find(a=>a.id===p.cfg.profile),copy:boardCopy(currentBoard,p.cfg.profile),words:p.words,edit:p.edit,wave:read(p.wave),suggest:read(p.f('edit','suggestions.json')),beats:currentBoard.map(b=>({...b,still:still(b)+'?'+p.cfg.sha.slice(0,12)})),stamps,gates:gates(p),fonts,motions,transitions,
     profiles:profiles(),plan:design(p),base:hash(design(p)),assets:fs.readdirSync(p.f('B-roll')).filter(n=>nameOK(n)&&/\.(jpg|webp|jpeg|png|mp4|mov|mkv|webm|m4v)$/i.test(n))});
   }
   if(/^social-[0-9a-f]{20}\.jpg$/.test(route))return stream(req,res,p.f('cache',route));
   if(/^still-[0-9a-f]{18}\.jpg$/.test(route))return stream(req,res,p.f('cache',route));
   return json({error:'Não encontrado'},404);
  }catch(err){if(!res.headersSent)json({error:publicError(err)},409);else res.destroy()}
 });
 server.isBusy=()=>busy;
 server.on('close',()=>{watcher?.close();clearTimeout(watchTimer);for(const c of clients)try{c.end()}catch{}clients.clear()});
 openLine(project.root);
 server.listen(Number(opt.port||0),'127.0.0.1',()=>{
  origin='http://127.0.0.1:'+server.address().port;
  server.localURL=origin+prefix;if(!opt.quiet)console.log(origin+prefix);
  if(opt.open)spawn(process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open',[origin+prefix],{env:childEnv(process.env,{engine:true}),windowsHide:true,stdio:'ignore'}).on('error',()=>console.error('Abre o endereço acima no navegador.')).unref();
 });
 return server;
}
