import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {home,app,read,check,digest,py,rt,write} from './core.mjs';

const repo='aemwhozz/lume-video';
export function newer(a,b){
 for(const version of [a,b])check(/^\d+\.\d+\.\d+$/.test(version),'Versão inesperada.');
 const local=b.split('.').map(Number),remote=a.split('.').map(Number);
 for(let i=0;i<3;i++)if(remote[i]!==local[i])return remote[i]>local[i];
 return false;
}
async function request(url){
 const r=await fetch(url,{headers:{'User-Agent':'Lume-Video-Updater'},signal:AbortSignal.timeout(25000)});
 check(r.ok,'GitHub devolveu '+r.status+'. Tenta de novo mais tarde.');
 return r;
}
export async function updateRelease(apply=false){
 const latest=await (await request('https://api.github.com/repos/'+repo+'/releases/latest')).json();
 const current=read(path.join(app,'release.json')).version;
 const version=latest.tag_name?.replace(/^v/,'');
 const status={current,latest:version,available:newer(version,current),url:'https://github.com/'+repo+'/releases/tag/v'+version};
 if(!apply||!status.available)return status;
 const zip=latest.assets.find(a=>a.name==='lume-video.zip');
 check(zip&&zip.size<25000000&&/^sha256:[a-f0-9]{64}$/.test(zip.digest),'Pacote sem resumo SHA-256 do GitHub.');
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'lume-update-'));
 try{
  const archive=path.join(folder,'release.zip');
  const bytes=await (await request('https://github.com/'+repo+'/releases/download/v'+version+'/lume-video.zip')).arrayBuffer();
  fs.writeFileSync(archive,Buffer.from(bytes),{flag:'wx'});
  check(bytes.byteLength===zip.size&&'sha256:'+digest(archive)===zip.digest,'Falhou a verificação do pacote.');
  const result=spawnSync(py,['-m','zipfile','-e',archive,folder],{windowsHide:true});
  check(result.status===0,'Falha ao extrair a atualização.');
  const dir=path.join(folder,'lume-video','scripts','engine');
  check(read(path.join(dir,'release.json')).version===version,'Versão do pacote diferente da anunciada.');
  const env={...process.env};delete env.LUME_RUNTIME;
  const install=spawnSync(process.execPath,[path.join(dir,'install.mjs'),'--update',...(fs.existsSync(path.join(rt,'turbo/model.bin'))?[]:['--lite'])],{env,stdio:'inherit',windowsHide:true});
  check(install.status===0,'Atualização incompleta. Volta a executar o instalador.');
  return {...status,updated:version};
 }finally{fs.rmSync(folder,{recursive:true,force:true})}
}
export async function notice(){
 if(process.env.LUME_NO_UPDATE_CHECK==='1')return;
 try{
  const stamp=path.join(home,'update-check.json');
  if(fs.existsSync(stamp)&&Date.now()-fs.statSync(stamp).mtimeMs<86400000)return;
  const result=await updateRelease();
  write(stamp,result);
  if(result.available)console.error('Lume '+result.latest+' disponível. Executa lume update para atualizar a skill e a CLI.');
 }catch{/* Offline editing remains available. */}
}
