import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {childEnv} from './privacy.mjs';

const VALID_ENCODERS=new Set(['h264_nvenc','h264_amf','h264_mf','h264_videotoolbox','libx264']);
const memoryCache=new Map();

function candidatesForPlatform(){
 if(process.platform==='darwin')return ['h264_videotoolbox'];
 if(process.platform==='win32')return ['h264_nvenc','h264_amf','h264_mf'];
 return ['h264_nvenc'];
}

export function videoCodecArgs(profile='review',{encoder='libx264',threads,fps=30}={}){
 const t=String(threads||Math.max(2,Math.min(os.cpus().length||4,8)));
 if(encoder==='h264_nvenc'){
  const cq=profile==='rough'||profile==='preview'?'23':profile==='segment'?'16':'18';
  const preset=profile==='rough'||profile==='preview'?'p1':'p4';
  return ['-c:v','h264_nvenc','-preset',preset,'-rc','vbr','-cq',cq,'-bf','0'];
 }
 if(encoder==='h264_amf'){
  const qp=profile==='rough'||profile==='preview'?'23':profile==='segment'?'16':'18';
  const quality=profile==='rough'||profile==='preview'?'speed':'balanced';
  return ['-c:v','h264_amf','-quality',quality,'-rc','cqp','-qp_i',qp,'-qp_p',qp,'-bf','0'];
 }
 if(encoder==='h264_mf'){
  const bitrate=profile==='rough'||profile==='preview'?'6000k':profile==='segment'?'18000k':'12000k';
  const extra=profile==='preview'?['-g',String(fps)]:[];
  return ['-c:v','h264_mf','-rate_control','cbr','-b:v',bitrate,'-bf','0',...extra];
 }
 if(encoder==='h264_videotoolbox'){
  const q=profile==='rough'||profile==='preview'?'55':profile==='segment'?'80':'72';
  return ['-c:v','h264_videotoolbox','-q:v',q,'-bf','0'];
 }
 if(profile==='preview')return ['-c:v','libx264','-threads',t,'-preset','ultrafast','-g',String(fps),'-crf','22','-pix_fmt','yuv420p'];
 if(profile==='rough')return ['-c:v','libx264','-threads',t,'-preset','ultrafast','-crf','21','-bf','0'];
 if(profile==='segment')return ['-c:v','libx264','-threads',t,'-preset','veryfast','-crf','15','-bf','0'];
 if(profile==='clip')return ['-c:v','libx264','-threads',t,'-preset','fast','-crf','16'];
 return ['-c:v','libx264','-threads',t,'-preset','fast','-crf','16','-bf','0'];
}

function smokeTest(ffBin,probeBin,encoder){
 const tmp=path.join(os.tmpdir(),'lume-hwprobe-'+randomUUID()+'.mp4');
 try{
  const env=childEnv();
  const codec=videoCodecArgs('rough',{encoder});
  const enc=spawnSync(ffBin,['-nostdin','-hide_banner','-loglevel','error','-y','-f','lavfi','-i','testsrc2=s=320x180:d=0.2:r=30','-frames:v','6','-pix_fmt','yuv420p',...codec,'-an',tmp],{env,windowsHide:true,timeout:8000});
  if(enc.error||enc.status!==0||!fs.existsSync(tmp))return false;
  const info=spawnSync(probeBin,['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','json',tmp],{env,windowsHide:true,encoding:'utf8',timeout:5000});
  if(info.error||info.status!==0)return false;
  const parsed=JSON.parse(info.stdout||'{}');
  return Number(parsed.streams?.[0]?.nb_frames)===6;
 }catch{
  return false;
 }finally{
  if(fs.existsSync(tmp))try{fs.unlinkSync(tmp)}catch{}
 }
}

export function detectEncoder(ffBin,probeBin,cacheDir){
 const override=process.env.LUME_ENCODER?.trim();
 if(override&&VALID_ENCODERS.has(override))return {encoder:override,source:'env'};
 const cacheKey=String(ffBin)+'|'+String(cacheDir||'');
 if(memoryCache.has(cacheKey))return memoryCache.get(cacheKey);
 const cacheFile=cacheDir?path.join(cacheDir,'hwaccel.json'):null;
 const ffStat=fs.existsSync(ffBin)?fs.statSync(ffBin):null;
 const sig=ffStat?`${ffBin}:${ffStat.size}:${Math.round(ffStat.mtimeMs)}`:ffBin;
 if(cacheFile&&fs.existsSync(cacheFile)){
  try{
   const saved=JSON.parse(fs.readFileSync(cacheFile,'utf8'));
   if(saved.sig===sig&&VALID_ENCODERS.has(saved.encoder)){
    const hit={encoder:saved.encoder,source:'cache'};
    memoryCache.set(cacheKey,hit);
    return hit;
   }
  }catch{}
 }
 let chosen='libx264';
 const env=childEnv();
 const listRes=spawnSync(ffBin,['-hide_banner','-encoders'],{env,windowsHide:true,encoding:'utf8',timeout:5000});
 const available=String(listRes.stdout||'');
 for(const enc of candidatesForPlatform()){
  if(!available.includes(enc))continue;
  if(smokeTest(ffBin,probeBin,enc)){chosen=enc;break}
 }
 if(cacheFile){
  try{
   fs.mkdirSync(path.dirname(cacheFile),{recursive:true});
   fs.writeFileSync(cacheFile,JSON.stringify({sig,encoder:chosen,probedAt:new Date().toISOString()},null,2)+'\n',{mode:0o600});
  }catch{}
 }
 const res={encoder:chosen,source:'probe'};
 memoryCache.set(cacheKey,res);
 return res;
}
