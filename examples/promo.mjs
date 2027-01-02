// The film that presents Nooncut. One line leads it: the cursor that writes the request becomes the cut, the horizon,
// the playhead and, at the end, the stroke of the logo. Every option starts the same way: a request, then what it does.
// The pictures are drawn here, Nooncut edits them. The captions, grades, joins and the editor are the real ones,
// prepared by examples/promo-stock.mjs.
//   node examples/promo.mjs STOCK                 make the project, or change the one you have
//   node examples/promo.mjs STOCK proof 1.2,3.4   draw only these seconds of the footage
//   node examples/promo.mjs STOCK sound         keep the pictures, place the sounds and the music again
//   node examples/promo.mjs STOCK export approved make the file, after you played it in the Timeline
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {playwright,chrome,video,init,open,update,approve,replaceSource,board,outputTimes,ff,transitions} from '../core.mjs';
import {apply} from '../agent.mjs';
import {render} from '../render.mjs';
import {sfx} from '../sfx.mjs';
import {music} from '../extras.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),fps=30;
const [stock,mode,option]=process.argv.slice(2);
const words={asks:['a sun','an owl','the sea at night'],play:['PLAY IT NOW.','NO EXPORT.'],both:['YOU AND','THE AGENT'],home:['ON YOUR','COMPUTER'],open:['OPEN','SOURCE'],end:'Ask. Watch. Change.',
 features:{cut:'cut the ums',captions:'change the captions',joins:'try another transition',looks:'make it warmer',find:'find the birds',shapes:'make it vertical too',past:'bring back version 14',files:'export it'}};
if(!stock){console.error('Run: node examples/promo.mjs STOCK [proof SECONDS | sound | export approved]');process.exit(1)}

// The music is Happy Dance by HoliznaCC0 (CC0), at 120 beats per minute. See docs/films/SOURCES.md.
// `scenes` holds the second of each change of picture.
const beat=.5,finish=68.5,scenes={ask:0,sun:2,owl:5,sea:8,strip:10,editor:16,both:22,cut:24,captions:28,joins:32,looks:38,find:42,shapes:46,past:50,files:54,home:58,open:60,end:62};
// Every change of picture lands on a beat of the music. From `cut` to `open` the shots are joined by Nooncut: a join lasts
// twelve frames and its middle is the beat, so those shots start six frames early and end six frames late.
const joins={cut:'slideup',captions:'smoothleft',joins:'wipeup',looks:'radial',find:'smoothup',shapes:'circleopen',past:'slideleft',files:'smoothdown',home:'slideup',open:'circleopen'};
const join=.4,ids=Object.keys(scenes),early=id=>joins[id]?join/2:0;
const lengths=ids.map((id,i)=>{const next=ids[i+1];return [id,+((next?scenes[next]+early(next):finish)-scenes[id]+early(id)).toFixed(3)]});
let clock=0;const shots=lengths.map(([id,d])=>[id,+clock.toFixed(3),+(clock=+(clock+d).toFixed(3))]),total=clock;
// The drawings keep their own clock. These are the seconds to add to the clock of each shot to put its actions on the beat.
const lead=id=>joins[id]?.05:id==='end'?.1:0;
// The opening is one long drawing. [second of the film, second of the drawing]: between two stops the speed is constant.
const stops=[[0,0],[2,1.675],[5,4.65],[8,7.26],[11,10.7],[16,15.7],[16,16],[18.5,18.5],[19.5,19.55],[22,22.15]];
const along=(list,t)=>{let i=list.findLastIndex(x=>x[0]<=t+1e-6);i=Math.max(0,Math.min(list.length-2,i));const [a,b]=[list[i],list[i+1]];return a[1]+(t-a[0])*(b[1]-a[1])/(b[0]-a[0])};
const drawn=t=>along(stops,t),heard=t=>along(t>=16?stops.slice(6).map(x=>[x[1],x[0]]):stops.slice(0,6).map(x=>[x[1],x[0]]),t);
const films={names:transitions.slice(1),first:4.4};
const shelf=path.join(root,'examples','sounds'),library=JSON.parse(fs.readFileSync(path.join(shelf,'index.json'),'utf8'));
// What crosses the playhead: [name in the sound film, second in that film, second here, length, sounds as [excerpt, moment]].
const strip=[['sea',0,9.7,1],['shutter',2.3,10.7,1,[['camera',.05]]],['knife',.45,11.7,1,[['knife-1',.15],['knife-2',.5],['knife-3',.85]]],['pop',3.55,12.7,1,[['pop-1',.15],['pop-2',.45],['pop-3',.75]]],['page',4.8,13.7,1,[['page-large',.15]]],['bell',5.95,14.7,1.4,[['bell',.15]]]];
function shape(name){
 const raw=execFileSync(ff,['-v','error','-i',path.join(shelf,name+'.ogg'),'-ac','1','-ar','24000','-f','f32le','-'],{maxBuffer:2**28}),wave=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
 return Array.from({length:Math.ceil(wave.length/400)},(_,i)=>wave.subarray(i*400,(i+1)*400).reduce((top,v)=>Math.max(top,Math.abs(v)),0));
}

// ---------- Drawing. Runs inside the page, one call per frame. ----------
async function setup({fonts,words,strip,places,code,names,shelf}){
 for(const [family,src] of fonts){const f=new FontFace(family,'url(/font/'+src+')');document.fonts.add(f);await f.load()}
 const W=1920,H=1080,c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});c.width=W;c.height=H;
 const cream='#f4ead6',ink='#15131a',hot='#f4572e',sun='#ffcf3f',green='#0f6b52',blue='#1746d1';
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},out=x=>1-(1-clamp(x))**4,between=(a,b,t)=>a+(b-a)*t,span=(t,a,b)=>clamp((t-a)/(b-a));
 const box=(x,y,w,h,color,r=0)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()},disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,Math.max(0,r),0,Math.PI*2);g.fill()};
 const cache=new Map();
 const picture=async url=>{if(!cache.has(url)){if(cache.size>60)for(const k of [...cache.keys()].slice(0,30)){cache.get(k).close();cache.delete(k)}const r=await fetch('/stock/'+url);if(!r.ok)throw Error('Missing in STOCK: '+url);cache.set(url,await createImageBitmap(await r.blob()))}return cache.get(url)};
 const nth=n=>String(Math.max(0,Math.floor(n+.001))).padStart(4,'0')+'.jpg';
 // Words as tall and as wide as the box they are given. Letters keep their places while they are typed.
 const layout=(s,x,y,w,h)=>{g.font='900 400px "big"';g.letterSpacing='0px';g.textAlign='left';const m=g.measureText(s),top=m.actualBoundingBoxAscent,low=m.actualBoundingBoxDescent,left=m.actualBoundingBoxLeft,sx=w/(left+m.actualBoundingBoxRight),sy=h/(top+low);
  const list=[...s].map((l,i)=>({l,at:x+(left+g.measureText(s.slice(0,i)).width)*sx,end:x+(left+g.measureText(s.slice(0,i+1)).width)*sx}));return {list,draw:(n,color)=>{g.save();g.translate(x+left*sx,y+top*sy);g.scale(sx,sy);g.font='900 400px "big"';g.fillStyle=color;g.fillText([...s].slice(0,n).join(''),0,0);g.restore()}}};
 const typed=(s,place,t,from,each,color)=>{const l=layout(s,...place),n=Math.min(s.length,Math.max(0,Math.floor((t-from)/each)+1));l.draw(n,color);return {x:n?l.list[n-1].end+16:place[0]-4,n,done:n===s.length}};
 const caret=(x,y,h,color,w=26)=>box(x,y,w,h,color);

 const sunScene=t=>{
  box(0,0,W,H,hot);const u=t-1.6,y=between(700,500,out(u/1.4)),r=390+10*Math.sin(t*2);
  g.save();g.translate(W/2,y);g.rotate(t*.16);for(let k=0;k<18;k++){g.rotate(Math.PI/9);g.fillStyle=k%2?'#ff7440':'#ffe7b0';g.beginPath();g.moveTo(0,-r-50);g.lineTo(-46,-1400);g.lineTo(46,-1400);g.fill()}g.restore();
  disc(W/2,y,r,sun);
  for(let k=0;k<11;k++){const x=-260+(t-1.9)*760-k%4*190+(k>5?-330:0),by=210+(k*97)%430-(t-2)*40,w=40+k%3*18,f=Math.sin(t*14+k*1.7)*.6;g.strokeStyle='#5c1420';g.lineWidth=11;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(x-w,by-w*f);g.lineTo(x-w*.4,by-w*.34);g.lineTo(x,by);g.lineTo(x+w*.4,by-w*.34);g.lineTo(x+w,by-w*f);g.stroke()}
 };
 const owlScene=(t,look)=>{
  box(0,0,W,H,'#17173f');const hoot=Math.sin(span(t,5.05,5.75)*Math.PI),lid=Math.max(0,1-Math.abs(t-4.98)/.1,1-Math.abs(t-6.72)/.1);
  for(let k=8;k>1;k--)for(const x of [590,1330]){g.save();g.beginPath();g.rect(x<W/2?0:W/2,0,W/2,H);g.clip();disc(x,430,330+k*86+hoot*22*(k%2),k%2?'#26265f':'#17173f');g.restore()}
  for(const x of [590,1330]){disc(x,430,340+hoot*16,'#0d0d26');disc(x,430,312+hoot*16,sun);const a=(look-x)/1500,px=x+a*90,py=430+74*clamp((t-5.6)/.3);disc(px,py,186+hoot*26,'#0d0d26');disc(px-62,py-70,40,'#fff');
   if(lid>0){g.save();g.beginPath();g.arc(x,430,344,0,Math.PI*2);g.clip();box(x-360,430-360,720,720*lid,'#3a3a86');g.restore()}}
  g.fillStyle=hot;g.beginPath();g.moveTo(880,560);g.quadraticCurveTo(960,520,1040,560);g.lineTo(960,760+hoot*26);g.fill();
 };
 const seaFrame=t=>picture('sea/'+nth(Math.min(89,(t-7.05)*27)));

 async function story(t){
  if(t<2){
   box(0,0,W,H,cream);const a=typed(words.asks[0],[90,130,1690,820],t,-.14,.16,ink),sweep=smooth(span(t,1.35,2)),x=between(a.x,-40,sweep);
   if(sweep>0){g.save();g.beginPath();g.rect(x,0,W,H);g.clip();sunScene(t);g.restore()}
   caret(x,between(130,0,sweep*6>1?1:sweep*6),between(820,H,sweep*6>1?1:sweep*6),hot);return;
  }
  if(t<4.45){
   sunScene(t);if(t<2.75)return;
   const a=typed(words.asks[1],[80,640,1700,380],t,2.85,.095,ink),go=smooth(span(t,3.98,4.4));
   if(t>3.98){g.globalAlpha=1-go;}g.globalAlpha=1;caret(between(a.x,W/2-13,go),between(640,0,go),between(380,H,go),cream);return;
  }
  if(t<7.02){
   const open=smooth(span(t,4.45,4.85)),place=[80,826,1700,206],a0=layout(words.asks[2],...place),each=.95/words.asks[2].length,n=Math.min(words.asks[2].length,Math.max(0,Math.floor((t-5.65)/each)+1)),x=n?a0.list[n-1].end+14:76;
   if(open<1){sunScene(t);layout(words.asks[1],80,640,1700,380).draw(99,ink);g.save();g.beginPath();g.rect(W/2-W/2*open,0,W*open,H);g.clip();owlScene(t,W/2);g.restore();caret(W/2-W/2*open-26,0,H,cream);caret(W/2+W/2*open,0,H,cream);return}
   owlScene(t,t<5.6?W/2:x);a0.draw(n,cream);const fall=smooth(span(t,6.7,7.02));
   if(t>5.5){g.save();g.translate(between(x+13,W/2,fall),between(929,838,fall));g.rotate(-Math.PI/2*fall);const len=between(206,2200,fall);box(-13,-len/2,26,len,hot);g.restore()}return;
  }
  if(t<9.7){
   const rise=smooth(span(t,7.02,7.5));if(rise<1){owlScene(t,W);layout(words.asks[2],80,826,1700,206).draw(99,cream)}
   g.save();g.beginPath();g.rect(0,838-838*rise,W,H*rise+30);g.clip();g.drawImage(await seaFrame(t),0,0);g.restore();
   if(rise<1){box(0,838-838*rise-13,W,26,hot);box(0,838+242*rise-13,W,26,hot)}return;
  }
  return timeline(t);
 }

 async function timeline(t){
  box(0,0,W,H,ink);const V=900,head=W/2,out0=smooth(span(t,9.7,10.35)),s=t<10.2?10.2:t,y=between(0,330,out0),h=between(H,506,out0);
  for(const [name,first,at,long] of strip){
   const x=head+(at-s)*V,w=long*V-10,still=name==='sea',f=still?await seaFrame(Math.min(t,10.3)):await picture('sons/'+nth((first+Math.max(.1,Math.min(long-.06,t-at)))*30));
   const bx=still?between(0,x,out0):x+(1-out0)*1400,bw=still?between(W,w,out0):w;if(bx>W||bx+bw<0)continue;
   const k=Math.max(bw/f.width,h/f.height),sw=bw/k,sh=h/k;g.save();g.beginPath();g.roundRect(bx,y,bw,h,18*out0);g.clip();g.drawImage(f,(f.width-sw)/2,(f.height-sh)/2,sw,sh,bx,y,bw,h);g.restore();
  }
  // The waves are measured from the recordings you hear.
  let beat=0;const low=between(1200,876,out0);
  for(const [name,,at,long,list] of strip){const x=head+(at-s)*V;if(x>W||x+long*V<0)continue;box(x,low,long*V-10,150,'#1d4a3c',14);if(!list){g.fillStyle='#8fd6b4';for(let p=12;p<long*V-24;p+=12){const v=26+20*Math.sin(p*.021)+9*Math.sin(p*.11);g.fillRect(x+p,low+75-v/2,6,v)}continue}
   for(const [,when,peaks] of list){g.fillStyle='#8fd6b4';peaks.forEach((v,i)=>{const px=x+(when+i/60)*V;if(when+i/60<long-.03&&i%1===0){const q=6+Math.min(1,v*1.5)*130;g.fillRect(px,low+75-q/2,9,q)}});const d=t-at-when;if(d>=0)beat=Math.max(beat,Math.exp(-d*9))}}
  const a=smooth(span(t,10.35,10.75)),b=smooth(span(t,12.1,12.5)),[one,two]=words.play,cut=850;
  g.save();g.beginPath();g.rect(0,50,W,232);g.clip();if(a>0)layout(one,60,58+(1-a)*260,cut-60,200).draw(99,cream);if(b>0)layout(two,cut+50,58+(1-b)*260,W-cut-110,200).draw(99,sun);g.restore();
  const grow=smooth(span(t,9.95,10.4));if(grow>0)box(head-6-beat*5,between(583,300,grow),12+beat*10,between(0,760,grow),hot,6);
 }

 const pointer=(px,py,d)=>{g.save();g.translate(px,py);g.scale(3.1*d,3.1*d);g.beginPath();g.moveTo(0,0);g.lineTo(0,22);g.lineTo(6,17);g.lineTo(10,26);g.lineTo(14,24);g.lineTo(10,15);g.lineTo(18,15);g.closePath();g.fillStyle='#fff';g.fill();g.strokeStyle='#111';g.lineWidth=1.6;g.stroke();g.restore()};
 // The camera looks at the real editor. Each stop is [second, centre x, centre y, width], in the pixels of the editor.
 async function editor(t){
  const u=t-16,name='editor/',[ax,ay,aw,ah]=places.ask,n=places.letters,stops=[[0,1128,735,640],[.3,1128,735,640],[.95,ax+aw/2+8,ay+ah/2+18,430],[2.75,ax+aw/2+8,ay+ah/2+18,430],[3.3,890,745,760],[4.35,890,745,760],[5.15,640,500,1280],[9,640,500,1280]];
  const i=Math.max(0,stops.findLastIndex(s=>s[0]<=u)),a=stops[i],b=stops[Math.min(stops.length-1,i+1)],m=smooth((u-a[0])/(b[0]-a[0]||1)),[x,y,w]=[1,2,3].map(k=>between(a[k],b[k],m)),h=w*9/16;
  const shot=u<1?'type-00':u<2.35?'type-'+String(Math.min(n,Math.floor((u-1)/(1.15/n))+1)).padStart(2,'0'):u<2.55?'hover':u<3.55?'sent':u<4.55?'after':'play-'+String(Math.min(49,Math.floor((u-4.55)/.033*.33+8))).padStart(2,'0');
  box(0,0,W,H,'#101112');const f=await picture(name+shot+'.jpg'),k=f.width/1280,z=W/w;g.imageSmoothingQuality='high';g.drawImage(f,0,0,f.width,f.height,-(x-w/2)*z,-(y-h/2)*z,1280*z,f.height/k*z);
  // The pointer goes down on the button.
  if(u>2&&u<3.2){const [sx,sy,sw,sh]=places.send,p=out(span(u,2,2.4)),px=(between(ax+aw-30,sx+sw*.6,p)-(x-w/2))*z,py=(between(ay+ah+70,sy+sh*.55,p)-(y-h/2))*z,d=1-.16*Math.sin(span(u,2.45,2.65)*Math.PI);pointer(px,py,d)}
 }

 function both(u){
  box(0,0,W,H,sun);const [a,b]=words.both,x=typed(a,[70,70,1700,450],u,.125,.125,ink),y=typed(b,[70,560,1700,450],u,.25,.125,ink);
  caret(x.x,70,450,blue);caret(y.x,560,450,hot);
 }
 function home(u){
  box(0,0,W,H,'#2c4a7c');const k=out(u/.55),x=between(W/2,150,k),y=between(H/2,120,k);
  g.lineCap='round';for(let i=0;i<230;i++){const sp=1500+i%5*260,px=(i*173.3)%(W+500)-160-((u*sp*.18)%200),py=((i*337.7+u*sp)%(H+260))-180;g.strokeStyle=i%3?'#8fb4e8':'#cfe0fb';g.lineWidth=3+i%3*2;g.beginPath();g.moveTo(px,py);g.lineTo(px-14,py+80);g.stroke()}
  box(x-34,y-34,W-2*x+68,H-2*y+68,ink,40);box(x,y,W-2*x,H-2*y,cream,16);
  for(let i=0;i<26;i++){const q=(u*2.6+i*.37)%1,px=x-20+(i*211)%(W-2*x+40);g.globalAlpha=(1-q)*k;g.strokeStyle='#cfe0fb';g.lineWidth=5;g.beginPath();g.moveTo(px,y-40);g.lineTo(px+(i%2?30:-30)*q,y-40-54*Math.sin(q*Math.PI));g.stroke()}g.globalAlpha=1;
  if(k>.5){g.save();g.beginPath();g.rect(x,y,W-2*x,H-2*y);g.clip();const p=out(span(u,.25,.8)),[a,b]=words.home;layout(a,210,175+(1-p)*500,1500,330).draw(99,hot);layout(b,210,560+(1-p)*500,1500,345).draw(99,ink);g.restore()}
 }
 function tear(u){
  // Behind the sheet is the real source of this project.
  box(0,0,W,H,'#0d1230');g.font='500 27px "mono"';g.textAlign='left';g.letterSpacing='0px';code.forEach((l,i)=>{g.fillStyle=i%7===2?sun:i%5===1?'#ff9a76':'#9fb4ff';g.fillText(l,60,50+i*40-u*46)});
  const q=smooth(span(u,.95,1.55)),edge=i=>(Math.sin(i*2.7)*17+Math.sin(i*7.3)*12+Math.sin(i*.6)*26),[a,b]=words.open;
  for(const up of [1,0]){const dy=(up?-1:1)*q*270;g.save();g.translate(W/2,H/2+dy);g.rotate((up?-1:1)*q*.022);g.translate(-W/2,-H/2);
   const line=off=>{for(let i=0;i<=64;i++)g.lineTo(-40+i*31.5,H/2+edge(i)+off)};
   if(q>0){g.beginPath();line(up?16:-16);g.lineTo(W+60,up?-400:H+400);g.lineTo(-60,up?-400:H+400);g.closePath();g.fillStyle='#fffaf0';g.fill()}
   g.beginPath();line(0);g.lineTo(W+60,up?-400:H+400);g.lineTo(-60,up?-400:H+400);g.closePath();g.clip();box(-60,-400,W+120,H+800,hot);layout(a,70,60,1780,430).draw(99,cream);layout(b,70,590,1780,430).draw(99,cream);g.restore()}
 }
 // A request is typed along the bottom. What it does happens above it.
 const A=826;
 function request(id,u,paper,color,line=hot){
  const s=words.features[id];box(0,A,W,H-A,paper);g.font='900 400px "big"';g.letterSpacing='0px';const wide=Math.min(1740,g.measureText(s).width*.5),l=layout(s,60,A+52,wide,158),n=Math.min(s.length,Math.max(0,Math.floor((u-.35)/(.8/s.length))+1));
  l.draw(n,color);if(n<s.length||u<1.35||Math.floor(u/.4)%2)caret(n?l.list[n-1].end+18:60,A+36,180,line,22);
 }
 // The transcript. The line cuts two words out and the others take their place.
 function cut(u){
  box(0,0,W,H,cream);const all=[['So','um','the sea'],['uh','never','sleeps']],line=row=>{g.font='900 400px "big"';g.letterSpacing='0px';const w=row.map(x=>x?g.measureText(x).width:0),n=row.filter(Boolean).length,k=(1800-110*(n-1))/w.reduce((a,b)=>a+b);let x=60;return row.map((x1,i)=>{if(!x1)return null;const at=[x1,x,w[i]*k];x+=w[i]*k+110;return at})};
  const before=all.flatMap(line),after=all.flatMap(row=>line(row.map(x=>x==='um'||x==='uh'?null:x)));
  const hits={1:1.75,3:2.25},close=smooth(span(u,2.55,3.1));
  for(let i=0;i<6;i++){const [s,x,w]=before[i],row=i<3?0:1,y=56+row*390,h=214,fall=hits[i]?span(u,hits[i],hits[i]+.55):0;if(fall>=1)continue;
   const to=after[i],X=to?between(x,to[1],close):x,w2=to?between(w,to[2],close):w;g.save();
   if(fall>0){g.translate(X+w2/2,y+h/2);g.rotate(fall*.5);g.translate(-X-w2/2,-y-h/2+fall*fall*1000)}
   layout(s,X,y,w2,h).draw(99,hits[i]?hot:ink);g.fillStyle=hits[i]?hot:green;const bars=Math.floor(w2/20);for(let k=0;k<bars;k++){const v=14+62*Math.abs(Math.sin(k*.9+i*2)*Math.sin(Math.PI*(k+.5)/bars));g.fillRect(X+k*20,y+292-v/2,11,v)}g.restore()}
  for(const i of [1,3]){const d=u-hits[i]+.12;if(d>0&&d<.34){const [,x,w]=before[i],y=56+(i<3?0:390),q=out(d/.16);g.save();g.translate(x+w/2,y+150);g.rotate(.5);box(-9,-330,18,660*q,ink);g.restore()}}
  request('cut',u,ink,cream);
 }
 async function captions(u){
  box(0,0,W,H,sun);const names=['classic','karaoke','pill','pop'];
  for(const [i,n] of names.entries()){const q=i?out(span(u,.95+i*.14,1.4+i*.14)):1,y=i*207;if(q<=0)continue;const f=await picture('caption-'+n+'/'+nth(Math.min(131,(u-.55)*30)));g.save();g.translate(0,y+(1-q)*A);g.drawImage(f,0,0);layout(n.toUpperCase(),60,44,n==='karaoke'?480:n==='classic'?440:n==='pill'?250:230,119).draw(99,i===0?ink:cream);g.restore()}
  request('captions',u,sun,ink,hot);
 }
 // The joins film on one side, every join you can choose on the other. It runs at nine tenths, one join every second.
 async function joins(u){
  box(0,0,W,H,ink);const at=(u+.139)*.9;g.drawImage(await picture('joins/'+nth(Math.min(185,at*30))),0,0,1469,A);const now=4+(at+4.4-3.6)/.9,k=Math.floor(now)-1,glide=k+smooth(span(now-Math.floor(now),.75,1));
  g.save();g.beginPath();g.rect(1469,0,W-1469,A);g.clip();names.forEach((n,i)=>{const y=A/2+(i-glide)*92,near=Math.max(0,1-Math.abs(i-glide));if(y<-60||y>A+60)return;box(1469,y-46,451*(near>.01?1:0),92*near,hot);g.font='900 '+(58+near*12)+'px "big"';g.letterSpacing='1px';g.textAlign='left';g.fillStyle=near>.5?cream:'#8d8894';g.fillText(n,1502,y+22)});g.restore();
  request('joins',u,green,cream,sun);
 }
 async function looks(u){
  const all=['original','natural','soft','warm','cool','silver'],open=smooth(span(u,1.9,2.6)),f=nth(Math.min(137,u*30));
  for(const [i,n] of all.entries()){const p=await picture('look-'+n+'/'+f),a=i<3?between(i*320,(i-3)*320,open):i===3?between(960,0,open):between(i*320,W+(i-4)*320,open),b=i===3?between(1280,W,open):a+320;if(b<=0||a>=W)continue;
   g.save();g.beginPath();g.rect(a,0,b-a,A);g.clip();g.drawImage(p,0,0,W,A);const y=between(-150,A-150,out(span(u,.9+i*.09,1.35+i*.09)));layout(n.toUpperCase(),a+24,y,i===3?between(272,620,open):272,112).draw(99,cream);if(i&&open<1)box(a-2,0,4,A,cream);g.restore()}
  request('looks',u,hot,cream,ink);
 }
 // Every recording that comes with Nooncut, drawn from its own sound.
 function find(u){
  box(0,0,W,H,green);const cols=7,cw=W/cols,ch=A/7,hit=new Set(['birds-day','birds-many','wings','owl']),pick=smooth(span(u,1.05,1.45)),grow=smooth(span(u,1.55,1.95));
  const cell=([name,,peaks],x,y,w,h,a,big)=>{g.globalAlpha=a;if(hit.has(name)&&pick>0)box(x+5,y+5,w-10,h-10,sun,12);const on=hit.has(name)&&pick>.5,bars=big?150:30,each=(w-(big?120:36))/bars;g.fillStyle=on?ink:'#8fd6b4';
   for(let k=0;k<bars;k++){const at=Math.floor(k/bars*peaks.length),end=Math.max(at+1,Math.floor((k+1)/bars*peaks.length)),top=Math.max(...peaks.slice(at,end)),v=(big?12:4)+Math.min(1,top*1.9)*h*(big?.5:.36);g.fillRect(x+(big?60:18)+k*each,y+h*(big?.62:.64)-v/2,each*.6,v)}
   g.font='900 '+(big?170:34)+'px "big"';g.letterSpacing=big?'0px':'1px';g.textAlign='left';g.fillText(name.replaceAll('-',' '),x+(big?60:18),y+(big?190:42));g.globalAlpha=1};
  shelf.forEach((item,i)=>{const a=clamp((u-.05-i*.009)/.2)*(hit.has(item[0])?1:1-pick*.75)*(1-grow);if(a>0)cell(item,(i%cols)*cw,Math.floor(i/cols)*ch,cw,ch,a)});
  if(grow>0){const i=shelf.findIndex(x=>x[0]==='birds-day'),x=between((i%cols)*cw,0,grow),y=between(Math.floor(i/cols)*ch,0,grow),w=between(cw,W,grow),h=between(ch,A,grow);cell(shelf[i],x,y,w,h,1,grow>.35);const q=(u-1.75)/shelf[i][1];if(q>0&&q<1)box(60+q*(W-120)-6,250,12,540,hot,6)}
  request('find',u,ink,cream);
 }
 // One picture, four frames. The boat and the moon stay inside each.
 async function shapes(u){
  box(0,0,W,H,blue);const f=await picture('sea/'+nth(Math.min(89,20+u*15))),q=smooth(span(u,.95,1.55)),list=[['SHORTS','9:16',9/16],['FEED','4:5',4/5],['SQUARE','1:1',1],['WIDE','16:9',16/9]],gap=36,h1=(W-gap*5)/list.reduce((s,x)=>s+x[2],0),x0=gap;let x=x0;
  for(const [i,[name,ratio,r]] of list.entries()){const w=h1*r,last=i===3,p=last?q:out(span(u,1.2+i*.25,1.6+i*.25)),X=last?between(0,x,q):x,Y=last?between(0,70,q):between(A,70,p),w2=last?between(W,w,q):w,h2=last?between(A,h1,q):h1;
   if(p>0||last){const k=Math.max(w2/f.width,h2/f.height),sw=w2/k,sh=h2/k,sx=Math.max(0,Math.min(f.width-sw,f.width*.37-sw/2));g.save();g.beginPath();g.roundRect(X,Y,w2,h2,last?18*q:18);g.clip();g.drawImage(f,sx,(f.height-sh)/2,sw,sh,X,Y,w2,h2);g.restore()}
   const l=out(span(u,2.2+i*.125,2.6+i*.125));if(l>0){g.save();g.beginPath();g.rect(0,70+h1+24,W,A-h1-94);g.clip();layout(name,x,70+h1+44+(1-l)*240,w,126).draw(99,cream);g.font='500 42px "mono"';g.textAlign='left';g.fillStyle=sun;g.fillText(ratio,x,70+h1+222+(1-l)*240);g.restore()}x+=w+gap}
  request('shapes',u,sun,ink,hot);
 }
 // The real history of the film in the editor.
 async function past(u){
  const [bx,by,bw,bh]=places.back,stops=[[0,640,300,660],[1.2,640,300,660],[2,bx-90,by+30,500],[2.6,bx-90,by+30,500],[3.25,640,594,1280],[9,640,594,1280]],i=Math.max(0,stops.findLastIndex(s=>s[0]<=u)),a=stops[i],b=stops[Math.min(stops.length-1,i+1)],m=smooth((u-a[0])/(b[0]-a[0]||1)),[x,y,w]=[1,2,3].map(k=>between(a[k],b[k],m)),h=w*A/W,z=W/w;
  box(0,0,W,H,'#101112');const f=await picture('editor/past-'+(u<2.05?0:u<2.35?1:2)+'.jpg'),k=f.width/1280;g.imageSmoothingQuality='high';g.save();g.beginPath();g.rect(0,0,W,A);g.clip();g.drawImage(f,0,0,f.width,f.height,-(x-w/2)*z,-(y-h/2)*z,1280*z,f.height/k*z);
  if(u>1.4&&u<2.75){const p=out(span(u,1.5,2.05)),px=(between(bx-140,bx+bw*.6,p)-(x-w/2))*z,py=(between(by+150,by+bh*.55,p)-(y-h/2))*z;pointer(px,py,1-.16*Math.sin(span(u,2.17,2.35)*Math.PI))}g.restore();
  request('past',u,cream,ink);
 }
 function files(u){
  const all=[['MP4',hot,cream],['GIF',sun,ink],['RESOLVE',blue,cream],['PREMIERE','#eaa8c0',ink],['FINAL CUT',green,cream],['OTIO',ink,sun]];box(0,0,W,H,cream);
  all.forEach(([n,paper,color],i)=>{const q=out(span(u,1.2+i*.25,1.55+i*.25)),x=i%3*640,y=Math.floor(i/3)*(A/2);if(q<=0)return;g.save();g.beginPath();g.rect(x,y+(1-q)*A/2,640,A/2*q+1);g.clip();box(x,y,640,A/2+1,paper);layout(n,x+44,y+64+(1-q)*200,552,A/2-128).draw(99,color);g.restore()});
  request('files',u,cream,ink);
 }
 const rows=[[['passagens',16/9],['luz',9/16],['metamorfose',1],['orbita',16/9]],[['atelier',9/16],['legendas',16/9],['vira',1],['sons',16/9]],[['demo',16/9],['model-01',9/16],['nooncut',800/272]]];
 const count={vira:84,nooncut:60};
 async function wall(u,zoom){
  g.save();g.translate(W/2,H/2);g.scale(zoom,zoom);const meta=[1066,171],go=clamp((zoom-1)/(5.15-1));g.translate(-between(W/2,meta[0],go),-between(H/2,meta[1],go));let y=-16;
  for(const row of rows){const h=W/row.reduce((s,[,r])=>s+r,0);let x=0;for(const [name,r] of row){const w=h*r,max=count[name]||108,f=await picture('tile-'+name+'/'+nth(name==='metamorfose'?Math.min(107,(1.58+u)*30):Math.min(max-1,(u*30+10)%max)));g.drawImage(f,x,y,w+1,h+1);x+=w}y+=h}g.restore();
 }
 async function end(u){
  box(0,0,W,H,ink);const zoom=between(5.15,1,smooth(span(u,.55,1.75))),shut=smooth(span(u,2.35,3.05)),R=205,cx=between(W/2,128+R,shut),cy=between(H/2,470,shut),r=between(1130,R,shut);
  if(u<3.15){g.save();g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.clip();if(shut>0){g.translate(cx,cy);const k=between(1,.5,shut);g.scale(k,k);g.translate(-W/2,-H/2)}await wall(u,zoom);g.restore()}
  const ring=u-3.05;if(ring>0)for(let k=0;k<5;k++){const q=ring*1.1-k*.16;if(q<=0||q>1.5)continue;g.globalAlpha=.5*(1-q/1.5);g.strokeStyle=sun;g.lineWidth=7;g.beginPath();g.arc(cx,cy,R+q*1000,0,Math.PI*2);g.stroke()}g.globalAlpha=1;
  // The real logo: a circle, a lit half and the line.
  const on=smooth(span(u,2.9,3.2)),sway=ring>0?Math.sin(ring*26)*9*Math.exp(-ring*3.2):0;
  g.save();g.translate(cx+sway,cy);const k=R/14;g.scale(k,k);g.translate(-16,-16);if(shut>0){g.globalAlpha=shut;g.strokeStyle=cream;g.lineWidth=1.4;g.beginPath();g.arc(16,16,14,0,Math.PI*2);g.stroke()}
  if(on>0){g.globalAlpha=on;g.beginPath();g.arc(16,16,13.4,0,Math.PI*2);g.fillStyle=ink;g.fill();g.fillStyle=cream;g.fill(new Path2D('M18 2a14 14 0 0 0 0 28C7 23 8 9 18 2'))}g.restore();g.globalAlpha=1;
  const slash=smooth(span(u,2.05,2.35)),long=between(2400,450,shut);if(slash>0){g.save();g.translate(cx+sway,cy);g.rotate(Math.atan2(-20,22));box(-long/2,-between(13,11,shut),long*slash,between(28,22,shut),hot);g.restore()}
  const w=smooth(span(u,3.05,3.55));if(w>0){g.save();g.beginPath();g.rect(570,100,1350,690);g.clip();g.font='400 330px Georgia';g.letterSpacing='-12px';g.textAlign='left';g.fillStyle=cream;g.fillText('Nooncut',594,584+(1-w)*480);const x=594+g.measureText('Nooncut').width+22;if(w>=1&&(u<3.9||Math.floor((u-3.9)/.5)%2===1||u>5.9))box(x,330,20,262,hot);g.restore()}
  const l=smooth(span(u,3.75,4.2));if(l>0){g.globalAlpha=l;g.letterSpacing='0px';g.font='600 60px "sans"';g.textAlign='left';g.fillStyle=sun;g.fillText(words.end,128,930);g.font='500 46px "sans"';g.textAlign='right';g.fillStyle=cream;g.fillText('github.com/aemwhozz/nooncut',1792,930);g.globalAlpha=1}
 }
 const still=()=>c.toDataURL('image/jpeg',.96).split(',')[1];
 window.frame=async ([id,t])=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  await {story,editor,both,cut,captions,joins,looks,find,shapes,past,files,home,open:tear,end}[id](t);
  return still()};
}

const dir=path.join(root,'work','films','promo'),home=path.join(dir,'promo'),footage=path.join(dir,'footage.mp4');fs.mkdirSync(dir,{recursive:true});
// Which drawing a second of the footage needs, and the second of that drawing.
const moment=t=>{const [id,at]=shots.findLast(s=>s[1]<=t+.0001);return t<16-.0001?['story',drawn(t)]:id==='editor'?['editor',drawn(t)]:[id,t-at+lead(id)]};
async function draw(list,folder){
 const browser=await playwright().launch({executablePath:chrome}),pages=4;
 const places=JSON.parse(fs.readFileSync(path.join(stock,'editor','places.json'),'utf8')),code=fs.readFileSync(path.join(root,'core.mjs'),'utf8').split(/\r?\n/).slice(410,446).map(l=>l.slice(0,118));
 const measured=strip.map(([a,b,c,d,e])=>[a,b,c,d,e?.map(([n,at])=>[n,at,shape(n)])]);
 try{await Promise.all(Array.from({length:pages},async(_,w)=>{
  const page=await browser.newPage();
  await page.route('http://promo.test/**',r=>{const u=new URL(r.request().url()).pathname;if(u==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'});const f=u.startsWith('/font/')?path.join(root,'typefaces',path.basename(u)):path.join(stock,...u.slice(7).split('/'));return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f)}):r.fulfill({status:404})});
  await page.goto('http://promo.test/');await page.evaluate(setup,{fonts:[['big','bigshoulders.ttf'],['sans','hankengrotesk.ttf'],['mono','azeretmono.ttf']],words,strip:measured,places,code,names:films.names,shelf:Object.keys(library).map(n=>[n,library[n].seconds,shape(n)])});
  for(let n=w;n<list.length;n+=pages)fs.writeFileSync(path.join(folder,String(n).padStart(4,'0')+'.jpg'),Buffer.from(await page.evaluate(t=>window.frame(t),moment(list[n])),'base64'));
 }))}finally{await browser.close()}
}

if(mode==='proof'){
 const folder=fs.mkdtempSync(path.join(dir,'proof-'));await draw(option.split(',').map(Number),folder);console.log(folder);
}else if(mode==='export'){
 if(option!=='approved'){console.error('Play it first: nooncut serve '+home+' --open');process.exit(1)}
 approve(open(home),'all',open(home).edit.revision);const result=await render(open(home));console.log(result.file);
}else{
 if(mode!=='sound'){
  const folder=fs.mkdtempSync(path.join(dir,'frames-'));await draw(Array.from({length:Math.round(total*fps)},(_,i)=>i/fps),folder);
  video(['-y','-framerate',fps,'-i','%04d.jpg','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf',12,'-preset','fast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac',footage],folder);
 }
 if(fs.existsSync(path.join(home,'project.json')))replaceSource(open(home),footage);else init(home,footage,{fps,size:'1920x1080',silent:true});
 update(open(home),{...open(home).edit,clips:shots.map(([id,start,end])=>({id,start,end})),overlays:[],audioTracks:[],score:null});
 const act=operations=>apply(open(home),{revision:open(home).edit.revision,operations},false);
 act(Object.entries(joins).map(([id,transition])=>({op:'set',id,fields:{transition,transitionDuration:join}})));
 const p=open(home),{starts}=outputTimes(board(p),fps),at=Object.fromEntries(shots.map(([id],i)=>[id,starts[i]-lead(id)])),ops=[];
 for(const id of ids)if(Math.abs(at[id]+lead(id)+early(id)-scenes[id])>.02)throw Error(id+' is not on the beat');
 const real=(name,moment,cue,{gain=0,start=false,seconds,from=0}={})=>{
  const i=ops.length,length=Math.min(seconds??99,library[name].seconds-from),part=seconds||from,file=part?name+'-'+Math.round(from*100)+'-'+Math.round(length*100)+'.wav':name+'.ogg',to=p.f('references',file);
  if(part)video(['-y','-ss',from,'-i',path.join(shelf,name+'.ogg'),'-t',length,'-af','afade=t=in:d=0.03,afade=t=out:st='+Math.max(0,length-.35)+':d=0.35','-c:a','pcm_s16le',to]);else fs.copyFileSync(path.join(shelf,name+'.ogg'),to);
  ops.push({op:'audio',id:'s'+i,asset:file,at:Math.round(Math.max(0,moment-(start?0:library[name].hit-from))*1000)/1000,gainDb:gain,cue})};
 // One soft key for each letter, a little different every time, and loud enough to be heard over the music.
 const keys=(id,moment,letters,each,gain,cue='Each letter is typed')=>{const files=Array.from({length:4},(_,i)=>{const f=p.f('references','key-'+i+'.wav');if(!fs.existsSync(f))sfx('tick',{output:f,seed:i+3});return f}),to=p.f('references','keys-'+id+'.wav');
  video(['-y',...files.flatMap(f=>['-i',f]),'-filter_complex',Array.from({length:letters},(_,i)=>`[${(i*7+i%3)%4}]volume=${(.7+.3*Math.sin(i*2.3)).toFixed(2)},adelay=${Math.round(i*each*1000)}:all=1[k${i}]`).join(';')+';'+Array.from({length:letters},(_,i)=>`[k${i}]`).join('')+`amix=inputs=${letters}:normalize=0[o]`,'-map','[o]','-c:a','pcm_s16le',to]);
  ops.push({op:'audio',id:'s'+ops.length,asset:'keys-'+id+'.wav',at:Math.round(moment*1000)/1000,gainDb:gain+8,cue})};
 const places=JSON.parse(fs.readFileSync(path.join(stock,'editor','places.json'),'utf8'));
 // The opening and the editor are written in the clock of the drawing.
 const type=(id,from,letters,each,gain)=>keys(id,heard(from),letters,(heard(from+each*letters)-heard(from))/letters,gain);
 type('one',.18,words.asks[0].length-2,.16,-9);real('birds-day',heard(1.5),'Birds cross the sun',{gain:3,start:true,seconds:3.1});type('two',2.85,words.asks[1].length,.095,-12);
 real('owl',heard(5.3),'The owl calls',{gain:4});type('three',5.65,words.asks[2].length,.95/words.asks[2].length,-9);
 real('sea-night',heard(7.05),'Small waves under the moon',{gain:2,start:true,seconds:3.2});real('foam',heard(8.5),'A wave breaks in the dark',{gain:-2});
 const names={camera:['The shutter closes',4],'knife-1':['The knife cuts the word',3],'knife-2':['The knife cuts again',3],'knife-3':['The knife cuts a third time',3],'pop-1':['The first bubble bursts',3],'pop-2':['The second bubble bursts',3],'pop-3':['The third bubble bursts',3],'page-large':['The page turns',2],bell:['The bell rings',2]};
 for(const [,,from,,list] of strip)for(const [name,when] of list||[])real(name,heard(from+when),names[name][0],{gain:names[name][1],start:true});
 keys('editor',heard(17),places.letters,1.15/places.letters,-10);
 keys('send',heard(18.5),1,0,-4,'The pointer presses Send');
 real('sea-night',heard(19.55),'The longer night plays in the editor',{gain:7,start:true,seconds:2.7});
 keys('both',at.both+.125,words.both.join('').length,.067,-9);
 for(const [id,line] of Object.entries(words.features))keys('ask-'+id,at[id]+.35,line.length,.8/line.length,-10);
 real('knife-2',at.cut+1.75,'The knife cuts the first um out',{gain:3});real('knife-3',at.cut+2.25,'The knife cuts the second um out',{gain:3});
 real('foam',at.captions+1.2,'The sea moves behind the captions',{gain:0,start:true});
 video(['-y','-ss','0.3','-i',path.join(stock,'joins.wav'),'-af','atempo=.9,atrim=0:6,afade=t=out:st=5.6:d=0.4','-c:a','pcm_s16le',p.f('references','joins.wav')]);ops.push({op:'audio',id:'s'+ops.length,asset:'joins.wav',at:scenes.joins-.056,gainDb:0,cue:'The sound of the joins film that plays'});
 real('sea-sunset',at.looks+.3,'The sunset sea that changes colour',{gain:2,start:true,seconds:3.9});real('birds-day',at.find+1.75,'The recording that was found plays',{gain:9,start:true,seconds:2.6});
 real('sea-night',at.shapes+.3,'The night sea in every shape',{gain:2,start:true,seconds:3.9});keys('back',at.past+2.25,1,0,-4,'The pointer presses Bring back');
 keys('files',at.files+1.25,6,.25,-3,'Each format lands in its place');
 real('rain',at.home+.1,'Rain falls outside the screen',{gain:2,start:true,seconds:2.1});real('rip',at.open+1.2,'The sheet tears open',{gain:3});
 real('splash-big',at.end+.6,'The fish lands and water jumps',{gain:3});real('bell',at.end+3.1,'The line strikes the circle like a clapper',{gain:4});
 act([...ops,{op:'mix',fields:{voice:'original',lufs:null}}]);
 // Low, and lower still while a sound plays: Nooncut ducks the music under everything else.
 music(open(home),path.join(root,'docs','films','promo-music.ogg'),{revision:open(home).edit.revision,gain:-6,bpm:60/beat});
 console.log(home,'· end at',(starts.at(-1)+finish-scenes.end).toFixed(2),'s');
}
