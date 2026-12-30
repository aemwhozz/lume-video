import {childEnv,scoped} from './privacy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ff,app,check,video,input,media,sec,nameOK,samePath,fastDigest} from './core.mjs';

export const RNNOISE_SHA256='70bb6685eb0c2a1d18e2918dca3fbfbd39317010b1802eb1b6ea73a92f3fdec0';
export const hdrTonemapFilter='zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';

function escapeLutPath(filePath){
 return path.resolve(filePath)
  .replaceAll('\\','/')
  .replaceAll(':','\\:')
  .replaceAll("'","'\\\\\\''");
}

export function lutFilter(lutName,root){
 if(!lutName)return '';
 check(typeof lutName==='string'&&nameOK(lutName)&&/\.cube$/i.test(lutName),'Invalid 3D LUT file (expected .cube in references/).');
 check(root,'Project root is required to resolve 3D LUT.');
 const file=scoped(root,'references',lutName);
 check(fs.existsSync(file),'3D LUT file not found in references/: '+lutName);
 check(samePath(fs.realpathSync(file),path.join(fs.realpathSync(root),'references',lutName)),'External LUT symlink rejected.');
 return `lut3d=file='${escapeLutPath(file)}'`;
}

export function atempoChain(speed=1){
 if(!Number.isFinite(speed)||speed===1)return '';
 check(speed>=0.25&&speed<=4,'speed must be between 0.25 and 4.');
 const stages=[];
 let rem=speed;
 while(rem>2.0001){stages.push('atempo=2');rem/=2}
 while(rem<0.4999){stages.push('atempo=0.5');rem*=2}
 stages.push('atempo='+Number(rem.toFixed(6)));
 return stages.join(',');
}

export const grades={
 original:'',
 natural:'eq=contrast=1.025:saturation=1.025',
 soft:'eq=contrast=0.96:gamma=1.035:saturation=0.92',
 warm:'colorbalance=rm=0.04:bm=-0.035:pl=1',
 cool:'colorbalance=rm=-0.03:bm=0.04:pl=1',
 silver:'hue=s=0,eq=contrast=1.065'
};
export const voices={
 original:'',
 clean:'highpass=f=72,afftdn=nr=5:nf=-48:tn=1',
 dialogue:'highpass=f=75,equalizer=f=260:t=q:w=1.2:g=-1.6,acompressor=threshold=0.125:ratio=2.3:attack=18:release=170:makeup=1.35',
 speech:'highpass=f=78,afftdn=nr=6:nf=-46:tn=1,acompressor=threshold=0.112:ratio=2.5:attack=15:release=170:makeup=1.4',
 neural:'__RNNOISE__'
};

export function voiceFilter(name='original'){
 check(Object.hasOwn(voices,name),'Invalid voice profile.');
 if(name!=='neural')return voices[name];
 const modelPath=path.join(app,'models','rnnoise-sh.rnnn');
 if(fs.existsSync(modelPath)){
  check(fastDigest(modelPath)===RNNOISE_SHA256,'RNNoise model SHA-256 mismatch.');
  return `highpass=f=75,arnndn=m='${escapeLutPath(modelPath)}',acompressor=threshold=0.12:ratio=2.2:attack=16:release=160:makeup=1.3`;
 }
 // Graceful spectral fallback only when the optional .rnnn model file is absent.
 return 'highpass=f=78,afftdn=nr=10:nf=-44:tn=1,acompressor=threshold=0.115:ratio=2.4:attack=15:release=165:makeup=1.35';
}
export const numeric={brightness:[-.20,.20],contrast:[.65,1.4],saturation:[0,1.7],gamma:[.70,1.4],sharpen:[0,1],gainDb:[-30,12]};
export function bounded(key,n){
 const [min,max]=numeric[key];
 check(Number.isFinite(n)&&n>=min&&n<=max,key+' must be between '+min+' and '+max+'.');
}
export function validMix(m){
 if(m===undefined||m===null)return;
 check(typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).every(k=>['voice','lufs'].includes(k)),'Invalid audio mix object.');
 check(!Object.hasOwn(m,'voice')||Object.hasOwn(voices,m.voice),'Invalid voice profile.');
 check(m.lufs==null||Number.isFinite(m.lufs)&&m.lufs>=-24&&m.lufs<=-12,'LUFS must be between -24 and -12, or null.');
}
export function gradeFilter(b,root=null){
 const filters=[];
 if(b.grade){
  check(Object.hasOwn(grades,b.grade),'Invalid color grade.');
  if(grades[b.grade])filters.push(grades[b.grade]);
 }
 const params=[];
 for(const k of ['brightness','contrast','saturation','gamma']){
  if(b[k]!==undefined){bounded(k,b[k]);params.push(k+'='+b[k])}
 }
 if(params.length)filters.push('eq='+params.join(':'));
 if(b.sharpen){bounded('sharpen',b.sharpen);filters.push('unsharp=5:5:'+b.sharpen+':3:3:0')}
 if(b.lut)filters.push(lutFilter(b.lut,root));
 return filters.length?','+filters.join(','):'';
}
export const isHDR=v=>['smpte2084','arib-std-b67'].includes(v?.color_transfer);
export function report(args){
 const r=spawnSync(ff,['-hide_banner','-nostdin','-nostats','-loglevel','info',...args.map(String),'-f','null','-'],{env:childEnv(),windowsHide:true,encoding:'utf8',maxBuffer:32*1024*1024});
 if(r.error)throw r.error;
 check(r.status===0,'Incomplete FFmpeg analysis. '+r.stderr.slice(-540));
 return r.stderr;
}
export function meter(file,target=-16){
 const base='loudnorm=I='+target+':TP=-1.5:LRA=11';
 const result=report([...input(file),'-map','0:a:0','-af',base+':print_format=json']);
 const raw=result.match(/\{\s*"input_i"[^}]+\}/)?.[0];
 check(raw,'Could not measure audio loudness.');
 const x=JSON.parse(raw);
 const n=k=>Number.isFinite(+x[k])?+x[k]:null;
 return {lufs:n('input_i'),truePeakDb:n('input_tp'),rangeLU:n('input_lra'),threshold:n('input_thresh'),offset:n('target_offset')};
}
// Apply the voice chain continuously across joins, then analyse the whole
// mix before setting delivery gain. Never normalise individual sentences.
export function mixdown(p,join,key,total,fps){
 const mix=p.edit.mix||{};validMix(mix);
 const profile=voiceFilter(mix.voice||'original');
 if(!profile&&mix.lufs==null)return null;
 const samples=total*48000/fps;
 const fix='aresample=48000,apad=whole_len='+samples+',atrim=end_sample='+samples+',asetpts=PTS-STARTPTS';
 const args=join.slice(),graph=args.indexOf('-filter_complex');
 const pre=profile?profile+','+fix:fix;
 if(graph>=0)args[graph+1]=args[graph+1].replace('[1:a]asplit',()=>'[1:a]'+pre+',asplit');
 else args.push('-af',pre);
 const premix=p.f('cache','mix-'+key+'.wav');
 video([...args,'-vn','-ar',48000,'-ac',2,'-c:a','pcm_f32le',premix]);
 let filter='alimiter=limit=0.84:level=0:latency=1';
 const before=meter(premix,mix.lufs??-16);
 if(mix.lufs!=null){
  check(Object.values(before).every(Number.isFinite),'Audio track is too short or silent to normalize. Disable lufs.');
  filter='loudnorm=I='+mix.lufs+':TP=-1.5:LRA=11:measured_I='+before.lufs+':measured_TP='+before.truePeakDb+':measured_LRA='+before.rangeLU+':measured_thresh='+before.threshold+':offset='+before.offset+':linear=true';
 }
 const file=p.f('cache','audio-'+key+'.wav');
 video([...input(premix),'-af',filter+','+fix,'-c:a','pcm_s24le','-ar',48000,'-ac',2,file]);
 check(+media(file).streams[0].duration_ts===samples,'Audio mix lost sync.');
 const first=join.indexOf('-i');
 join.splice(first+2,join.length,...input(file),'-map','0:v:0','-map','1:a:0');
 return {profile:mix.voice||'original',targetLUFS:mix.lufs??null,before};
}
