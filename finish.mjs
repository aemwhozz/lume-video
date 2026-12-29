import {childEnv} from './privacy.mjs';
import {spawnSync} from 'node:child_process';
import {ff,check,video,input,media,sec} from './core.mjs';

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
 speech:'highpass=f=78,afftdn=nr=6:nf=-46:tn=1,acompressor=threshold=0.112:ratio=2.5:attack=15:release=170:makeup=1.4'
};
export const numeric={brightness:[-.20,.20],contrast:[.65,1.4],saturation:[0,1.7],gamma:[.70,1.4],sharpen:[0,1],gainDb:[-30,12]};
export function bounded(key,n){
 const [min,max]=numeric[key];
 check(Number.isFinite(n)&&n>=min&&n<=max,key+' fora de '+min+' a '+max);
}
export function validMix(m){
 if(m===undefined||m===null)return;
 check(typeof m==='object'&&!Array.isArray(m)&&Object.keys(m).every(k=>['voice','lufs'].includes(k)),'Mistura inválida.');
 check(!Object.hasOwn(m,'voice')||Object.hasOwn(voices,m.voice),'Perfil de voz inválido.');
 check(m.lufs==null||Number.isFinite(m.lufs)&&m.lufs>=-24&&m.lufs<=-12,'Usa -24 a -12 LUFS ou null.');
}
export function gradeFilter(b){
 const filters=[];
 if(b.grade){
  check(Object.hasOwn(grades,b.grade),'Tratamento de imagem inválido.');
  if(grades[b.grade])filters.push(grades[b.grade]);
 }
 const params=[];
 for(const k of ['brightness','contrast','saturation','gamma']){
  if(b[k]!==undefined){bounded(k,b[k]);params.push(k+'='+b[k])}
 }
 if(params.length)filters.push('eq='+params.join(':'));
 if(b.sharpen){bounded('sharpen',b.sharpen);filters.push('unsharp=5:5:'+b.sharpen+':3:3:0')}
 return filters.length?','+filters.join(','):'';
}
export const isHDR=v=>['smpte2084','arib-std-b67'].includes(v?.color_transfer);
export function report(args){
 const r=spawnSync(ff,['-hide_banner','-nostdin','-nostats','-loglevel','info',...args.map(String),'-f','null','-'],{env:childEnv(),windowsHide:true,encoding:'utf8',maxBuffer:32*1024*1024});
 if(r.error)throw r.error;
 check(r.status===0,'Análise FFmpeg incompleta. '+r.stderr.slice(-540));
 return r.stderr;
}
export function meter(file,target=-16){
 const base='loudnorm=I='+target+':TP=-1.5:LRA=11';
 const result=report([...input(file),'-map','0:a:0','-af',base+':print_format=json']);
 const raw=result.match(/\{\s*"input_i"[^}]+\}/)?.[0];
 check(raw,'Não foi possível medir o áudio.');
 const x=JSON.parse(raw);
 const n=k=>Number.isFinite(+x[k])?+x[k]:null;
 return {lufs:n('input_i'),truePeakDb:n('input_tp'),rangeLU:n('input_lra'),threshold:n('input_thresh'),offset:n('target_offset')};
}
// Apply the voice chain continuously across joins, then analyse the whole
// mix before setting delivery gain. Never normalise individual sentences.
export function mixdown(p,join,key,total,fps){
 const mix=p.edit.mix||{};validMix(mix);
 const profile=voices[mix.voice||'original'];
 if(!profile&&mix.lufs==null)return null;
 const samples=total*48000/fps;
 const fix='aresample=48000,apad=whole_len='+samples+',atrim=end_sample='+samples+',asetpts=PTS-STARTPTS';
 const args=join.slice(),graph=args.indexOf('-filter_complex');
 const pre=profile?profile+','+fix:fix;
 if(graph>=0)args[graph+1]=args[graph+1].replace('[1:a]asplit','[1:a]'+pre+',asplit');
 else args.push('-af',pre);
 const premix=p.f('cache','mix-'+key+'.wav');
 video([...args,'-vn','-ar',48000,'-ac',2,'-c:a','pcm_f32le',premix]);
 let filter='alimiter=limit=0.84:level=0:latency=1';
 const before=meter(premix,mix.lufs??-16);
 if(mix.lufs!=null){
  check(Object.values(before).every(Number.isFinite),'A faixa é demasiado curta ou silenciosa para normalizar. Desativa lufs.');
  filter='loudnorm=I='+mix.lufs+':TP=-1.5:LRA=11:measured_I='+before.lufs+':measured_TP='+before.truePeakDb+':measured_LRA='+before.rangeLU+':measured_thresh='+before.threshold+':offset='+before.offset+':linear=true';
 }
 const file=p.f('cache','audio-'+key+'.wav');
 video([...input(premix),'-af',filter+','+fix,'-c:a','pcm_s24le','-ar',48000,'-ac',2,file]);
 check(+media(file).streams[0].duration_ts===samples,'A mistura perdeu sincronismo.');
 const first=join.indexOf('-i');
 join.splice(first+2,join.length,...input(file),'-map','0:v:0','-map','1:a:0');
 return {profile:mix.voice||'original',targetLUFS:mix.lufs??null,before};
}
