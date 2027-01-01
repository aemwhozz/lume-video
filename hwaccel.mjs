import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {childEnv} from './privacy.mjs';

export const VALID_CODECS=['h264','hevc','av1'];
const VALID_ENCODERS=new Set([
 'h264_nvenc','h264_amf','h264_mf','h264_videotoolbox','h264_vaapi','h264_qsv','libx264',
 'hevc_nvenc','hevc_amf','hevc_mf','hevc_videotoolbox','hevc_vaapi','hevc_qsv','libx265',
 'av1_nvenc','av1_amf','av1_mf','av1_vaapi','av1_qsv','libaom-av1'
]);
const memoryCache=new Map();

export function candidatesForPlatform(codec='h264',platform=process.platform){
 if(codec==='hevc'){
  if(platform==='darwin')return ['hevc_videotoolbox'];
  if(platform==='win32')return ['hevc_nvenc','hevc_amf','hevc_mf'];
  return ['hevc_nvenc','hevc_vaapi','hevc_qsv'];
 }
 if(codec==='av1'){
  if(platform==='darwin')return [];
  if(platform==='win32')return ['av1_nvenc','av1_amf','av1_mf'];
  return ['av1_nvenc','av1_vaapi','av1_qsv'];
 }
 if(platform==='darwin')return ['h264_videotoolbox'];
 if(platform==='win32')return ['h264_nvenc','h264_amf','h264_mf'];
 return ['h264_nvenc','h264_vaapi','h264_qsv'];
}

function softwareFallback(codec='h264'){
 if(codec==='hevc')return 'libx265';
 if(codec==='av1')return 'libaom-av1';
 return 'libx264';
}

export function videoCodecArgs(profile='review',{encoder='libx264',threads,fps=30}={}){
 const t=String(threads||Math.max(2,Math.min(os.cpus().length||4,8)));
 const isHevc=encoder.startsWith('hevc_')||encoder==='libx265';
 const tag=isHevc?['-tag:v','hvc1']:[];
 if(encoder==='h264_nvenc'||encoder==='hevc_nvenc'||encoder==='av1_nvenc'){
  const cq=profile==='rough'||profile==='preview'?'23':profile==='segment'?'16':'18';
  const preset=profile==='rough'||profile==='preview'?'p1':'p4';
  return ['-c:v',encoder,'-preset',preset,'-rc','vbr','-cq',cq,'-bf','0',...tag];
 }
 if(encoder==='h264_amf'||encoder==='hevc_amf'||encoder==='av1_amf'){
  const qp=profile==='rough'||profile==='preview'?'23':profile==='segment'?'16':'18';
  const quality=profile==='rough'||profile==='preview'?'speed':'balanced';
  return ['-c:v',encoder,'-quality',quality,'-rc','cqp','-qp_i',qp,'-qp_p',qp,'-bf','0',...tag];
 }
 if(encoder==='h264_mf'||encoder==='hevc_mf'||encoder==='av1_mf'){
  // Media Foundation at a fixed bitrate breaks fast motion into blocks. It is kept for drafts;
  // x264 veryfast takes about as long, looks better and writes a smaller file.
  const draft=profile==='rough'||profile==='preview';
  if(!draft&&encoder==='h264_mf')return videoCodecArgs('segment',{encoder:'libx264',threads,fps});
  const bitrate=draft?'6000k':profile==='segment'?'28000k':'20000k';
  const extra=profile==='preview'?['-g',String(fps)]:[];
  return ['-c:v',encoder,'-rate_control','cbr','-b:v',bitrate,'-bf','0',...extra,...tag];
 }
 if(encoder==='h264_videotoolbox'||encoder==='hevc_videotoolbox'){
  const q=profile==='rough'||profile==='preview'?'55':profile==='segment'?'80':'72';
  return ['-c:v',encoder,'-q:v',q,'-bf','0',...tag];
 }
 if(encoder==='h264_qsv'||encoder==='hevc_qsv'||encoder==='av1_qsv'){
  const q=profile==='rough'||profile==='preview'?'24':profile==='segment'?'17':'20';
  return ['-c:v',encoder,'-global_quality',q,'-bf','0',...tag];
 }
 if(encoder==='h264_vaapi'||encoder==='hevc_vaapi'||encoder==='av1_vaapi'){
  const qp=profile==='rough'||profile==='preview'?'24':profile==='segment'?'17':'20';
  return ['-c:v',encoder,'-qp',qp,'-bf','0',...tag];
 }
 if(encoder==='libx265'){
  const crf=profile==='rough'||profile==='preview'?'24':profile==='segment'?'18':'20';
  const preset=profile==='rough'||profile==='preview'?'ultrafast':'fast';
  return ['-c:v','libx265','-threads',t,'-preset',preset,'-crf',crf,'-x265-params','bframes=0:log-level=error',...tag];
 }
 if(encoder==='libaom-av1'){
  const crf=profile==='rough'||profile==='preview'?'34':profile==='segment'?'24':'28';
  const cpuUsed=profile==='rough'||profile==='preview'?'8':'6';
  return ['-c:v','libaom-av1','-threads',t,'-cpu-used',cpuUsed,'-crf',crf,'-b:v','0'];
 }
 if(profile==='preview')return ['-c:v','libx264','-threads',t,'-preset','ultrafast','-g',String(fps),'-crf','22','-pix_fmt','yuv420p'];
 if(profile==='rough')return ['-c:v','libx264','-threads',t,'-preset','ultrafast','-crf','21','-bf','0'];
 if(profile==='segment')return ['-c:v','libx264','-threads',t,'-preset','veryfast','-crf','15','-bf','0'];
 if(profile==='clip')return ['-c:v','libx264','-threads',t,'-preset','fast','-crf','16'];
 return ['-c:v','libx264','-threads',t,'-preset','fast','-crf','16','-bf','0'];
}

export function encoderInputArgs(encoder){
 if(encoder?.endsWith('_vaapi')){
  const dev=process.env.LUME_VAAPI_DEVICE||'/dev/dri/renderD128';
  return ['-vaapi_device',dev];
 }
 return [];
}

export function encoderVideoFilter(encoder){
 if(encoder?.endsWith('_vaapi'))return ',format=nv12,hwupload';
 return '';
}

function smokeTest(ffBin,probeBin,encoder){
 if(encoder.endsWith('_vaapi')){
  const dev=process.env.LUME_VAAPI_DEVICE||'/dev/dri/renderD128';
  if(!fs.existsSync(dev))return false;
 }
 const tmp=path.join(os.tmpdir(),'lume-hwprobe-'+randomUUID()+'.mp4');
 try{
  const env=childEnv();
  const codec=videoCodecArgs('rough',{encoder});
  const hwIn=encoderInputArgs(encoder);
  const vf=encoder.endsWith('_vaapi')?['-vf','format=nv12,hwupload']:['-pix_fmt','yuv420p'];
  const enc=spawnSync(ffBin,['-nostdin','-hide_banner','-loglevel','error','-y',...hwIn,'-f','lavfi','-i','testsrc2=s=320x180:d=0.2:r=30','-frames:v','6',...vf,...codec,'-an',tmp],{env,windowsHide:true,timeout:8000});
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

export function detectEncoder(ffBin,probeBin,cacheDir,codec='h264'){
 const family=VALID_CODECS.includes(codec)?codec:'h264';
 const override=process.env.LUME_ENCODER?.trim();
 if(override&&VALID_ENCODERS.has(override))return {encoder:override,source:'env',codec:family};
 const cacheKey=String(ffBin)+'|'+String(cacheDir||'')+'|'+family;
 if(memoryCache.has(cacheKey))return memoryCache.get(cacheKey);
 const cacheFile=cacheDir?path.join(cacheDir,'hwaccel.json'):null;
 const ffStat=fs.existsSync(ffBin)?fs.statSync(ffBin):null;
 const sig=ffStat?`${ffBin}:${ffStat.size}:${Math.round(ffStat.mtimeMs)}`:ffBin;
 let saved={};
 if(cacheFile&&fs.existsSync(cacheFile)){
  try{
   saved=JSON.parse(fs.readFileSync(cacheFile,'utf8'));
   if(saved.sig===sig){
    const hitEnc=saved.encoders?.[family]||(family==='h264'?saved.encoder:null);
    if(hitEnc&&VALID_ENCODERS.has(hitEnc)){
     const hit={encoder:hitEnc,source:'cache',codec:family};
     memoryCache.set(cacheKey,hit);
     return hit;
    }
   }
  }catch{saved={}}
 }
 let chosen=softwareFallback(family);
 const env=childEnv();
 const listRes=spawnSync(ffBin,['-hide_banner','-encoders'],{env,windowsHide:true,encoding:'utf8',timeout:5000});
 const available=String(listRes.stdout||'');
 for(const enc of candidatesForPlatform(family)){
  if(!available.includes(enc))continue;
  if(smokeTest(ffBin,probeBin,enc)){chosen=enc;break}
 }
 if(cacheFile){
  try{
   fs.mkdirSync(path.dirname(cacheFile),{recursive:true});
   const encoders=saved.sig===sig&&saved.encoders?{...saved.encoders}:{...(saved.sig===sig&&saved.encoder?{h264:saved.encoder}:{})};
   encoders[family]=chosen;
   fs.writeFileSync(cacheFile,JSON.stringify({sig,encoder:encoders.h264||chosen,encoders,probedAt:new Date().toISOString()},null,2)+'\n',{mode:0o600});
  }catch{}
 }
 const res={encoder:chosen,source:'probe',codec:family};
 memoryCache.set(cacheKey,res);
 return res;
}
