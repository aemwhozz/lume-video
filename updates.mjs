import {childEnv} from './privacy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {home,app,read,check,digest,py,rt,write} from './core.mjs';

// The repository still has the old address. Both are asked, so an update works before and after it changes.
const repos=['aemwhozz/nooncut','aemwhozz/lume-video'],packages=['nooncut','lume-video'];
export function newer(a,b){
 for(const version of [a,b])check(/^\d+\.\d+\.\d+$/.test(version),'Unexpected version format.');
 const local=b.split('.').map(Number),remote=a.split('.').map(Number);
 for(let i=0;i<3;i++)if(remote[i]!==local[i])return remote[i]>local[i];
 return false;
}
async function request(url,limit,missing=false){
 const r=await fetch(url,{headers:{'User-Agent':'Nooncut-Updater'},redirect:'manual',signal:AbortSignal.timeout(30000)});
 if([301,302,303,307,308].includes(r.status)&&new URL(url).hostname==='github.com'){
  await r.body?.cancel();
  const next=new URL(r.headers.get('location')||'',url);
  check(next.origin==='https://release-assets.githubusercontent.com'&&!next.username&&!next.password,'Unverified update redirect destination.');
  return request(next,limit);
 }
 if(missing&&[301,404].includes(r.status)){await r.body?.cancel();return null}
 check(r.ok&&r.body,'GitHub returned HTTP '+r.status+'. Try again later.');
 const chunks=[];let received=0;
 for await(const chunk of r.body){
  received+=chunk.length;check(received<=limit,'Download exceeds expected size limit.');chunks.push(chunk);
 }
 return Buffer.concat(chunks,received);
}
export async function updateRelease(apply=false){
 let found,repo;
 for(repo of repos)if(found=await request('https://api.github.com/repos/'+repo+'/releases/latest',2*1024*1024,repo!==repos.at(-1)))break;
 const latest=JSON.parse(found);
 const current=read(path.join(app,'release.json')).version;
 const version=latest.tag_name?.replace(/^v/,'');
 const status={current,latest:version,available:newer(version,current),url:'https://github.com/'+repo+'/releases/tag/v'+version};
 if(!apply||!status.available)return status;
 const name=packages.find(n=>latest.assets.some(a=>a.name===n+'.zip')),zip=latest.assets.find(a=>a.name===name+'.zip');
 check(zip&&Number.isSafeInteger(zip.size)&&zip.size>0&&zip.size<25000000&&/^sha256:[a-f0-9]{64}$/.test(zip.digest),'Release package is missing a GitHub SHA-256 digest.');
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-update-'));
 try{
  const archive=path.join(folder,'release.zip');
  const bytes=await request('https://github.com/'+repo+'/releases/download/v'+version+'/'+name+'.zip',zip.size);
  fs.writeFileSync(archive,bytes,{flag:'wx',mode:0o600});
  check(bytes.byteLength===zip.size&&'sha256:'+digest(archive)===zip.digest,'Release package integrity verification failed.');
  const stage=path.join(folder,'stage');
  const result=spawnSync(py,['-I',path.join(app,'unpack_update.py'),archive,stage],{windowsHide:true,env:childEnv()});
  check(result.status===0,'Failed to extract update archive.');
  const dir=path.join(stage,name,'scripts','engine');
  check(read(path.join(dir,'release.json')).version===version,'Archive version does not match release tag.');
  const env=childEnv();
  const install=spawnSync(process.execPath,[path.join(dir,'install.mjs'),'--update',...(fs.existsSync(path.join(rt,'turbo/model.bin'))?[]:['--lite'])],{env,stdio:'inherit',windowsHide:true});
  check(install.status===0,'Update did not complete. Re-run the installer.');
  return {...status,updated:version};
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
/** A daily look at the public release page. A copy of the source asks nothing, and LUME_NO_UPDATE_CHECK=1 always wins. */
export function checksUpdates(env=process.env,source=fs.existsSync(path.join(app,'.git'))){
 if(env.LUME_NO_UPDATE_CHECK==='1'||env.LUME_UPDATE_CHECK==='0')return false;
 return env.LUME_UPDATE_CHECK==='1'||!source;
}
const stamp=path.join(home,'update-check.json');
/** What the last check found, or null when this version is the newest one. Never asks the network. */
export function news(){
 if(!checksUpdates())return null;
 try{
  const {latest}=read(stamp),current=read(path.join(app,'release.json')).version;
  return newer(latest,current)?{current,latest,url:'https://github.com/'+repos[0]+'/releases/tag/v'+latest,command:'nooncut update'}:null;
 }catch{return null}
}
let asking;
export async function notice(){
 if(!checksUpdates())return null;
 const fresh=fs.existsSync(stamp)&&Date.now()-fs.statSync(stamp).mtimeMs<86400000;
 // Offline editing remains available: a failed check says nothing and is tried again the next time.
 if(!fresh)await (asking??=updateRelease().then(r=>write(stamp,{latest:r.latest})).catch(()=>{}).finally(()=>{asking=undefined}));
 return news();
}
export const newsLine=n=>'Nooncut '+n.latest+' is available (installed: '+n.current+'). Run "'+n.command+'" to update. What changed: '+n.url;
