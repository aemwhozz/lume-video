// Keeps a project small. Everything here can be made again from raw/, B-roll/, references/ and edit/.
// Originals, exports, history and the edit itself are never touched.
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {board,read,still,write,check} from './core.mjs';

const day=864e5,alive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}};
const list=dir=>{try{return fs.readdirSync(dir,{withFileTypes:true})}catch{return []}};
/** Bytes under a file or folder. Links count as nothing and are not followed. */
export function bytes(target){
 try{
  const info=fs.lstatSync(target);
  if(info.isSymbolicLink())return 0;
  return info.isDirectory()?list(target).reduce((n,x)=>n+bytes(path.join(target,x.name)),0):info.size;
 }catch{return 0}
}
const marker=/^busy-[a-f0-9-]{36}\.json$/;
/** Says that this process is using the cache. Call the answer when it is done. */
export function working(p){
 const file=p.f('cache','busy-'+randomUUID()+'.json');write(file,{pid:process.pid});
 return ()=>fs.rmSync(file,{force:true});
}
export function inUse(p){
 for(const {name} of list(p.f('cache')))if(marker.test(name)){
  const file=p.f('cache',name);
  try{if(alive(read(file).pid))return true}catch{continue}
  fs.rmSync(file,{force:true});
 }
 return false;
}
const review=/^(review-[a-f0-9]{16})\.(mp4|mov|srt|qa\.json)$/,variant=/^variant-[a-f0-9]{16}\.(mp4|srt|qa\.json)$/;
// Steps between the shots and the finished file. A render always writes its own again.
const steps=/^(tr-video-|tr-audio-|mt-video-|mt-audio-|mt-base-|mix-|audio-)[a-f0-9]{16}\.(mp4|mov|wav)$|^[a-f0-9]{16}-(vlist|image\.mp4|image\.mov|sound\.wav)\.txt$|^(review|rough|variant)(-[a-f0-9]{16})?\.partial\.(mp4|mov)$/;
const sheets=/^(sounds|inspect|asset|social)-[a-f0-9]{20}\.jpg(\.json)?$/;
const leftovers=/^(init|reframe|preview)-[a-f0-9-]{8,36}\.(pcm|json|mp4)$/;
/** What can go. The prepared shots of the current film and the previous one stay, because they make the next export quick. */
function spare(p,all){
 const cache=p.f('cache'),entries=list(cache),now=Date.now(),out=[];
 const age=name=>{try{return now-fs.lstatSync(path.join(cache,name)).mtimeMs}catch{return 0}};
 const older=new Map();
 for(const {name} of entries){const m=review.exec(name);if(m)older.set(m[1],Math.min(older.get(m[1])??Infinity,age(name)))}
 const previous=all?undefined:[...older].sort((a,b)=>a[1]-b[1])[0];
 const proofs=[...list(p.f('exports')).filter(x=>/^(review-[a-f0-9]{16}|rough)\.qa\.json$/.test(x.name)).map(x=>p.f('exports',x.name))];
 if(previous)proofs.push(path.join(cache,previous[0]+'.qa.json'));
 if(!all)for(const {name} of entries)if(variant.test(name)&&name.endsWith('.qa.json')&&age(name)<=(previous?.[1]??Infinity))proofs.push(path.join(cache,name));
 const shots=new Set(proofs.flatMap(f=>{try{return read(f).joins.map(j=>j.key)}catch{return []}}));
 const stills=new Set(board(p).map(still)),kept=new Set(proofs.map(f=>path.basename(f)));
 for(const x of entries){
  const n=x.name,m=review.exec(n);
  const go=x.isDirectory()?/^[a-f0-9]{24}$/.test(n)&&!shots.has(n):!x.isFile()?false:
   m?m[1]!==previous?.[0]:variant.test(n)?!kept.has(n):steps.test(n)?true:
   sheets.test(n)?all||age(n)>7*day:/^still-[a-f0-9]{18}\.jpg$/.test(n)?!stills.has(n)&&(all||age(n)>7*day):
   leftovers.test(n)&&age(n)>day;
  if(go)out.push(n);
 }
 return out;
}
/** Frees space in the cache. `all` also lets go of the copy of the previous export. */
export function tidy(p,{all=false,dryRun=false}={}){
 if(inUse(p))return {freed:0,removed:0,busy:true};
 let freed=0,removed=0;
 for(const name of spare(p,all)){
  const target=p.f('cache',name),size=bytes(target);
  if(!dryRun){
   if(inUse(p))return {freed,removed,busy:true};
   // A file another program holds open stays for the next time.
   try{fs.rmSync(target,{recursive:true,force:true})}catch{continue}
  }
  freed+=size;removed++;
 }
 return {freed,removed,...(dryRun?{dryRun:true}:{})};
}
/** Where the space of a project goes. */
export function space(p){
 const parts=Object.fromEntries(['raw','B-roll','references','exports','cache','history','edit'].map(k=>[k,bytes(p.f(k))]));
 return {total:Object.values(parts).reduce((a,b)=>a+b,0),parts,spare:tidy(p,{all:true,dryRun:true}).freed};
}
export function clean(p,{dryRun=false}={}){
 const result=tidy(p,{all:true,dryRun});
 check(!result.busy,'Nooncut is working on this project. Try again when it finishes.');
 return {...result,space:space(p)};
}
