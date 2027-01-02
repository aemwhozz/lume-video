// The local line between the app and the agent working beside it. Plain files in one folder, no network.
// App to agent: messages the person chose to send. Agent to app: what it is doing now.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {check,read,write} from './core.mjs';
import {scoped} from './privacy.mjs';

const has=(dir,name)=>fs.existsSync(path.join(dir,name));
// People who already have collections in the folder from before the change of name keep it.
export const libraryFolder=dir=>{
 const videos=path.join(os.homedir(),'Videos'),before=path.join(videos,'Lume');
 return path.resolve(dir||(fs.existsSync(before)?before:path.join(videos,'Nooncut')));
};
/** A library, its collections and their versions share one line. A project on its own has its own. */
function place(dir){
 const root=libraryFolder(dir);
 if(has(root,'project.json')){
  const collection=path.resolve(root,'..','..');
  if(path.basename(path.dirname(root))==='versions'&&has(collection,'lume-inbox.json'))return {base:path.dirname(collection),sub:['.lume-live'],collection:path.basename(collection),project:path.basename(root)};
  return {base:root,sub:['cache','live'],project:path.basename(root)};
 }
 if(has(root,'lume-inbox.json'))return {base:path.dirname(root),sub:['.lume-live'],collection:path.basename(root)};
 return {base:root,sub:['.lume-live']};
}
const file=(p,...names)=>scoped(p.base,...p.sub,...names);
export function openLine(dir){
 const p=place(dir);
 check(fs.existsSync(p.base)||!dir,'This folder does not exist.');
 fs.mkdirSync(file(p),{recursive:true});
 return p;
}
const names=p=>{try{return fs.readdirSync(file(p)).filter(n=>/^m\d+-[a-f0-9]{8}\.json$/.test(n)).sort()}catch{return []}};
const fresh=n=>Date.now()-Number(n.slice(1).split('-')[0])<864e5;
const most=200;
/** Queue something the person decided in the app. It waits here until an agent asks for it. Nothing unread is ever dropped to make room. */
export function post(dir,message){
 const p=openLine(dir),waiting=names(p);
 for(const old of waiting)if(!fresh(old))fs.rmSync(file(p,old),{force:true});
 const unread=waiting.filter(fresh);
 // An approval lives in the project, so it is never refused for lack of room here.
 if(unread.length>=most){check(message.kind==='approval','Your agent has '+most+' unread messages. Write “check Nooncut” in the chat before sending more.');return {id:null}}
 // Two messages in the same millisecond still keep their order.
 const last=unread.length?Number(unread.at(-1).slice(1).split('-')[0]):0,id='m'+Math.max(Date.now(),last+1)+'-'+randomUUID().slice(0,8);
 write(file(p,id+'.json'),{...message,...(p.collection?{collection:p.collection}:{}),...(p.project?{project:p.project}:{}),sent:new Date().toISOString()});
 return {id};
}
/** Take the next message once. only narrows it to the collection or project of a scoped session. */
export function take(dir,{only=false}={}){
 const p=place(dir);
 for(const name of names(p)){
  const from=file(p,name),claimed=from+'.taken';
  if(!fresh(name)){fs.rmSync(from,{force:true});continue}
  try{
   if(only){const m=read(from);if(m.collection!==p.collection||p.project&&m.project!==p.project)continue}
   fs.renameSync(from,claimed);
  }catch{continue}
  try{return read(claimed)}finally{fs.rmSync(claimed,{force:true})}
 }
 return null;
}
/** Block until the person sends something. The app shows the agent as connected meanwhile. */
export async function listenForApp(dir,{timeout=3600,only=false}={}){
 check(Number.isFinite(timeout)&&timeout>=0&&timeout<=86400,'Use a timeout between 0 and 86400 seconds.');
 const p=openLine(dir),beat=file(p,'listening.json'),end=Date.now()+timeout*1000;
 let last=0;
 try{
  for(;;){
   const message=take(dir,{only});
   if(message)return message;
   if(Date.now()>=end)return {kind:'nothing',waited:timeout,next:'Nothing was sent from the app. Ask again later.'};
   if(Date.now()-last>2000){write(beat,{pid:process.pid});last=Date.now()}
   await new Promise(r=>setTimeout(r,Math.min(400,Math.max(1,end-Date.now()))));
  }
 }finally{try{if(read(beat).pid===process.pid)fs.rmSync(beat,{force:true})}catch{}}
}
const alive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}};
/** Say what is happening. Silent when no app is open on this folder. */
export function activity(dir,value){
 try{const p=place(dir);if(fs.existsSync(file(p)))write(file(p,'activity.json'),{...value,at:Date.now(),...(p.project?{project:p.project}:{})})}catch{}
}
export function say(dir,text){
 check(typeof text==='string'&&text.trim()&&text.length<=200,'Write up to 200 characters.');
 const p=openLine(dir);
 activity(dir,{text:text.trim()});
 return {shown:true,folder:p.base};
}
export function lineState(dir){
 const p=place(dir);
 let listening=false,now=null;
 try{const f=file(p,'listening.json');listening=Date.now()-fs.statSync(f).mtimeMs<8000&&alive(read(f).pid)}catch{}
 try{
  const a=read(file(p,'activity.json')),age=Date.now()-a.at;
  if(a.state==='working'?alive(a.pid):age<(a.text?6e5:12000))now={...(a.text?{text:a.text}:{}),...(a.cmd?{cmd:a.cmd}:{}),...(a.state?{state:a.state}:{}),at:a.at};
 }catch{}
 return {listening,pending:names(p).filter(fresh).length,activity:now};
}
