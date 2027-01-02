// Every film on this computer in one list, and what can be done to a whole project.
// Nooncut remembers only the folder of each project, in its own folder on this computer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {app,home,open,read,write,check,gates,board,still,sec,outputTimes,windows} from './core.mjs';
import {collections,locate} from './inbox.mjs';
import {childEnv,scoped} from './privacy.mjs';
import {space,inUse} from './tidy.mjs';

const real=f=>{try{return fs.realpathSync.native(f)}catch{return path.resolve(f)}};
const same=f=>windows?real(f).toLowerCase():real(f);
export const projectId=root=>createHash('sha256').update(same(root)).digest('hex').slice(0,24);
const known=path.join(home,'known');
/** Remembers where a project is, so that it shows up in the app wherever it was created. Temporary folders are left out. */
export function remember(root,store=known){
 try{
  const dir=same(root),temp=same(os.tmpdir())+path.sep;
  if(store===known&&dir.startsWith(temp))return;
  const file=path.join(store,projectId(root)+'.json');
  if(!fs.existsSync(file))write(file,{root:real(root)});
 }catch{}
}
const isProject=root=>{try{return read(path.join(root,'project.json')).lume===1}catch{return false}};
const folders=dir=>{try{return fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name)}catch{return []}};
/** Roots of every project: the versions of each collection, the folders beside them and the remembered ones. */
function roots(parent,store=known){
 const found=new Map(),add=(root,extra={})=>{const id=projectId(root);if(!found.has(id)&&isProject(root))found.set(id,{id,root,...extra})};
 for(const c of collections(parent)){
  const dir=path.join(locate(parent,c.id),'versions'),made=folders(dir).filter(n=>/^v[a-f0-9]{12}$/.test(n)&&fs.existsSync(path.join(dir,n,'assembly.json')));
  const when=n=>{try{return read(path.join(dir,n,'assembly.json')).created||''}catch{return ''}};
  made.map(n=>[n,when(n)]).sort((a,b)=>a[1].localeCompare(b[1])).forEach(([n],i)=>add(path.join(dir,n),{collection:c.name,version:i+1}));
 }
 for(const n of folders(parent))if(!n.startsWith('.'))add(path.join(parent,n));
 try{for(const f of fs.readdirSync(store))if(/^[a-f0-9]{24}\.json$/.test(f))try{add(read(path.join(store,f)).root)}catch{}}catch{}
 return [...found.values()];
}
// The name a person gives lives beside the edit, so that changing it never asks for a new render.
const cardFile=root=>scoped(root,'edit','card.json');
export function card(root){try{const {name,archived}=read(cardFile(root));return {...(typeof name==='string'&&name?{name}:{}),...(archived===true?{archived}:{})}}catch{return {}}}
function info({id,root,collection,version}){
 const c=card(root),base={id,root,name:c.name||collection||path.basename(root),archived:!!c.archived,...(collection?{collection,version}:{})};
 try{
  const p=open(root),beats=board(p),g=gates(p),image=beats.map(still).find(f=>fs.existsSync(p.f('cache',f)));
  return {...base,name:c.name||collection||p.cfg.name,seconds:sec(outputTimes(beats,p.cfg.fps).frames/p.cfg.fps),shots:beats.length,width:p.cfg.width,height:p.cfg.height,revision:p.edit.revision,
   updated:fs.statSync(p.editPath).mtimeMs,picture:!!image,state:g.final&&fs.existsSync(p.f('exports','final-'+p.edit.render.key+'.mp4'))?'exported':g.final?'approved':g.render?'review':'editing',space:space(p)};
 }catch{return {...base,broken:true,updated:0}}
}
export function projects(parent,store){return roots(parent,store).map(info).sort((a,b)=>b.updated-a.updated)}
export function findProject(parent,id,store){
 check(/^[a-f0-9]{24}$/.test(id),'Projeto inválido.');
 const hit=roots(parent,store).find(x=>x.id===id);check(hit,'Não encontrei o projeto.');return hit;
}
export function picture(root){
 const p=open(root),name=board(p).map(still).find(f=>fs.existsSync(p.f('cache',f)));
 check(name,'Ficheiro indisponível.');return p.f('cache',name);
}
export function rename(root,name){
 check(typeof name==='string'&&name.trim()&&name.trim().length<=90&&!/[\u0000-\u001f]/.test(name),'Escolhe um nome com até 90 caracteres.');
 write(cardFile(root),{...card(root),name:name.trim()});
}
export function archive(root,archived){
 check(typeof archived==='boolean','Pedido inválido.');
 const {archived:_,...rest}=card(root);write(cardFile(root),{...rest,...(archived?{archived}:{})});
}
/** A second project with the same edit. Approvals of the finished video and the exports stay with the first. */
export async function duplicate(root,name,store){
 const p=open(root);check(!inUse(p),'Espera que a tarefa termine.');
 const parent=path.dirname(p.root),inCollection=path.basename(parent)==='versions'&&fs.existsSync(path.join(path.dirname(parent),'lume-inbox.json'));
 let dest;
 if(inCollection)dest=path.join(parent,'v'+randomUUID().replaceAll('-','').slice(0,12));
 else for(let n=2;;n++){dest=p.root+'-'+n;if(!fs.existsSync(dest))break}
 fs.mkdirSync(dest);
 try{
  const copy=(from,to)=>fs.promises.cp(from,to,{recursive:true,preserveTimestamps:true,errorOnExist:true,force:false,mode:fs.constants.COPYFILE_FICLONE});
  for(const part of ['raw','B-roll','references','history'])await copy(p.f(part),path.join(dest,part));
  for(const part of ['edit','cache','exports'])fs.mkdirSync(path.join(dest,part));
  for(const x of fs.readdirSync(p.f('edit'),{withFileTypes:true}))if(x.isFile()&&x.name!=='cuts.json')await copy(p.f('edit',x.name),path.join(dest,'edit',x.name));
  for(const n of fs.readdirSync(p.f('cache')))if(n==='preview.mp4'||/^still-[a-f0-9]{18}\.jpg$/.test(n))await copy(p.f('cache',n),path.join(dest,'cache',n));
  for(const n of ['.gitignore','assembly.json'])if(fs.existsSync(p.f(n)))await copy(p.f(n),path.join(dest,n));
  if(fs.existsSync(path.join(dest,'assembly.json')))write(path.join(dest,'assembly.json'),{...read(path.join(dest,'assembly.json')),id:path.basename(dest),created:new Date().toISOString()});
  const edit=structuredClone(p.edit);delete edit.render;delete edit.approvals.final;
  write(path.join(dest,'edit','cuts.json'),edit);write(path.join(dest,'project.json'),p.cfg);
  const {archived:_,...rest}=card(p.root);write(path.join(dest,'edit','card.json'),rest);rename(dest,name);
  open(dest);
 }catch(err){fs.rmSync(dest,{recursive:true,force:true});throw err}
 remember(dest,store);return dest;
}
/** Sends a folder to the recycle bin of the system. Nothing is removed in any other way. */
export function toBin(folder){
 const [bin,args,extra]=windows?['powershell.exe',['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';Add-Type -AssemblyName Microsoft.VisualBasic;[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($env:LUME_TARGET,'OnlyErrorDialogs','SendToRecycleBin')"],{LUME_TARGET:folder}]:
  process.platform==='darwin'?['osascript',['-e','on run a','-e','tell application "Finder" to delete (POSIX file (item 1 of a) as alias)','-e','end run',folder],{}]:['gio',['trash','--',folder],{}];
 return new Promise((resolve,reject)=>{
  const child=spawn(bin,args,{windowsHide:true,stdio:'ignore',cwd:app,env:{...childEnv(),...extra}});
  const failed=()=>reject(Error('Não consegui enviar o projeto para a reciclagem. Nada foi apagado.'));
  child.on('error',failed);child.on('close',code=>code===0&&!fs.existsSync(folder)?resolve():failed());
 });
}
const own=new Set(['raw','edit','references','B-roll','cache','exports','history','project.json','.gitignore','assembly.json','desktop.ini','Thumbs.db','.DS_Store']);
export async function remove(root,bin=toBin){
 const p=open(root);check(!inUse(p),'Espera que a tarefa termine.');
 const other=fs.readdirSync(p.root).filter(n=>!own.has(n));
 check(!other.length,'Esta pasta tem outros ficheiros ('+other.slice(0,3).join(', ')+'). Tira-os de lá antes de apagar o projeto.');
 await bin(real(p.root));
}
