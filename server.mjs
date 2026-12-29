import http from 'node:http';
import {typeCSS,typeFile} from './type.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {audiences} from './audiences.mjs';
import {boardCopy} from './copy.mjs';
import {app,open,read,update,approve,board,still,gates,summary,check,fonts,motions,nameOK,refresh} from './core.mjs';
import {publish} from './render.mjs';
import {preview} from './preview.mjs';
import {hash} from './core.mjs';
import {profiles,resolveTargets,framing,design,saveDesign} from './layouts.mjs';

function stream(req,res,f){
 const size=fs.statSync(f).size,ext=path.extname(f);
 const type={'.mp4':'video/mp4','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[ext];
 check(type,'Formato inválido');
 let start=0,end=size-1,code=200;
 if(req.headers.range){
  const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
  if(!match||+match[1]>=size){res.writeHead(416);return res.end()}
  start=+match[1];if(match[2])end=Math.min(end,+match[2]);code=206;
  check(end>=start,'Intervalo inválido');res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
 }
 res.writeHead(code,{'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
 if(req.method==='HEAD')return res.end();
 const file=fs.createReadStream(f,{start,end});file.on('error',()=>res.destroy());res.on('close',()=>file.destroy());file.pipe(res);
}
export function serve(project,opt={}){
 const prefix='/'+randomBytes(24).toString('hex')+'/';
 let origin,busy=false;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  const json=(x,s=200)=>{res.writeHead(s,{'Content-Type':'application/json'});res.end(JSON.stringify(x))};
  try{
   if('http://'+req.headers.host!==origin||!req.url.startsWith(prefix))return json({error:'Endereço inválido'},404);
   const route=req.url.slice(prefix.length).split('?')[0];
   let p=open(project.root);
   if(req.method==='POST'){
    check(!busy,'A renderizar. Aguarda.');
    check(req.headers.origin===origin&&req.headers['content-type']==='application/json','Origem inválida');
    let data='';req.setEncoding('utf8');for await(const chunk of req){data+=chunk;check(data.length<3000000,'Pedido demasiado grande')}
    const body=JSON.parse(data);
    p=open(project.root);check(body.revision===p.edit.revision,'O projeto mudou. Recarrega a página.');
    if(route==='save'){
     const {revision,clips,notes,designs,style,corrections,mix}=body;
     p=update(p,{revision,clips,notes,designs,style,corrections,mix});
    }else if(route==='approve')p=approve(p,body.stage,body.revision);
    else if(route==='export')return json(publish(p));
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
       const sub=spawn(process.execPath,[path.join(app,'lume.mjs'),'social',p.root,'--targets',ids.join(','),...(body.focus?['--focus',body.focus]:[])],{windowsHide:true,stdio:['ignore','pipe','pipe']});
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
       let log='';const sub=spawn(process.execPath,[path.join(app,'lume.mjs'),'render',p.root,'--engine',body.engine,...(body.master===true?['--master']:[])],{windowsHide:true,stdio:['ignore','ignore','pipe']});
       sub.stderr.on('data',d=>log=(log+d).slice(-1400));sub.on('error',reject);sub.on('close',n=>n?reject(Error(log||'Falha na renderização')):resolve());
      });p=open(project.root);
     }finally{busy=false}
    }else throw Error('Operação desconhecida');
    return json(summary(p));
   }
   check(['GET','HEAD'].includes(req.method),'Método inválido');
   if(['','ui.js','ui.css'].includes(route))return stream(req,res,path.join(app,'ui',route||'index.html'));
   if(route==='type.css'){
    res.writeHead(200,{'Content-Type':'text/css; charset=utf-8'});return res.end(typeCSS());
   }
   if(/^type-[a-z]+\.ttf$/.test(route))return stream(req,res,typeFile(route.slice(5,-4)));
   if(route==='preview')return stream(req,res,p.f('cache','preview.mp4'));
   if(route==='review'&&gates(p).render)return stream(req,res,p.f('exports','review-'+p.edit.render.key+'.mp4'));
   if(route==='reference'&&p.cfg.reference)return stream(req,res,p.f('edit','reference.jpg'));
   if(['font','logo'].includes(route)&&p.edit.brand?.[route])return stream(req,res,p.f('references',p.edit.brand[route]));
   if(route==='state'){
    refresh(p);
    return json({cfg:p.cfg,audience:audiences.find(a=>a.id===p.cfg.profile),copy:boardCopy(board(p),p.cfg.profile),words:p.words,edit:p.edit,wave:read(p.wave),suggest:read(p.f('edit','suggestions.json')),beats:board(p).map(b=>({...b,still:still(b)})),gates:gates(p),fonts,motions,
     profiles:profiles(),plan:design(p),base:hash(design(p)),assets:fs.readdirSync(p.f('B-roll')).filter(n=>nameOK(n)&&/\.(jpg|webp|jpeg|png|mp4|mov|mkv|webm|m4v)$/i.test(n))});
   }
   if(/^social-[0-9a-f]{20}\.jpg$/.test(route))return stream(req,res,p.f('cache',route));
   if(/^still-[0-9a-f]{18}\.jpg$/.test(route))return stream(req,res,p.f('cache',route));
   return json({error:'Não encontrado'},404);
  }catch(err){if(!res.headersSent)json({error:err.message},409);else res.destroy()}
 });
 server.listen(Number(opt.port||0),'127.0.0.1',()=>{
  origin='http://127.0.0.1:'+server.address().port;
  console.log(origin+prefix);
  if(opt.open)spawn(process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open',[origin+prefix],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.error('Abre o endereço acima no navegador.')).unref();
 });
 return server;
}
