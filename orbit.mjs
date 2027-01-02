import fs from 'node:fs';
import path from 'node:path';
import {check,media,mkdir,write} from './core.mjs';
import {profiles} from './layouts.mjs';
import {checkCopy} from './copy.mjs';
import {storyboard} from './showcase.mjs';
import {kinetics} from './kinetic.mjs';

export function motionInfo(){
 const {ranges,blends,curves}=kinetics();
 return {ranges,blends,curves,kinds:['shape','ribbon','glow'],masks:['square','ellipse','strips'],
  timing:'Layer keys[].at in seconds since the layer start. Scene layers use local time. plan.overlays start and end use film time.',
  example:{kind:'shape',mask:'square',color:'accent',keys:[{at:0,mw:.04,mh:.04},{at:.6,mw:.9,mh:.05,rotate:45,ease:'out'},{at:1,mw:.7,mh:.7,power:1,rotate:90}]},
  guide:'nooncut guide movement'};
}
// A source-driven, editable 12-second motion study. All timing is explicit in the exported JSON.
export function orbit(file,{title,brand,target='youtube',music,offset=0}){
 const paper='#0b0e13',ink='#f8eedc',accent='#ff6838';
 const style={paper,ink,accent,titleFont:'Big Shoulders',captionFont:'Bacasime Antique',captions:false};
 const layer=(kind,keys,rest={})=>({kind,bleed:true,...(keys?{keys}:{}),...rest});
 const dot=(keys,rest)=>layer('shape',keys,{mask:'square',...rest});
 const rings=(count,fn)=>Array.from({length:count},(_,i)=>fn(i,i/count));
 const card=(id,name,duration,layers)=>({id,card:'open',title:name,duration,layers});
 const image=(sec,keys,rest)=>layer('film',keys,{file,fit:'cover',offset:+offset+sec,portrait:{crop:[.17,0,.83,1]},...rest});
 const full=(color,keys,opts)=>layer('fill',keys,{color,...opts});
 const text=(word,keys,params)=>layer('text',keys,{bleed:false,box:[.045,.13,.91,.74],align:'center',size:446,weight:750,single:true,text:word,...params});
 const scenes=[
  card('pulso','Pulso',3,[
   layer('glow',[{at:0,alpha:.12,scale:3},{at:1.1,alpha:.36},{at:2.67,alpha:.17}],{color:'#526983'}),
   ...rings(9,(i,q)=>dot([{at:0,mw:.13+1.7*q,mh:.13+1.7*q,alpha:.28,rotate:-23},{at:.79,mw:.18+1.3*q,mh:.18+1.3*q,alpha:.47},{at:1.1,mw:1.52+q,mh:.12+.3*q,rotate:0,alpha:.9},{at:1.8,mw:.69+q,mh:.69+q,rotate:65,alpha:.13},{at:2.91,mw:2+q,mh:2+q,alpha:0}],{outline:i%3===0?1.75:1,color:i%3===0?'ink':'#78849a'})),
   layer('ribbon',[{at:0,spread:.06,fold:0,scale:.65,phase:0,alpha:.9,reveal:.09,rotate:-90},
    {at:.87,phase:.25,reveal:1,rotate:35},{at:1.1,phase:.56,scale:1.66,sy:.08,spread:.9,fold:.03},
    {at:1.56,phase:1.16,sy:1,scale:1.12,rotate:133,fold:.97,ease:'out'},
    {at:2.47,phase:3.9,spread:.54,scale:1.29,rotate:208,fold:1,ease:'linear'},
    {at:2.94,phase:5.2,spread:.19,fold:0,rotate:244,scale:2.64,ease:'in'}],
    {bands:38,stroke:2.5,color:'#e5562c',edge:'#fff1ce',blend:'screen'}),
   dot([{at:0,mw:.035,mh:.035,power:2,rotate:0},{at:.65,mw:.13,mh:.13,power:1,rotate:90},
    {at:1.1,mw:1.64,mh:.012,power:24,rotate:180},{at:1.66,mw:.08,mh:.08,power:2,rotate:270,ease:'out'},
    {at:2.53,mw:.028,mh:.028},{at:2.97,mw:2.4,mh:2.4,ease:'in'}],{color:'accent'}),
   layer('glow',[{at:0,scale:.27,alpha:.8},{at:1.1,scale:1.5,alpha:1},{at:1.36,scale:.35,alpha:.2},{at:2.53,alpha:.87,scale:.35},{at:2.97,scale:4}],{blend:'screen',color:'#ffab62'})
  ]),
  card('janela',title,2,[
   full('ink'),
   image(0,[{at:0,reveal:.02,spread:.55,scale:1.5,tilt:-13},{at:.51,reveal:1,tilt:0,scale:1.31,ease:'out'},{at:2,scale:1.04}],{mask:'strips',bands:13}),
   full('#ff762f',[{at:0,alpha:.7},{at:1.7,alpha:.29}],{blend:'overlay'}),
   text(title,[{at:0,tracking:4,scale:.89,alpha:.72},{at:.26,alpha:1},{at:.6,tracking:-2,scale:1,ease:'out'},{at:1.53,scale:1.04,alpha:1},{at:2,scale:10.5,alpha:0,ease:'in'}],
    {knockout:paper,stagger:.48,read:[.48,1.53]}),
   ...rings(7,(i,q)=>dot([{at:0,mw:.8+q,mh:.8+q,alpha:0},{at:.64,mw:1.6+q*.37,mh:.73+q*.54,rotate:-10,alpha:.28},{at:1.52,mw:1.8+q*.45,mh:.92+q*.5,rotate:-17,alpha:.25},{at:2,scale:1.7,alpha:0}],{outline:1,color:'#968b7c',blend:'screen'})),
   text(title,[{at:0,alpha:.72,scale:.89,tracking:4},{at:.6,alpha:.43,scale:1,tracking:-2,ease:'out'},{at:1.53,scale:1.04,alpha:.43},{at:2,scale:10.5,alpha:0,ease:'in'}],
    {color:'ink',stagger:.48,blend:'screen',read:[.48,1.53]})
  ]),
  card('passagem','Passagem',2,[
   image(2,[{at:0,scale:1.04,rotate:0},{at:1.4,scale:1.51,rotate:-11},{at:2,scale:2.1,rotate:-14,ease:'in'}]),
   full('#bf6639',[{at:0,alpha:.29},{at:.8,alpha:.68},{at:1.7,alpha:.34}],{blend:'soft-light'}),
   ...rings(5,(i,q)=>dot([{at:0,alpha:0,mw:2.3+q,mh:.65+q,rotate:-40},
    {at:.48,mw:1.67-q*.8,mh:.28+q*.77,alpha:.86,rotate:-23+i*10,ease:'out'},
    {at:1.58,rotate:17+i*10,alpha:.45,mw:1.5+q*.5,mh:.23+q*.51},
    {at:2,alpha:0,rotate:68+i*13,mw:2.9,mh:.18}],{color:i===2?'accent':'ink',outline:i===2?5:1.6,blend:'difference'})),
   dot([{at:0,mw:.001,mh:.001},{at:.54,mw:.16,mh:.16},{at:1.05,mw:.5,mh:.5},{at:1.89,mw:2.4,mh:2.4,power:2,ease:'in'}],
    {start:.1,color:'#fff1da',blend:'difference'})
  ]),
  card('assinatura',brand,5,[
   full(accent),
   ...rings(7,(i,q)=>dot([{at:0,mw:1.85,mh:1.85,rotate:i*11,power:1.2},{at:.68,mw:1.3-q,mh:1.3-q,power:4,rotate:81+i*8,ease:'out'},
    {at:1.52,mw:.06,mh:.06,power:2,rotate:116+i*11}],{color:i%2?'accent':'paper',start:i*.025})),
   dot([{at:0,mw:.01,mh:.01,power:1,rotate:0},{at:.5,mw:2.32,mh:2.32,power:2,rotate:90,ease:'quint'}],{start:1.1,color:'paper'}),
   layer('ribbon',[{at:0,phase:.15,scale:.025,rotate:0,fold:.12,alpha:.2},{at:.4,phase:.6,scale:1.46,fold:.88,alpha:.8,ease:'out'},
    {at:1.8,phase:1.6,fold:.39,rotate:-14,alpha:.62,spread:.21,scale:1.11},{at:3.66,phase:2.4,scale:.99,fold:0,alpha:.45,spread:.05,rotate:-38}],
    {start:1.34,bands:18,stroke:1.5,color:'#a9512a',edge:'#f9c28e',blend:'screen'}),
   text(brand,[{at:0,scale:.65,tracking:2},{at:.74,scale:.96,tracking:-4,ease:'out'},{at:3.55,scale:1.02,tracking:-3}],
    {start:1.45,face:'body',size:266,weight:400,stagger:.74,color:'ink',box:[.08,.29,.84,.42],portrait:{box:[.12,.48,.82,.44],size:228}})
  ])
 ];
 const overlays=[
  // A satellite and its light cross the first two edits on one continuous clock.
  ...['glow','shape'].map((kind,i)=>{
   const radius=i?.034:.46;
   return layer(kind,[{at:0,x:-.07,y:0,scale:.06},{at:.35,x:.15,y:-.21,scale:1,ease:'out'},
    {at:.83,x:.26,y:-.06},{at:1.1,x:.36,y:0,scale:1.5},{at:1.65,x:.105,y:.246,scale:.85},
    {at:2.55,x:-.258,y:.08},{at:3,x:-.23,y:-.31,scale:1.18},{at:3.9,x:.13,y:-.335,scale:.63},
    {at:4.64,x:.32,y:-.21,scale:1.1},{at:5.24,x:.245,y:.24,scale:1.2},
    {at:6.03,x:-.26,y:.185,scale:.62},{at:6.94,x:-.04,y:0,scale:.08}],
    {end:7,box:[.5-radius/2,.5-radius/2,radius,radius],mask:i?'square':undefined,blend:'screen',color:i?'ink':'#fd8037'});
  })
 ];
 return {brand,title,direction:'cinema',target,style,scenes,overlays,...(music?{music}:{})};
}
export function draftMotion(root,file,opt){
 check(root&&file&&opt.title&&opt.brand,'Usa nooncut motion PASTA VIDEO --title TÍTULO --brand MARCA [--music SOM].');
 const target=opt.target||'youtube',offset=Number(opt.offset??0);
 check(profiles().some(x=>x.id===target)&&Number.isFinite(offset)&&offset>=0,'Confirma o destino e o início do excerto.');
 const dest=path.resolve(root),name=path.join(dest,'motion.json');
 check(!fs.existsSync(name),'Já existe motion.json. Escolhe outra pasta ou abre o plano existente.');
 const v=media(file).streams.find(s=>s.codec_type==='video');
 check(v&&Number(v.duration??media(file).format.duration)>=offset+4,'São precisos quatro segundos de vídeo a partir do ponto escolhido.');
 const clip='source'+path.extname(file).toLowerCase(),sound=opt.music?'sound'+path.extname(opt.music).toLowerCase():undefined;
 if(sound)check(/\.(mp3|wav|flac|m4a|aac|ogg)$/.test(sound)&&media(opt.music).streams.some(s=>s.codec_type==='audio'),'Faixa inválida.');
 const plan=orbit(clip,{...opt,target,music:sound,offset});
 const {frames,issues}=storyboard(plan,target);
 check(!fs.existsSync(path.join(dest,clip))&&(!sound||!fs.existsSync(path.join(dest,sound))),'Escolhe uma pasta livre para as cópias.');
 mkdir(dest);
 fs.copyFileSync(file,path.join(dest,clip),fs.constants.COPYFILE_EXCL);
 if(sound)fs.copyFileSync(opt.music,path.join(dest,sound),fs.constants.COPYFILE_EXCL);
 write(name,plan);
 return {plan:name,target,issues,frames,copy:checkCopy(plan),audio:sound||null,next:'nooncut showcase "'+dest+'" "'+name+'" --capture'};
}
