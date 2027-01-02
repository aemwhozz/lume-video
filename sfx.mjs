// Original sound effects, synthesised locally as 48 kHz stereo WAV. No samples, no licences, no network.
import fs from 'node:fs';
import path from 'node:path';
import {check,nameOK,sec} from './core.mjs';

const rate=48000,TAU=Math.PI*2;
// Each effect is rendered as a function of time. peak is where the moment lands, as a fraction of the length.
export const kinds={
 whoosh:{seconds:.7,peak:.55,use:'Fast movement or a whip between scenes. Peak on the fastest frame.'},
 riser:{seconds:2,peak:1,use:'Anticipation. It ends exactly on the reveal.'},
 reverse:{seconds:1.2,peak:1,use:'A suck-back before a cut or a sudden silence.'},
 impact:{seconds:1.4,peak:0,use:'Weight on a landing, a title or a hard cut. Once or twice per film.'},
 sub:{seconds:1.8,peak:0,use:'A deep drop under a reveal. Small speakers will barely reproduce it, so never rely on it alone.'},
 pop:{seconds:.16,peak:0,use:'A small element appears.'},
 click:{seconds:.06,peak:0,use:'A button, switch or snap into place.'},
 tick:{seconds:.05,peak:0,use:'Counting, steps and progress. Vary the seed when repeating.'},
 shimmer:{seconds:1.8,peak:.08,use:'A transformation, light or memory. Keep it quiet.'},
 swell:{seconds:4,peak:.6,use:'A soft tonal bed under a quiet passage.'}
};
// Peaks differ on purpose: accents sit above small interface sounds and beds.
const level={whoosh:.5,riser:.5,reverse:.5,impact:.8,sub:.75,pop:.45,click:.4,tick:.3,shimmer:.3,swell:.28};
function random(seed){
 let s=seed>>>0;
 return ()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296};
}
// State-variable filter with a moving centre, stable well below a sixth of the sample rate.
function band(){
 let low=0,mid=0;
 return (x,freq,q)=>{const f=2*Math.sin(Math.PI*Math.min(freq,7200)/rate);low+=f*mid;const high=x-low-mid/q;mid+=f*high;return mid};
}
export function synth(kind,{seconds,seed=1}={}){
 check(Object.hasOwn(kinds,kind),'Choose an effect: '+Object.keys(kinds).join(', ')+'.');
 const spec=kinds[kind],length=seconds??spec.seconds;
 check(Number.isFinite(length)&&length>=.03&&length<=12,'Use a duration between 0.03 and 12 seconds.');
 check(Number.isSafeInteger(seed)&&seed>=0,'The seed must be a whole number.');
 const n=Math.round(length*rate),rnd=random(seed),noise=()=>rnd()*2-1,drift=1+(rnd()-.5)*.08;
 const out=[new Float64Array(n),new Float64Array(n)];
 const filters=[band(),band()],extra=[band(),band()];
 let phase=0,second=0;
 const chord=[1,1.5,2,3].map((m,i)=>({f:146.83*m*(1+(rnd()-.5)*.004),p:[rnd()*TAU,rnd()*TAU],g:1/(i+1)}));
 const bells=Array.from({length:7},(_,i)=>({f:1174.66*[1,1.125,1.25,1.5,1.667,2,2.25][i]*drift,at:i*.075*length,pan:rnd(),p:rnd()*TAU}));
 for(let i=0;i<n;i++){
  const time=i/rate,x=i/n;
  let l=0,r=0;
  if(kind==='whoosh'){
   const near=x<.55?x/.55:(1-x)/.45,env=near**2.2,freq=(260+2500*near**1.5)*drift,pan=.2+.6*x;
   const a=filters[0](noise(),freq,1.5),b=filters[1](noise(),freq*1.15,1.5);
   l=a*env*Math.cos(pan*Math.PI/2);r=b*env*Math.sin(pan*Math.PI/2);
  }else if(kind==='riser'){
   const env=x**1.8;phase+=TAU*110*2**(x*2.3)*drift/rate;
   const tone=(Math.sin(phase)+.4*Math.sin(phase*2.01)+.25*Math.sin(phase*3.02))*.17,f=300+4800*x*x;
   l=(filters[0](noise(),f,2)*.9+tone)*env;r=(filters[1](noise(),f*1.07,2)*.9+tone)*env;
  }else if(kind==='reverse'){
   const env=Math.exp(-(1-x)*5.2),f=5200-3900*(1-x);
   l=filters[0](noise(),f,1.1)*env;r=filters[1](noise(),f*.94,1.1)*env;
  }else if(kind==='impact'){
   phase+=TAU*(46+120*Math.exp(-time*26))*drift/rate;
   const body=Math.sin(phase)*Math.exp(-time*4.2/length),hit=Math.exp(-time*60),tail=Math.exp(-time*7/length)*.22;
   l=body+extra[0](noise(),1500,1)*hit*.9+filters[0](noise(),700,.8)*tail;r=body+extra[1](noise(),1700,1)*hit*.9+filters[1](noise(),760,.8)*tail;
  }else if(kind==='sub'){
   phase+=TAU*(34+44*Math.exp(-time*3/length))*drift/rate;second=phase*2;
   l=r=(Math.sin(phase)+.22*Math.sin(second))*Math.exp(-time*3.4/length);
  }else if(kind==='pop'){
   phase+=TAU*(420+620*Math.exp(-time*70))*drift/rate;l=r=Math.sin(phase)*Math.exp(-time*34*(.16/length));
  }else if(kind==='click'){
   phase+=TAU*2100*drift/rate;const e=Math.exp(-time*170*(.06/length));l=(filters[0](noise(),3600,1)*1.2+Math.sin(phase)*.35)*e;r=(filters[1](noise(),3600,1)*1.2+Math.sin(phase)*.35)*e;
  }else if(kind==='tick'){
   phase+=TAU*3100*drift/rate;l=r=(Math.sin(phase)+.4*noise())*Math.exp(-time*210*(.05/length));
  }else if(kind==='shimmer'){
   for(const b of bells){
    const age=time-b.at;if(age<0)continue;
    const v=Math.sin(TAU*b.f*age+b.p)*Math.exp(-age*4.5/length)*Math.min(1,age*160);l+=v*(1-b.pan);r+=v*b.pan;
   }
  }else{
   const env=Math.sin(Math.PI*Math.min(1,x<.6?x/1.2:.5+(x-.6)/.8))**2;
   for(const c of chord){l+=Math.sin(TAU*c.f*time+c.p[0])*c.g;r+=Math.sin(TAU*c.f*1.003*time+c.p[1])*c.g}
   const air=filters[0](noise(),900,1)*.12;l=(l+air)*env;r=(r+air)*env;
  }
  out[0][i]=l;out[1][i]=r;
 }
 let max=0;
 for(const channel of out)for(const v of channel)max=Math.max(max,Math.abs(v));
 const gain=max?level[kind]/max:0;
 // Short edge fades. Sounds that end on the moment close in 3 ms, so the silence after them stays clean.
 const fadeIn=Math.min(n,spec.peak===0?24:240),fadeOut=Math.min(n,Math.round(rate*Math.min(spec.peak===1?.003:.02,length/4)));
 for(const channel of out)for(let i=0;i<n;i++)channel[i]*=gain*Math.min(1,i/fadeIn,(n-1-i)/fadeOut);
 return {channels:out,frames:n,seconds:n/rate,peakAt:sec(spec.peak*n/rate)};
}
export function wav({channels:[l,r],frames}){
 const b=Buffer.alloc(44+frames*4);
 b.write('RIFF',0);b.writeUInt32LE(36+frames*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(frames*4,40);
 for(let i=0;i<frames;i++){b.writeInt16LE(Math.round(l[i]*32767),44+i*4);b.writeInt16LE(Math.round(r[i]*32767),46+i*4)}
 return b;
}
/** Write one effect. Existing files are never replaced. */
export function sfx(kind,{output,seconds,seed}={}){
 if(!kind)return {kinds,usage:'nooncut sfx whoosh --duration 0.7 --output PROJECT/references/whoosh.wav',sync:'Set audio.at to the moment on screen minus peakAt.'};
 const sound=synth(kind,{seconds,seed});
 const file=path.resolve(output||kind+'.wav');
 check(/\.wav$/i.test(file)&&nameOK(path.basename(file)),'Choose a .wav file name.');
 check(fs.existsSync(path.dirname(file)),'The destination folder does not exist.');
 check(!fs.existsSync(file),'This file already exists. Choose another name.');
 fs.writeFileSync(file,wav(sound),{flag:'wx'});
 return {kind,file,seconds:sec(sound.seconds),peakAt:sound.peakAt,seed:seed??1,original:true,use:kinds[kind].use,
  next:'With the file in references/, use {"op":"audio","id":"'+kind+'","asset":"'+path.basename(file)+'","at":MOMENT-'+sound.peakAt+',"gainDb":-6,"cue":"WHAT MOVES ON SCREEN"}. Listen before approving.'};
}
