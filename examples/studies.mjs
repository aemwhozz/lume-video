// Five short studies. Each one draws its own footage, then Nooncut edits it: cuts, joins, captions and sound.
// The sounds are real recordings, cut and levelled in examples/sounds. See examples/sounds/SOURCES.md.
// Run from a Nooncut source checkout with the shared runtime installed.
//   node examples/studies.mjs metamorfose          make the project, or change the one you have
//   node examples/studies.mjs metamorfose proof    draw sample frames only, or the seconds you list: proof 1.2,3.4
//   node examples/studies.mjs metamorfose export   make the video file, after you played the project in the Nooncut timeline
// Studies: metamorfose, passagens, sons, luz, legendas
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {playwright,chrome,video,init,open,update,approve,replaceSource,transitions,media,ff} from '../core.mjs';
import {apply} from '../agent.mjs';
import {render} from '../render.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),fps=30;
const [name,mode]=process.argv.slice(2);
const names=transitions.filter(t=>t!=='none');
const shot=1.4,join=.5,step=shot-join;

// Every excerpt in examples/sounds, with its length and the moment it is loudest.
const shelf=path.join(root,'examples','sounds'),library=JSON.parse(fs.readFileSync(path.join(shelf,'index.json'),'utf8'));
// The score of the sound study. Each entry is [label, excerpt, start in seconds, gain in dB].
const score=[
 ['knife','knife-1',.6],['knife','knife-2',.95],['knife','knife-3',1.3],['knife','knife-4',1.65],['shutter','camera',2.35],['pop','pop-1',3.7],['pop','pop-2',4],['pop','pop-3',4.3],
 ['page','page-large',4.95],['bell','bell',6.1],['splash','splash-big',8.5],['birds','birds-day',10.2,3],['owl','owl',12.2],['wave','foam',13.4],['music box','music-box',15.5]
];
/** How loud a finished excerpt is, in 60 steps per second. */
function shape(name){
 const raw=execFileSync(ff,['-v','error','-i',path.join(shelf,name+'.ogg'),'-ac','1','-ar','24000','-f','f32le','-'],{maxBuffer:2**28});
 const wave=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),size=400;
 return Array.from({length:Math.ceil(wave.length/size)},(_,i)=>wave.subarray(i*size,(i+1)*size).reduce((top,v)=>Math.max(top,Math.abs(v)),0));
}

/** Sunrise and sunset for a day of the year, in local clock hours. NOAA's general solar equations. */
function sun(day,year=2026,lat=38.7223,lon=-9.1393){
 const rad=Math.PI/180,g=2*Math.PI/365*(day-.5);
 const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const half=Math.acos(Math.cos(90.833*rad)/(Math.cos(lat*rad)*Math.cos(dec))-Math.tan(lat*rad)*Math.tan(dec))/rad;
 const date=new Date(Date.UTC(year,0,day+1)),last=m=>{const d=new Date(Date.UTC(year,m+1,0));d.setUTCDate(d.getUTCDate()-d.getUTCDay());return d};
 const clock=date>=last(2)&&date<last(9)?60:0;
 const at=x=>(720-4*(lon+x)-eq+clock)/60;
 return {day,month:date.getUTCMonth(),date:date.getUTCDate(),rise:at(half),set:at(-half),length:half*8/60};
}

const studies={
 metamorfose:{web:[1080,22],width:1080,height:1080,seconds:10},
 passagens:{web:[1280,30],width:1920,height:1080,seconds:(names.length+1)*shot},
 sons:{web:[1280,27],width:1920,height:1080,seconds:18.6,data:{end:18.6,score:score.map(([kind,clip,at])=>({kind,at,seconds:library[clip].seconds,peaks:name==='sons'?shape(clip):[]}))}},
 luz:{web:[720,29],width:1080,height:1920,seconds:14,data:{days:Array.from({length:365},(_,i)=>sun(i))}},
 legendas:{web:[1280,25],width:1920,height:1080,seconds:16}
};

// ---------- Drawing. Runs inside the page, one call per frame. ----------
async function setup({fonts,data,names,shot,join}){
 const step=shot-join;
 for(const [family,src] of fonts){const f=new FontFace(family,'url(data:font/ttf;base64,'+src+')');document.fonts.add(f);await f.load()}
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),tau=Math.PI*2;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},out=x=>1-(1-clamp(x))**4;
 const back=x=>{x=clamp(x);return 1+2.4*(x-1)**3+1.4*(x-1)**2};
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join()+')'};
 const text=(s,x,y,font,size,color,{align='left',weight=400,spacing=0}={})=>{g.font=weight+' '+size+'px "'+font+'"';g.letterSpacing=spacing+'px';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)};
 const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,Math.max(0,r),0,tau);g.fill()};
 const line=(points,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.lineCap=g.lineJoin='round';g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.stroke()};

 // 07 One outline, five things. Every shape is resampled to the same number of points and the points are paired by distance.
 // The word fills the frame and folds into the next one. The shape crosses it, and one fish becomes a shoal.
 // Two circles make the crescent. The path starts at the upper tip and runs along the outside first.
 const moon={x:24,y:4,r:258},bite={x:134,y:-34,r:206};
 const tips=(()=>{const dx=bite.x-moon.x,dy=bite.y-moon.y,d=Math.hypot(dx,dy),a=(d*d+moon.r**2-bite.r**2)/(2*d),h=Math.sqrt(moon.r**2-a*a);return [[1,-1],[-1,1]].map(([p,q])=>[moon.x+a*dx/d+p*h*dy/d,moon.y+a*dy/d+q*h*dx/d])})().sort((a,b)=>a[1]-b[1]);
 const crescent=()=>'M'+tips[0]+'A258 258 0 1 0 '+tips[1]+'A206 206 0 1 1 '+tips[0]+'Z';
 const count=480,shapes=[
  {word:'sol',tone:'#ffe7b0',bg:'#f4572e',fill:'#ffcf3f',ink:'#fff1cf',d:'M0-235C130-235 235-130 235 0C235 130 130 235 0 235C-130 235-235 130-235 0C-235-130-130-235 0-235Z'},
  {word:'limão',tone:'#27a37c',bg:'#0f6b52',fill:'#ffdf3a',ink:'#fdf3cf',d:'M-322 18C-300-20-272-34-246-62C-180-170-80-212 20-206C130-200 210-130 256-54C284-40 306-26 318-2C306 26 282 38 256 56C206 148 120 206 10 206C-100 206-196 160-250 62C-276 46-300 40-322 18Z'},
  {word:'peixe',tone:'#4a74ff',bg:'#1239c4',fill:'#ff7d4d',ink:'#ffe9cf',d:'M-330 8C-270-96-150-168-10-158C90-150 158-96 206-36C250-84 300-132 356-150C330-90 318-40 318 6C318 54 332 104 358 160C300 142 250 96 206 50C156 112 84 164-14 168C-150 174-270 108-330 8Z'},
  {word:'folha',tone:'#d9bd84',bg:'#f3e3c3',fill:'#1f7a4d',ink:'#15402c',d:'M-318 196C-300 168-272 146-246 126C-268 0-214-130-92-196C32-262 190-254 318-232C312-96 268 74 150 158C34 240-118 226-214 158C-240 178-266 200-290 222C-304 226-322 212-318 196Z'},
  {word:'lua',tone:'#393985',bg:'#14142e',fill:'#f8ecd2',ink:'#f8ecd2',d:crescent()}
 ];
 for(const s of shapes){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',s.d);const length=p.getTotalLength();
  s.points=Array.from({length:count},(_,i)=>{const q=p.getPointAtLength(length*i/count);return [q.x,q.y]});
  s.path=new Path2D(s.d);
 }
 const pair=(a,b)=>{let best=Infinity,shift=0;for(let k=0;k<count;k+=4){let sum=0;for(let i=0;i<count;i+=8){const p=a[i],q=b[(i+k)%count];sum+=(p[0]-q[0])**2+(p[1]-q[1])**2}if(sum<best){best=sum;shift=k}}return b.map((_,i)=>b[(i+shift)%count])};
 shapes.forEach((s,i)=>s.next=pair(s.points,shapes[(i+1)%5].points));
 // The moon fills out from its tips: the outside keeps its side of the sun and the inside swings across.
 {const p=shapes[4].points,nearest=(p,[x,y])=>p.reduce((b,q,i)=>Math.hypot(q[0]-x,q[1]-y)<Math.hypot(p[b][0]-x,p[b][1]-y)?i:b,0),end=nearest(p,tips[1]);
  // The leaf runs the other way round. Its stem becomes the lower tip and its point the upper one, so the outline never crosses itself.
  const leaf=shapes[3].points,point=nearest(leaf,[318,-232]);shapes[3].next=leaf.map((_,i)=>p[Math.round(i<=point?end*(1-i/point):count-(count-end)*(i-point)/(count-point))%count]);
  const top=Math.atan2(tips[0][1],tips[0][0]),low=Math.atan2(tips[1][1],tips[1][0])-tau;
  shapes[4].next=p.map((_,i)=>{const a=i<=end?top+(low-top)*i/end:low+(top-tau-low)*(i-end)/(count-end);return [235*Math.cos(a),235*Math.sin(a)]})}
 const details=[
  (k,t,s)=>{for(let i=0;i<16;i++){const a=i*tau/16+t*.16,r=285,l=(i%2?44:82)*k;if(l>1)line([[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(a)*(r+l),Math.sin(a)*(r+l)]],s.ink,15)}},
  (k,t,s)=>{g.save();g.globalAlpha=k;g.strokeStyle='#fff7c2';g.lineWidth=17;g.lineCap='round';g.beginPath();g.ellipse(6,0,196,146,0,Math.PI*1.1,Math.PI*(1.1+.34*k));g.stroke();g.restore();
   for(const [x,y] of [[40,92],[92,54],[120,110],[-8,132],[150,18],[70,140]])disc(x,y,6.5*k,'#e0ad12');
   g.save();g.translate(300,-4);g.rotate(-.75+.06*Math.sin(t*3));g.scale(k,k);g.fillStyle='#7cc46a';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(70,-74,186,-30);g.quadraticCurveTo(100,50,0,0);g.fill();g.restore()},
  (k,t,s)=>{disc(-206,-26,25*k,'#fff1dc');disc(-212,-26,12*k,'#101433');
   g.strokeStyle='#d5512a';g.lineWidth=11;g.lineCap='round';g.globalAlpha=k;g.beginPath();g.arc(-196,6,92,-.72,-.72+1.5*k);g.stroke();
   for(let col=0;col<4;col++)for(let r=-1;r<2;r++){g.beginPath();g.arc(-34+col*52,r*54+(col%2?27:0)-8,22,-1.15,1.15);g.stroke()}g.globalAlpha=1;
   for(let i=0;i<3;i++){const u=(t*.55+i*.33)%1;g.globalAlpha=k*(1-u);g.strokeStyle=s.ink;g.lineWidth=6;g.beginPath();g.arc(-372-18*Math.sin(u*9+i),-40-u*250,11+i*6,0,tau);g.stroke()}g.globalAlpha=1},
  (k,t,s)=>{const q=u=>[-246+u*500,130-u*310-44*Math.sin(u*Math.PI)];line(Array.from({length:30},(_,i)=>q(i/29*k)),'#bfe0a4',11);
   for(let i=1;i<6;i++){const u=i/6.3;if(u>k-.06)continue;const [x,y]=q(u),l=(1-Math.abs(u-.46)*1.05)*142*clamp((k-u)*4);line([[x,y],[x+l*.12,y-l]],'#bfe0a4',7);line([[x,y],[x+l,y+l*.2]],'#bfe0a4',7)}},
  (k,t,s)=>{for(const [x,y,r] of [[-150,-70,24],[-180,40,15],[-112,118,29],[-106,-150,13],[10,212,14]])disc(x,y,r*k,'#dccba6');
   for(let i=0;i<26;i++){const x=((i*263)%940)-470,y=((i*397)%760)-410;if(Math.hypot(x-20,y)<300)continue;disc(x,y,(2.6+(i%3)*1.7)*k*(.65+.35*Math.sin(t*4+i*2)),s.ink)}}
 ];
 const places=[{x:540,y:600,s:1.5,r:0},{x:560,y:520,s:1.42,r:-.24},{x:430,y:520,s:1.12,r:.05},{x:540,y:560,s:1.7,r:-.2},{x:600,y:470,s:1.42,r:.1}];
 function metamorfose(t){
  const phase=(t/2)%5,i=Math.floor(phase),q=(phase-i)*2,a=shapes[i],b=shapes[(i+1)%5],A=places[i],B=places[(i+1)%5];
  const m=smooth((q-1.2)/.8),settle=q<.5?1-Math.exp(-q*9)*Math.cos(q*22)*.07:1,dip=1-.1*Math.sin(Math.PI*clamp((q-1.05)/.3)),W=1080;
  c.width!==1080&&(c.width=c.height=1080);
  g.fillStyle=mix(a.bg,b.bg,m);g.fillRect(0,0,W,W);
  // Letters leave through the top while the next word pushes them from below, one column after the other.
  const word=(s,come)=>{const n=s.word.length;cells(s.word.toUpperCase(),W).forEach(({l,x,w},k)=>{const d=smooth(clamp(m*1.5-(k/n)*.5));
   const top=come?W*(1-d):0,h=come?W*d:W*(1-d);if(h>6)fit(l,x+12,top+16*Math.min(1,h/60),w-24,Math.max(2,h-32*Math.min(1,h/60)),s.tone)})};
  word(a,false);if(m>0)word(b,true);
  const drift=[[0,-90*clamp(q/1.6)],[0,0],[-70*clamp(q/1.6)+30,26*Math.sin(t*3)],[26*Math.sin(t*2.2),40*clamp(q/1.6)-20],[0,10*Math.sin(t*2)]],D=drift[i],E=drift[(i+1)%5],lerp=(u,v)=>u+(v-u)*m;
  const spin=[q*.1,.16*Math.sin(q*2),.06*Math.sin(t*6),.16*Math.sin(t*2),-.05*q],x=lerp(A.x+D[0],B.x+(i===1?30:0)),y=lerp(A.y+D[1],B.y),s=lerp(A.s,B.s),r=lerp(A.r+spin[i],B.r)+.5*Math.sin(Math.PI*m);
  const enter=t<2&&i===0?1:back((q+.02)/.42),leave=1-smooth((q-1.02)/.26),k=clamp(Math.min(enter,1.15))*leave;
  const body=(px,py,scale,turn,alpha,inner)=>{g.save();g.globalAlpha=alpha;g.translate(px,py);g.rotate(turn);g.scale(scale*(q<.5?settle:1)*(2-dip),scale*(q<.5?2-settle:1)*dip);
   if(inner&&(i===0||i===4)&&k>.002)details[i](k,t,a);
   g.fillStyle=inner?mix(a.fill,b.fill,m):mix(a.fill,a.bg,.32);g.beginPath();a.points.forEach((p,n)=>g.lineTo(p[0]+(a.next[n][0]-p[0])*m,p[1]+(a.next[n][1]-p[1])*m));g.closePath();g.fill();
   if(inner&&i>0&&k>.002)details[i](k,t,a);g.restore()};
  // The shoal, and the leaves that fall with the big one.
  if(i===2||i===3){const out=i===2?clamp(q/.5)*(1-smooth((q-1.1)/.7)):clamp(q/.5)*(1-smooth((q-1.1)/.6));
   for(let n=0;n<11;n++){const u=(n*.618)%1,v=(n*.382+.13)%1,z=.16+.16*((n*.27)%1);if(out<.01)break;
    if(i===2)body(((1500-(q*520+n*190)%1500))-140,90+v*900+22*Math.sin(t*5+n),z*out,.06*Math.sin(t*7+n),1,false);
    else body(u*1080+50*Math.sin(t*2+n),((v*1300+q*420)%1300)-110,z*.8*out,n+t*1.3,1,false)}}
  const flock=()=>{const u=t>5?t-10:t;if(u<-1.1||u>1.5)return;for(let n=0;n<9;n++){const bx=470+u*560-(n%5)*112+(n>4?40:0),by=300+Math.abs(n%5-2)*64+(n>4?330:0)-u*70,w=44+n%3*16,f=Math.sin(t*16+n*1.7)*.6;line([[bx-w,by-w*f],[bx-w*.4,by-w*.34],[bx,by],[bx+w*.4,by-w*.34],[bx+w,by-w*f]],'#5b1410',13)}};
  body(x,y,s,r,1,true);flock();
  // What you hear is on screen: a knife cuts the lemon, water jumps when the fish lands, an owl sits on the moon.
  if(i===1&&q<1.25){const cuts=[[.42,690],[.76,560]],gone=1-smooth((q-.95)/.25);g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);g.beginPath();a.points.forEach(p=>g.lineTo(...p));g.closePath();g.scale(1/s,1/s);g.rotate(-r);g.translate(-x,-y);g.clip();for(const [h,cx] of cuts)if(q>=h){g.fillStyle='#fff7c2';g.fillRect(cx-24*gone,0,48*gone,W);g.fillStyle=mix(a.bg,b.bg,m);g.fillRect(cx-9*gone,0,18*gone,W)}g.restore();
   const near=Math.min(...cuts.map(([h])=>Math.abs(q-h))),bx=q<.59?690:560,up=Math.max(430*clamp(near/.17)**.7,1500*smooth((q-.9)/.25),1500*(1-smooth((q-.02)/.3)));g.save();g.translate(bx,860-up);g.fillStyle='#e8edf4';g.beginPath();g.moveTo(-8,0);g.lineTo(-8,-560);g.lineTo(120,-560);g.lineTo(120,-90);g.quadraticCurveTo(70,-10,-8,0);g.fill();g.fillStyle='#15131a';g.beginPath();g.roundRect(-12,-900,136,350,30);g.fill();g.restore()}
  const wet=t-3.9;if(wet>0&&wet<.95)for(let n=0;n<26;n++){const a=-Math.PI/2+((n+.5)/26-.5)*2.5,v=900*(.6+.4*Math.sin(n*4.7)**2);disc(x+Math.cos(a)*(190+v*wet),y+90+Math.sin(a)*(150+v*1.25*wet)+1500*wet*wet,(12+n%4*9)*clamp(1.5-wet*1.6),n%3?'#dff2ff':'#8fb4ff')}
  if(t>7.75&&t<9.3){const k=back((t-7.8)/.3)*(1-smooth((t-9.02)/.2)),hoot=Math.sin(clamp((t-8.2)/.75)*Math.PI),ox=x+150,oy=y+236;if(k>.01){g.save();g.translate(ox,oy);g.scale(k*(1+.05*hoot),k*(1-.05*hoot));g.fillStyle='#f4572e';g.beginPath();g.ellipse(0,-104,82,112,0,0,tau);g.fill();g.beginPath();g.moveTo(-78,-232);g.lineTo(-30,-202);g.lineTo(30,-202);g.lineTo(78,-232);g.lineTo(80,-120);g.lineTo(-80,-120);g.fill();g.fillStyle='#ffb07a';g.beginPath();g.ellipse(0,-66,48,62,0,0,tau);g.fill();for(const d of [-1,1]){disc(d*36,-158,35,'#fff7e0');disc(d*36,-158,(t%1.3<.07?2:16)+8*hoot,'#14142e')}g.fillStyle='#ffcf3f';g.beginPath();g.moveTo(-12,-136);g.lineTo(12,-136);g.lineTo(0,-108+12*hoot);g.fill();g.restore()}}
 }

 // 08 One plate per join. The word is the picture: it fills the frame and moves the way its join moves. Nooncut makes the joins.
 const schemes=[['#f2ead8','#1b1b1b','#e8442a'],['#1746d1','#f4efe2','#ffb400'],['#ffb400','#161616','#e8442a'],['#0d5c4a','#f2ead8','#ff8f6b'],['#e8442a','#fbf1dd','#1b1b1b'],['#1a1a22','#f2ead8','#8fb8ff'],['#f3b8c4','#26203b','#e8442a']];
 const W=1920,H=1080;
 // Stretches a word, or one letter, to exactly fill a box.
 // Splits a width between letters by their own shape, so an I stays thin.
 const cells=(s,w)=>{g.font='900 400px "big"';g.letterSpacing='0px';const list=[...s],wide=list.map(l=>g.measureText(l).width),sum=wide.reduce((a,b)=>a+b);let x=0;return list.map((l,i)=>{const cell={l,x,w:wide[i]/sum*w};x+=cell.w;return cell})};
 const fit=(s,x,y,w,h,color,to=g)=>{to.font='900 400px "big"';to.letterSpacing='0px';to.textAlign='left';const m=to.measureText(s),mw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,mh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  to.save();to.translate(x,y);to.scale(w/mw,h/mh);to.fillStyle=color;to.fillText(s,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);to.restore()};
 const plates={};const plate=(s,ink)=>plates[s+ink]??=(()=>{const o=document.createElement('canvas');o.width=W;o.height=H;fit(s,20,20,W-40,H-40,ink,o.getContext('2d',{willReadFrequently:true}));return o})();
 const mask=(s,n)=>plates[s+'#'+n]??=(()=>{const o=document.createElement('canvas');o.width=W/n;o.height=H/n;const k=o.getContext('2d');k.drawImage(plate(s,'#000000'),0,0,W/n,H/n);return k.getImageData(0,0,W/n,H/n).data})();
 const scenes={
  // Every letter is a column. The columns trade width, and the letters rise or hang.
  columns(s,u,[bg,ink,pop],{from=0,rise=0}={}){const n=s.length,wide=[...s].map((_,i)=>1+1.5*Math.exp(-((((i+.5)/n-(.1+.8*u))*3.2)**2))),sum=wide.reduce((a,b)=>a+b);let x=0;
   [...s].forEach((l,i)=>{const w=wide[i]/sum*W,h=rise?H*(.3+.7*smooth(clamp(u*1.7-(from?n-1-i:i)/n*.7))):H;g.fillStyle=i%2?ink:bg;g.fillRect(x,0,w+1,H);if(l!==' ')fit(l,x+10,rise>0?H-h+14:14,w-20,h-28,i%2?bg:ink);x+=w})},
  rows(s,u,[bg,ink,pop],{dir=1,count=5}={}){const h=H/count;for(let r=0;r<count;r++){const on=r===count>>1,w=W*(on?1:.62);g.fillStyle=on?ink:bg;g.fillRect(0,r*h,W,h+1);const shift=((u*.55+r*.37)*(r%2?1:1.5)*dir*w%w+w)%w;for(let x=shift-w;x<W;x+=w)fit(s,x+14,r*h+16,w-44,h-32,on?bg:ink)}},
  floors(s,u,[bg,ink,pop],{dir=1}={}){const h=H*.62,shift=((u*1.1*dir*h)%h+h)%h;for(let k=-1;k<3;k++){const y=k*h-shift+(dir<0?0:h)-h*.3;g.fillStyle=(k&1)?ink:bg;g.fillRect(0,y,W,h+1);fit(s,16,y+18,W-32,h-36,(k&1)?bg:ink)}},
  wave(s,u,[bg,ink],{dir=1}={}){const o=plate(s,ink);for(let y=0;y<H;y+=6){const d=dir*(Math.sin(y/170+u*5)*190*(1-.55*u)+(u-.5)*220);for(const k of [-1,0,1])g.drawImage(o,0,y,W,6,d+k*W,y,W,6)}},
  // A grid that swells into the word as a front crosses the frame.
  dots(s,u,[bg,ink,pop],{n=24,square=false,from='left'}={}){const m=mask(s,n),cols=W/n,rows=H/n;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const a=m[(y*cols+x)*4+3]/255,d=from==='left'?x/cols:Math.hypot(x/cols-.5,(y/rows-.5)*.56)*1.5,front=smooth(clamp((u*1.9+.25-d)*2.2)),beat=.5+.5*Math.sin(x*.42+y*.3-u*9),r=n*((1-front)*(.12+.3*beat)+front*(a*.62+(1-a)*.07));
   g.fillStyle=front>.05&&front<.8?pop:ink;if(square)g.fillRect(x*n+n/2-r,y*n+n/2-r,r*2,r*2);else{g.beginPath();g.arc(x*n+n/2,y*n+n/2,r,0,tau);g.fill()}}},
  orbit(s,u,[bg,ink,pop],{open=1}={}){g.font='900 190px "big"';g.textAlign='center';const pulse=open>0?u:1-u;for(let k=7;k>=0;k--){const r=95+(k+pulse*.9)*165;g.fillStyle=k%2?ink:bg;g.beginPath();g.arc(W/2,H/2,r+172,0,tau);g.fill();const glyphs=[...(s+' ')],turn=tau/Math.max(1,Math.round(tau*r/(g.measureText(s+' ').width)))/glyphs.length,n=Math.round(tau/turn);g.fillStyle=k%2?bg:ink;
   for(let i=0;i<n;i++){g.save();g.translate(W/2,H/2);g.rotate(i*turn+(k%2?-1:1)*u*(1.1-k*.09)+k);g.fillText(glyphs[i%glyphs.length],0,-r-14);g.restore()}}},
  rays(s,u,[bg,ink,pop]){const n=8;g.save();g.translate(W/2,H/2);g.rotate(u*.9);for(let i=0;i<n;i++){g.save();g.rotate(i*tau/n);g.fillStyle=i%2?ink:bg;g.beginPath();g.moveTo(0,0);g.arc(0,0,1250,-tau/n/2-.002,tau/n/2+.002);g.fill();
    const size=x=>x*Math.tan(tau/n/2)*1.66;let x=150;for(const l of s){const w=size(x)*.42;fit(l,x,-size(x+w*.5)/2,w*.88,size(x+w*.5),i%2?bg:ink);x+=w*1.02}g.restore()}g.restore()},
  tunnel(s,u,[bg,ink]){const q=1.72;for(let k=5;k>=-4;k--){const z=q**(k+u*1.6-1),w=W*z,h=H*z;if(w>W*9||w<20)continue;g.save();g.translate(W/2,H/2);g.rotate((k+u*1.6-1)*.07);g.fillStyle=k&1?ink:bg;g.fillRect(-w/2,-h/2,w,h);fit(s,-w/2+w*.03,-h/2+h*.04,w*.94,h*.92,k&1?bg:ink);g.restore()}},
  echo(s,u,[bg,ink]){const o=plate(s,ink),far=620*Math.abs(Math.sin(u*Math.PI*1.1+.5))**2;for(let k=12;k>=0;k--){g.globalAlpha=k?.11:.95-.5*Math.min(1,far/620);for(const d of [-1,1])g.drawImage(o,d*far*k/12,0)}g.globalAlpha=1}
 };
 const cast={fade:['dots',{from:'centre'}],dissolve:['wave'],fadeblack:['columns'],fadewhite:['orbit'],wipeleft:['rows',{dir:-1}],wiperight:['rows',{count:3}],wipeup:['columns',{rise:1}],wipedown:['columns',{rise:-1,from:1}],slideleft:['wave',{dir:-1}],slideright:['rows',{dir:1}],slideup:['floors',{dir:1}],slidedown:['floors',{dir:-1}],smoothleft:['rows',{dir:-1,count:7}],smoothright:['wave'],smoothup:['columns',{rise:1}],smoothdown:['columns',{rise:-1}],circleopen:['orbit'],circleclose:['orbit',{open:-1}],radial:['rays'],zoomin:['tunnel'],hblur:['echo'],pixelize:['dots',{n:40,square:true}]};
 // One thing per join, and you hear that thing. `e` is the time in seconds from its loudest instant. Everything fits a circle of radius 290.
 const P='#fffaf0',K='#15131a',blue='#1746d1',red='#d5301c',green='#1f8a55';
 const shape=(points,color)=>{g.fillStyle=color;g.beginPath();points.forEach(p=>g.lineTo(...p));g.closePath();g.fill()},box=(x,y,w,h,color,r=0)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const turned=(x,y,a,fn)=>{g.save();g.translate(x,y);g.rotate(a);fn();g.restore()},drops=(e,x,y,n,power,color)=>{if(e>0)for(let k=0;k<n;k++){const a=-Math.PI/2+((k+.5)/n-.5)*2.1,v=power*(.7+.3*Math.sin(k*5.1)**2),r=(9+k%3*6)*clamp(1.5-e*1.6);disc(x+Math.cos(a)*v*e*1.5,y+Math.sin(a)*v*e*1.9+1500*e*e,r,color)}};
 const wheel=(x,y)=>{disc(x,y,44,K);disc(x,y,18,P)};
 const van=open=>{box(-250,-120,480,210,P,36);shape([[150,-120],[215,-100],[262,10],[262,90],[150,90]],P);shape([[160,-88],[202,-78],[232,4],[160,4]],K);box(-226,-88,120,92,K,10);box(-80,-96,190,180,K,8);box(-52,-20,54,70,red,10);box(-80-170*open,-104,190,196,'#e9dfc9',10);box(-58-170*open,-84,146,84,K,8);box(78-170*open,22,20,8,K,4);wheel(-160,96);wheel(160,96);box(-290,138,580,160,K)};
 const pebble=(e,y)=>{g.fillStyle=blue;g.fillRect(-300,y,600,400);if(e<0)shape([[-38,-12],[-10,-34],[30,-26],[44,6],[16,30],[-28,24]].map(([a,b])=>[a,b+y-20+e*900]),K)};
 const things={
  fade:['a wave',e=>{const reach=-170+300*smooth((e+.6)/.7)-120*smooth((e-.2)/.6),edge=Array.from({length:31},(_,i)=>{const x=-300+i*20;return [x,reach+26*Math.sin(x/62+e*3)+12*Math.sin(x/23-e*5)]});box(-300,-300,600,600,'#f0cf8e');shape([[-300,-300],...edge,[300,-300]],blue);line(edge.map(([x,y])=>[x,y-58]),'#5f86f0',14);line(edge,P,38);for(let i=0;i<9;i++)disc(-240+i*60,reach+62+18*Math.sin(i*4+e*6),7+i%3*4,P)}],
  dissolve:['a bell',e=>{const a=.34*Math.cos(e*9)*Math.exp(-Math.max(0,e)*.8);box(-230,-236,460,30,K,8);turned(0,-206,a,()=>{g.fillStyle='#ffb400';g.beginPath();g.moveTo(-46,0);g.bezierCurveTo(-130,60,-104,230,-178,300);g.lineTo(178,300);g.bezierCurveTo(104,230,130,60,46,0);g.closePath();g.fill();box(-190,288,380,34,K,16);turned(0,60,-a*.9+.36*clamp(1-Math.abs(e)*9),()=>{line([[0,0],[0,270]],K,14);disc(0,284,34,K)})});if(e>0)for(let k=0;k<2;k++){const r=clamp(e*2.4-k*.3);g.globalAlpha=1-r;g.strokeStyle=P;g.lineWidth=14;for(const d of [0,Math.PI]){g.beginPath();g.arc(0,70,190+r*110,d-.5,d+.5);g.stroke()}g.globalAlpha=1}}],
  fadeblack:['paper, crumpled',e=>{const m=smooth((e+.22)/.5),n=22,pts=Array.from({length:n},(_,i)=>{const a=i/n*tau,cx=Math.cos(a),cy=Math.sin(a),k=Math.min(165/Math.max(.001,Math.abs(cx)),215/Math.max(.001,Math.abs(cy))),r=(112+(i%2?26:-10)+9*Math.sin(i*7));return [cx*(k+(r-k)*m),cy*(k+(r-k)*m)]});turned(0,0,m*.7,()=>{shape(pts,P);if(m<.5){g.globalAlpha=1-m*2;for(let i=0;i<6;i++)line([[-110,-140+i*52],[i%3?110:40,-140+i*52]],'#8d95a8',9);g.globalAlpha=1}for(let i=0;i<n;i+=2)if(m>.05){const q=pts[i],v=pts[(i*5+7)%n];g.globalAlpha=m;line([q,[q[0]*.35+v[0]*.2,q[1]*.35+v[1]*.2],[v[0]*.6,v[1]*.6]],'#a9a08c',5);g.globalAlpha=1}});for(const d of [-1,1])for(let f=0;f<4;f++){const x=d*(262-112*m);line([[x+d*90,-66+f*44],[x,-54+f*36]],'#c77b52',34)}}],
  fadewhite:['a camera',e=>{const shut=clamp(1-Math.abs(e)*9);box(-90,-176,180,80,K,14);box(-226,-120,452,290,K,34);box(-196,-90,80,44,'#ffb400',8);disc(0,24,126,P);disc(0,24,106,blue);g.save();g.beginPath();g.arc(0,24,106,0,tau);g.clip();for(let k=0;k<6;k++)turned(0,24,k*tau/6+.5*shut,()=>shape([[-130,-130],[130,-130],[130,-12-76*(1-shut)],[-130,-12-76*(1-shut)+60*shut]],'#2b2a35'));g.restore();box(120,-148,64,30+10*(1-shut),red,8);if(Math.abs(e)<.16){g.globalAlpha=1-Math.abs(e)/.16;for(let k=0;k<12;k++)turned(0,-140,k*tau/12,()=>shape([[-16,0],[0,-420],[16,0]],P));disc(0,-140,130,P);g.globalAlpha=1}}],
  wipeleft:['a map, unfolded',e=>{const m=smooth((e+.42)/.62),n=5,w=26+78*m,lift=54*(1-m)+12;for(let k=0;k<n;k++){const x=(k-n/2)*w,a=k%2?lift:-lift,b=-a;shape([[x,-165+a],[x+w+1,-165+b],[x+w+1,165+b],[x,165+a]],k%2?'#d9ecc6':'#bfdca6');line([[x+w*.1,-60+a*.8+k*14],[x+w*.9,-60+b*.8+(k+1)*14]],'#7fb7ee',16);line([[x,80+a-Math.sin(k)*50],[x+w,80+b-Math.sin(k+1)*50]],red,10)}for(const d of [-1,1]){const x=d*(n/2*w+6);line([[x+d*130,70],[x,40]],'#c77b52',44)}}],
  wiperight:['a page, turned',e=>{const m=smooth((e+.28)/.5),a=Math.PI*(1-m),tip=[Math.cos(a)*226,-Math.sin(a)*150];box(-244,-148,488,316,red,14);for(const d of [-1,1]){shape([[0,-120],[d*226,-136],[d*226,140],[0,156]],P);for(let i=0;i<5;i++)line([[d*40,-76+i*46],[d*190,-84+i*46]],'#9aa0b4',9)}shape([[0,-120],[tip[0]*.55,-132+tip[1]*.75],[tip[0],-136+tip[1]],[tip[0],140+tip[1]],[tip[0]*.55,148+tip[1]*.75],[0,156]],m<.5?'#efe5d0':'#fffdf6');line([[0,-120],[0,156]],K,6)}],
  wipeup:['a newspaper page',e=>{const m=smooth((e+.34)/.7),y=230-430*m;box(-205,-230,410,460,P);text('NEWS',0,-130,'big',112,K,{align:'center',weight:900});box(-176,-100,352,8,K);box(-176,-72,166,140,blue);for(let i=0;i<9;i++){line([[20,-62+i*32],[172,-62+i*32]],'#8d95a8',9);if(i>4)line([[-172,-62+i*32],[-20,-62+i*32]],'#8d95a8',9)}if(m>.01){g.fillStyle='#f3b8c4';g.fillRect(-205,y,410,232-y);g.save();g.beginPath();g.rect(-205,y,410,232-y);g.clip();disc(0,20,120,red);text('2',0,70,'big',150,P,{align:'center',weight:900});for(let i=0;i<3;i++)line([[-172,166+i*26],[172,166+i*26]],'#b06a80',9);g.restore();shape([[-205,y],[205,y],[226,y-130*Math.sin(m*Math.PI)-20],[-184,y-130*Math.sin(m*Math.PI)-20]],'#d9cfb8');line([[240,y+70],[205,y-24]],'#c77b52',46)}}],
  wipedown:['a stone in water',e=>{e+=.28;pebble(e,60);if(e>0){for(const d of [-1,1])shape([[d*20,64],[d*(70+e*120),-190*Math.sin(clamp(e*1.9)*Math.PI)+50],[d*(110+e*200),66]],'#a9c2ff');drops(e,0,50,13,560,P)}line(Array.from({length:31},(_,i)=>{const x=-300+i*20;return [x,60+(e>0?34*Math.exp(-e*3)*Math.sin(Math.abs(x)/34-e*18):0)]}),P,12)}],
  slideleft:['a van door opens',e=>van(smooth((e+.16)/.6))],
  slideright:['a van door shuts',e=>{g.save();g.translate(e>0?-9*Math.exp(-e*14)*Math.cos(e*60):0,0);van(1-clamp((e+.45)/.45)**2);g.restore()}],
  slideup:['a pigeon takes off',e=>{const m=smooth((e+.25)/1.1),f=Math.sin(e*34),y=120-250*m,x=-30+90*m;line([[-300,196],[300,176]],'#5d3a22',30);turned(x,y,-.5*m,()=>{const wing=(c,d)=>shape([[-54,-10],[-120+d,-20-190*f],[-20+d,-60-170*f],[46,-6]],c);wing('#6c7690',-26);shape([[-84,-6],[-196,26],[-190,58],[-60,34]],'#6c7690');g.fillStyle='#aab3c8';g.beginPath();g.ellipse(0,8,104,54,.0,0,tau);g.fill();disc(92,-32,38,'#4f5a76');shape([[122,-38],[160,-24],[122,-18]],'#ffb400');disc(102,-38,7,K);wing('#8a94ad',0)});for(let k=0;k<3;k++){const q=clamp(e+.1-k*.1);disc(-60+k*40+q*60*Math.sin(k*3),170-60*q+120*q*q,q>0&&q<.9?9:0,P)}}],
  slidedown:['a knife on a board',e=>{const at=[0,.3],near=Math.min(...at.map(h=>Math.abs(e-h))),up=150*clamp(near/.13),done=at.filter(h=>e>=h).length;box(-270,104,540,54,'#b9793f',16);box(-270,104,540,16,'#d79a5b',8);const edge=70-done*58;box(-236,16,236+edge,88,green,44);g.fillStyle=green;g.fillRect(-120,16,120+edge,88);g.fillStyle='#dff0b8';g.beginPath();g.ellipse(edge,60,15,44,0,0,tau);g.fill();for(let k=0;k<done;k++){const q=clamp((e-at[k])*6),x=150+(1-k)*62-20+q*18;g.fillStyle=green;g.beginPath();g.ellipse(x+8,66,20,44,.25*q,0,tau);g.fill();g.fillStyle='#dff0b8';g.beginPath();g.ellipse(x,66,17,38,.25*q,0,tau);g.fill()}const x=70-Math.min(1,done)*58+(near>.13&&done===1?0:0);turned(x+10,104-up,0,()=>{shape([[0,0],[0,-170],[20,-200],[56,-200],[56,-20]],'#dfe5ee');box(-2,-330,64,140,K,18)})}],
  smoothleft:['a flag in the wind',e=>{box(150,-240,22,520,K,8);const at=(x,y)=>[150-x,-210+y+30*Math.sin(x/62-e*15)*Math.min(1,x/120)];for(let r=0;r<3;r++)shape([...Array.from({length:20},(_,i)=>at(i*19,r*72)),...Array.from({length:20},(_,i)=>at((19-i)*19,r*72+73))],[red,P,blue][r])}],
  smoothright:['wind in a chimney',e=>{box(-300,-300,600,600,'#22305e');box(20,-96,70,150,'#a5482d');box(8,-112,94,26,'#7e3421');shape([[-190,60],[-20,-76],[150,60]],red);box(-160,58,280,250,P);box(-116,110,74,80,'#ffcf3f');box(20,130,70,170,K);for(let k=0;k<7;k++){const y=-236+k*44+(k%2)*10,x=((k*173+(e+1)*900)%900)-520,l=190+k%3*70;if(k<5)line(Array.from({length:14},(_,i)=>[x+i*l/13,y+12*Math.sin(i*.7+e*12+k)]),'#c9d8ff',12)}line(Array.from({length:16},(_,i)=>[55+i*19,-118-10*Math.sqrt(i)+10*Math.sin(i*.8-e*16)]),'#8ea0cf',26)}],
  smoothup:['bubbles',e=>{box(-300,-300,600,600,blue);turned(-60,120,.05*Math.sin(e*9),()=>{shape([[-70,0],[-178,-66+20*Math.sin(e*20)],[-178,66+20*Math.sin(e*20)]],'#ff7d4d');g.fillStyle='#ff7d4d';g.beginPath();g.ellipse(0,0,116,66,0,0,tau);g.fill();disc(60,-16,17,P);disc(64,-16,8,K)});for(let k=0;k<26;k++){const u=e+.12-k*.042;if(u<0)continue;g.strokeStyle=P;g.lineWidth=9;g.beginPath();g.arc(80+k%4*34+20*Math.sin(u*9+k),90-u*620,10+k%3*13,0,tau);g.stroke()}}],
  smoothdown:['sparkling water',e=>{const m=smooth((e+.45)/1),top=170-250*m;g.fillStyle='#bfe3ff';g.beginPath();g.moveTo(-112+(top+150)/340*26,top);g.lineTo(112-(top+150)/340*26,top);g.lineTo(84,190);g.lineTo(-84,190);g.fill();if(e<.4)line([[40,-300],[34,top+40]],'#dff2ff',34);for(let k=0;k<34;k++){const y=186-((k*67+(e+1)*(300+k%5*60))%360);if(y>top+4)disc(-78+(k*41)%156,y,4+k%3*3,P);}for(let k=0;k<12;k++){const u=((e+1)*2.6+k*.19)%1;disc(-90+k*16,top-4-70*Math.sin(u*Math.PI)*(.4+k%3*.3),5,P)}line([[-120,-170],[-88,200],[88,200],[120,-170]],K,16)}],
  circleopen:['a pebble in a pond',e=>{box(-300,-300,600,600,blue);if(e<0)shape([[-26,-8],[-6,-24],[22,-16],[28,6],[8,20],[-20,16]].map(([a,b])=>[a*(1-e*3),b*(1-e*3)+e*760]),K);else{for(let k=0;k<4;k++){const r=(e-k*.11)*520;if(r>0){g.globalAlpha=clamp(1.15-r/330);g.strokeStyle=P;g.lineWidth=20-k*3;g.beginPath();g.ellipse(0,0,r,r*.62,0,0,tau);g.stroke()}}g.globalAlpha=1;drops(e*1.2,0,0,7,330,P)}}],
  circleclose:['a bubble bursts',e=>{const r=210-40*smooth((e+.45)/.45);if(e<0){g.fillStyle='rgba(255,255,255,.38)';g.beginPath();g.ellipse(0,0,r+5*Math.sin(e*30),r-5*Math.sin(e*30),0,0,tau);g.fill();g.strokeStyle=P;g.lineWidth=14;g.stroke();g.beginPath();g.arc(0,0,r*.72,-2.6,-1.8);g.stroke();line([[300,40+0],[r+12-e*220,10]],K,12)}else{line([[300,40],[150,6]],K,12);for(let k=0;k<16;k++){const a=k/16*tau,q=170+e*360,l=70*clamp(1-e*2.4);if(l>1)line([[Math.cos(a)*q,Math.sin(a)*q],[Math.cos(a)*(q+l),Math.sin(a)*(q+l)]],P,16)}}}],
  radial:['a music box, wound',e=>{const a=2.6*smooth((e+.3)/.75);box(-230,10,400,210,'#8a4b2a',18);box(-250,-14,440,42,'#6b3519',12);box(-190,70,320,90,'#c98a4f',10);turned(-30,-14,0,()=>{for(let k=0;k<9;k++)box(-130+k*30,92,16,40+k%3*8,K,4)});line([[170,110],[236,110]],K,20);g.save();g.translate(0,-120);line([[0,110],[0,40]],K,22);g.scale(Math.cos(a*2),1);g.fillStyle='#ffb400';for(const d of [-1,1]){g.beginPath();g.ellipse(d*84,-10,82,62,0,0,tau);g.fill()}g.fillStyle=K;for(const d of [-1,1]){g.beginPath();g.ellipse(d*92,-10,36,26,0,0,tau);g.fill()}g.restore()}],
  zoomin:['an owl',e=>{const m=smooth((e+.5)/.3),f=1+.07*Math.sin(e*13)*m;box(-300,-300,600,600,'#14142e');disc(150,-150,70,'#f8ecd2');line([[-300,214],[300,190]],'#5d3a22',34);g.save();g.translate(-10,0);g.scale(2-f,f);shape([[-128,-190],[-60,-150],[60,-150],[128,-190],[140,-40],[-140,-40]],'#b0703c');g.fillStyle='#b0703c';g.beginPath();g.ellipse(0,40,144,180,0,0,tau);g.fill();g.fillStyle='#e6b985';g.beginPath();g.ellipse(0,110,86,98,0,0,tau);g.fill();for(const d of [-1,1]){disc(d*62,-62,62,P);disc(d*62,-62,22+22*m,K);disc(d*62+10,-72,9,P)}shape([[-20,-26],[20,-26],[0,26+16*m]],'#ffb400');g.restore()}],
  hblur:['steps in dry leaves',e=>{const lift=clamp(-e*3.2),back=clamp(e*2.2);box(-300,150,600,200,'#7a4a24');turned(-10+150*-lift*.6,128-150*lift,-.5*lift,()=>{box(-66,-420,112,330,blue,10);shape([[-74,-110],[54,-110],[66,-56],[170,-30],[180,12],[-78,12]],'#a5532a');box(-82,2,268,28,K,8);for(let k=0;k<3;k++)line([[30,-96+k*22],[66,-86+k*22]],P,7)});for(let k=0;k<22;k++){const x=-270+k*26,hop=e>0?130*Math.sin(clamp(e*1.7)*Math.PI)*Math.exp(-(((x-40)/130)**2)):0;turned(x+hop*.2,158-hop-(k%3)*10,k*1.9+hop*.03,()=>{g.fillStyle=['#e8442a','#ffb400','#c96a1e'][k%3];g.beginPath();g.ellipse(0,0,34,15,0,0,tau);g.fill();line([[-34,0],[34,0]],'#5d3a22',4)})}}],
  pixelize:['paper, torn',e=>{const m=smooth((e+.2)/.45),zig=Array.from({length:12},(_,i)=>[(i%2?16:-14)+6*Math.sin(i*5),-210+i*38.2]);for(const d of [-1,1])turned(d*(m*110),m*20,d*m*.32,()=>{shape([[d*170,-210],...zig.filter(([,y])=>d>0||true),[d*170,210]],P);for(let i=0;i<7;i++)line([[d*40,-150+i*48],[d*136,-150+i*48]],'#8d95a8',9);line([[d*250,60],[d*160,40]],'#c77b52',46)});if(e>-.05)for(let k=0;k<14;k++){const q=e+.05;box(-10+60*Math.sin(k*9)*q*3,-180+k*28+560*q*q-60*q,16+k%3*6,14,P)}}]
 };
 function thing(time){
  const i=Math.max(0,Math.min(names.length,Math.floor((time+(time<step*1.5?.45:.2))/step))),v=time-i*step,x=W/2+600*Math.sin(time*1.3+.4),y=500+150*Math.sin(time*2.03+1.1),from=i===1?-.45:-.2,last=i===names.length;
  const size=i?back((v-from)/.17)*(last?1:1-smooth((v-step-.2+.3+.0)/.1)):1,tone=schemes[i%7],ground=tone[2]==='#1b1b1b'?'#ffb400':tone[2];if(size<=.01)return;
  g.save();g.translate(x,y);g.scale(size*1.1,size*1.1);disc(0,0,306,K);disc(0,0,290,ground);
  const label=i?things[names[i-1]][0]:'turn the sound on';
  if(i){g.save();g.beginPath();g.arc(0,0,290,0,tau);g.clip();things[names[i-1]][1](v-join/2);g.restore()}
  else{shape([[-120,-46],[-52,-46],[30,-120],[30,120],[-52,46],[-120,46]],K);for(let k=0;k<3;k++){g.strokeStyle=K;g.lineWidth=22;g.globalAlpha=.35+.65*clamp(Math.sin(time*7-k));g.beginPath();g.arc(36,0,60+k*52,-.7,.7);g.stroke()}g.globalAlpha=1}
  g.font='700 50px "sans"';g.letterSpacing='-1px';const wide=g.measureText(label).width+64;box(-wide/2,236,wide,88,K,44);text(label,0,297,'sans',50,P,{align:'center',weight:700,spacing:-1});g.restore();
 }
 function passagens(t){
  if(c.width!==W){c.width=W;c.height=H}
  const i=Math.min(names.length,Math.floor(t/shot+1e-6)),q=t-i*shot,tone=schemes[i%7],[kind,opt]=i?cast[names[i-1]]:['columns'];
  g.fillStyle=tone[0];g.fillRect(0,0,W,H);scenes[kind]((i?names[i-1]:'22 joins').toUpperCase(),q/shot,tone,opt);
  thing(i*step+q);
 }

 // 09 Ten real sounds, ten ways to fill the frame. Every size on screen is read from the recording you hear.
 const look={knife:['#e9e4d8','#15151a','#e0371b'],shutter:['#15151a','#f2ead8','#ffb400'],pop:['#f3b8c4','#26203b','#e8442a'],page:['#f2ead8','#1746d1','#15151a'],bell:['#ffb400','#15151a','#e8442a'],splash:['#1239c4','#dff2ff','#8fd3ff'],birds:['#ff8f6b','#26203b','#fff1cf'],owl:['#14142e','#ffcf3f','#f8ecd2'],wave:['#0d5f7d','#dff2ee','#ffcf9a'],'music box':['#f2ead8','#0d5c4a','#e8442a']};
 const parts=data?.score?data.score.reduce((list,s)=>{const last=list.at(-1);if(last?.kind===s.kind)last.hits.push(s);else list.push({kind:s.kind,hits:[s]});return list},[]):[];
 parts.forEach((p,i)=>{p.from=i?p.hits[0].at-.14:0;p.to=parts[i+1]?parts[i+1].hits[0].at-.14:99;p.top=Math.max(...p.hits.flatMap(h=>h.peaks))});
 const heard=(p,t)=>{let v=0;for(const h of p.hits){const k=(t-h.at)*60;if(k>=0&&k<h.peaks.length-1){const n=k|0;v=Math.max(v,(h.peaks[n]+(h.peaks[n+1]-h.peaks[n])*(k-n))*clamp(k/3))}}return (v/p.top)**.6};
 // Each letter is as tall as the sound was a moment ago, so the noise runs through the word.
 const voice=(p,t,s,color,{x=0,y=0,w=1920,h=1080,low=.34,lag=.035,from='centre'}={})=>{const list=cells(s.toUpperCase(),w);list.forEach(({l,x:cx,w:cell},i)=>{if(l===' ')return;const size=h*(low+(1-low)*heard(p,t-Math.abs(i-(list.length-1)/2)*lag));fit(l,x+cx+cell*.05,from==='bottom'?y+h-size:y+(h-size)/2,cell*.9,size,color)})};
 const draws={
  knife(p,t,u,[bg,ink,red]){const cuts=p.hits.filter(h=>t>=h.at+.1).length,o=plate('knife',ink);g.fillStyle=ink===bg?ink:bg;
   const edges=[0,...Array.from({length:cuts},(_,k)=>[960,420,1440,690][k]).sort((a,b)=>a-b),1920];
   for(let k=0;k<edges.length-1;k++){const since=clamp((t-(p.hits[cuts-1]?.at??t)-.1)*5),d=(k%2?1:-1)*(cuts*34)*(1-(1-since)**3*.5)*(cuts>0),x=edges[k],w=edges[k+1]-x,lean=120;
    g.save();g.beginPath();g.moveTo(x+(k?lean:0),0);g.lineTo(x+w+(k<edges.length-2?lean:0),0);g.lineTo(x+w-(k<edges.length-2?lean:0),1080);g.lineTo(x-(k?lean:0),1080);g.clip();g.drawImage(o,(k-(edges.length-2)/2)*16,d);g.restore()}
   const last=p.hits[cuts-1];if(last&&t-last.at<.2){const x=[960,420,1440,690][cuts-1];line([[x+130,-20],[x-130,1100]],red,26*(1-(t-last.at-.1)*9))}},
  shutter(p,t,u,[bg,ink,sun]){const q=t-p.hits[0].at,shut=q<0?.0:q<.12?smooth(q/.1):1-smooth((q-.16)/.5);g.fillStyle=q>.1?sun:ink;g.fillRect(0,0,1920,1080);fit('SHUTTER',20,20,1880,1040,bg);
   g.fillStyle=bg;const r=1150*(1-shut);for(let k=0;k<8;k++){g.save();g.translate(960,540);g.rotate(k*tau/8+shut*1.2);g.beginPath();g.moveTo(r,-r*.42);g.lineTo(2400,-1700);g.lineTo(2400,1500);g.lineTo(r,r*.42+1);g.fill();g.strokeStyle='#3b3a40';g.lineWidth=4;g.stroke();g.restore()}},
  pop(p,t,u,[bg,ink,red]){p.hits.forEach((h,k)=>{const x=320+k*640,q=t-h.at-.1,r=q<0?300*(1+.03*Math.sin(t*9+k)):0,l='POP'[k];
    if(q<0){disc(x,540,r,ink);fit(l,x-120,350,240,380,bg)}else{const e=out(q/.5);for(let n=0;n<22;n++){const a=n/22*tau+k,z=(n%3+1)*12*(1-e*.55);disc(x+Math.cos(a)*(300+e*420*(.5+(n*7%5)/5)),540+Math.sin(a)*(300+e*420*(.5+(n*7%5)/5)),z,n%2?red:ink)}fit(l,x-150-170*e,540-210-310*e,300+340*e,420+620*e,ink)}})},
  page(p,t,u,[bg,blue,ink]){const q=smooth(clamp((t-p.hits[0].at-.05)/.75));g.fillStyle=blue;g.fillRect(0,0,1920,1080);fit('BELL?',0,0,1,1,blue);fit('PAGE',40,40,1840,1000,bg);
   const x=1920*(1-q),f=Math.sin(Math.PI*q);g.save();g.beginPath();g.moveTo(0,0);g.lineTo(x+190*f,0);g.quadraticCurveTo(x-90*f,540,x-60*f,1080);g.lineTo(0,1080);g.clip();g.fillStyle=bg;g.fillRect(0,0,1920,1080);for(let k=0;k<13;k++){g.fillStyle=ink;g.fillRect(90,70+k*76,1740*(.55+.45*Math.abs(Math.sin(k*2.3))),30)}g.restore();
   const shade=g.createLinearGradient(x-330*f,0,x+190*f,0);shade.addColorStop(0,'#0000');shade.addColorStop(1,'rgba(0,0,0,'+.34*f+')');g.fillStyle=shade;g.fillRect(x-330*f,0,520*f,1080)},
  bell(p,t,u,[bg,ink,red]){for(let r=1240;r>20;r-=30){const v=heard(p,t-r/1500);g.strokeStyle=(r/30)%4?ink:red;g.lineWidth=1+27*v;g.beginPath();g.ellipse(960,540,r,r*(1+.05*v*Math.sin(t*30)),0,0,tau);g.stroke()}
   const s=Math.sin((t-p.hits[0].at)*9)*.14*Math.exp(-(t-p.hits[0].at)*1.1);g.save();g.translate(960,110);g.rotate(s);g.fillStyle=bg;g.beginPath();g.moveTo(-90,0);g.bezierCurveTo(-300,110,-260,520,-430,700);g.lineTo(430,700);g.bezierCurveTo(260,520,300,110,90,0);g.closePath();g.fill();g.lineWidth=16;g.strokeStyle=ink;g.stroke();fit('BELL',-250,330,500,300,ink);disc(0,770,62,red);g.restore()},
  splash(p,t,u,[bg,ink,pale]){const h=p.hits[0],n=h.peaks.length,q=clamp((t-h.at)/1.5);g.save();g.translate(960,1130);for(let k=0;k<96;k++){const a=-Math.PI*(k+.5)/96,v=(h.peaks[Math.floor(Math.abs(k-48)/48*n*.7)]/p.top)**.55,l=v*1450*out(q*1.6)*(1-q*.35)*(t>=h.at);line([[Math.cos(a)*150,Math.sin(a)*150],[Math.cos(a)*(170+l),Math.sin(a)*(170+l)]],k%3?'#4f7df2':pale,15);if(l>200)disc(Math.cos(a)*(250+l*1.05),Math.sin(a)*(250+l*1.05)+q*q*420,17*(1-q*.6),k%3?pale:'#4f7df2')}g.restore();voice(p,t,'splash',ink,{y:560,h:500,low:.3,from:'bottom'})},
  birds(p,t,u,[bg,ink,pale]){const h=p.hits[0];disc(1500-u*500,760,420,pale);voice(p,t,'birds',ink,{low:.5,lag:.06});for(let k=0;k<46;k++){const at=k/46*h.seconds,v=(h.peaks[Math.floor(k/46*h.peaks.length)]/p.top)**.7,age=t-h.at-at;if(age<0)continue;const x=120+(k*263%1680)+age*260,y=980-(k*397%860)-age*190,w=(26+90*v)*(1+.1*age),f=Math.sin(t*16+k)*.55;g.strokeStyle=k%4?pale:ink;g.lineWidth=7+9*v;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(x-w,y-w*f);g.quadraticCurveTo(x-w*.4,y-w*.3,x,y);g.quadraticCurveTo(x+w*.4,y-w*.3,x+w,y-w*f);g.stroke()}},
  owl(p,t,u,[bg,gold,cream]){const v=heard(p,t),turn=Math.sin(u*3)*36;for(let r=620;r>200;r-=70)for(const s of [-1,1])disc(960+s*470,540,r*(.86+.2*heard(p,t-r/2600)),(r/70|0)%2?'#22224a':'#2f2f63');for(const s of [-1,1]){const x=960+s*470;disc(x,540,330+60*v,gold);disc(x+turn,540,150+130*v,bg);disc(x+turn-60,470,38,cream)}
   g.fillStyle=cream;g.beginPath();g.moveTo(880,560);g.lineTo(1040,560);g.lineTo(960,760+50*v);g.fill();const lid=Math.max(0,1-Math.abs(u-.86)*9);if(lid>0){g.fillStyle='#22224a';g.fillRect(0,0,1920,540*lid);g.fillRect(0,1080-540*lid,1920,540*lid)}text('OWL',960,1046,'big',190,cream,{align:'center',weight:900,spacing:210})},
  wave(p,t,u,[bg,foam,sand]){voice(p,t,'wave',foam,{y:30,h:800,low:.72,lag:.09,from:'bottom'});for(let k=0;k<17;k++){const y0=520+k*38;g.beginPath();g.moveTo(-10,1100);for(let x=-10;x<=1930;x+=10){const v=heard(p,t-.02-k*.045-Math.abs(x-960)/3600);g.lineTo(x,y0-v*190*Math.exp(-(((x-960-360*Math.sin(k*1.7+t))/620)**2))-20*Math.sin(x/150+t*2+k))}g.lineTo(1930,1100);g.closePath();g.fillStyle=mix(bg,'#052c3d',k/17);g.globalAlpha=k<4?.6:.97;g.fill();g.globalAlpha=1;g.strokeStyle=k%5===4?sand:foam;g.lineWidth=3+k*.32;g.stroke()}},
  'music box'(p,t,u,[bg,ink,red]){const h=p.hits[0],q=t-h.at;for(let k=0;k<24;k++){const x=40+k*80,v=heard(p,t-((k*7)%24)*.022);g.fillStyle=k%2?ink:mix(bg,ink,.12);g.fillRect(x-40,0,80,1080);const teeth=540+460*v;g.fillStyle=k%2?bg:ink;g.fillRect(x-7,540-teeth/2,14,teeth);for(let n=0;n<5;n++){const y=(((n*223+k*131)-q*330)%1180+1180)%1180-50,near=Math.exp(-(((y-540)/60)**2));disc(x,y,17+20*near,near>.3?red:k%2?bg:ink)}}
   const show=smooth((q-.15)/.5);g.fillStyle=red;g.fillRect(0,540-190*show,1920,380*show);if(show>.1)voice(p,t,'music box',bg,{x:30,w:1860,y:540-170*show,h:340*show,low:.62,lag:.05})}
 };
 function sons(t){
  if(c.width!==1920){c.width=1920;c.height=1080}
  const p=parts.findLast(x=>t>=x.from)||parts[0],tone=look[p.kind],u=clamp((t-p.from)/(Math.min(p.to,data.end)-p.from));
  g.fillStyle=tone[0];g.fillRect(0,0,1920,1080);draws[p.kind](p,t,u,tone);
 }

 // 10 A year of daylight. The day is a band as tall as its light. Each new day squeezes the others, and at the end the year closes into a flower.
 const months=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const clock=h=>{const m=Math.round(h*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
 // One tree lives through the year, and it is what you hear: bent by the storm, full of birds, loud with cicadas, losing its leaves, in the rain.
 const limbs=(()=>{const list=[],grow=(x,y,a,l,w,depth)=>{const x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l;list.push([x,y,x1,y1,w,depth]);if(depth<5)for(const d of depth%2?[-.5,.34]:[-.32,.48])grow(x1,y1,a+d+.1*Math.sin(list.length*3),l*.77,w*.66,depth+1)};grow(0,0,-Math.PI/2,170,40,0);return list})();
 function year(t){
  const storm=1-smooth((t-2.6)/.8),spring=smooth((t-2.9)/.9),heat=smooth((t-4.7)/.4)*(1-smooth((t-5.9)/.3)),fall=smooth((t-6.3)/1.4),rain=smooth((t-8)/.3),bx=800,by=1930;
  const sway=(y)=>{const h=-y/600;return h*h*(storm*(150+46*Math.sin(t*11)+20*Math.sin(t*23))+(fall*(1-rain)*70+10)*Math.sin(t*6)+fall*(1-rain)*46)};
  for(const [x,y,x1,y1,w] of limbs)line([[bx+x+sway(y),by+y],[bx+x1+sway(y1),by+y1]],'#6a5076',w+4);
  const leaf=mix(mix('#63c06a','#1f8a4c',smooth((t-3.8)/1.4)).replace(/rgb\((\d+),(\d+),(\d+)\)/,(_,a,b,c)=>'#'+[a,b,c].map(v=>(+v).toString(16).padStart(2,'0')).join('')),'#ff8a2a',fall);
  limbs.forEach(([,,x,y,,depth],k)=>{if(depth<3)return;const hold=(k*.618)%1>fall*1.15,size=spring*(20+(k*7)%17);if(hold){if(size>1)disc(bx+x+sway(y)+5*Math.sin(t*7+k),by+y,size,leaf)}
   else if(t<9.4){const u=(t-6.3-((k*.618)%1)*1.15);if(u>0&&u<1.6)disc(bx+x-u*520+20*Math.sin(u*9+k),by+y+u*260+40*Math.sin(u*6+k),15,leaf)}});
  // The storm, as lines of wind.
  if(storm>.01){g.globalAlpha*=storm;for(let k=0;k<15;k++){const x=((k*317+t*1900)%1900)-500,y=90+(k*461)%1780;line(Array.from({length:12},(_,i)=>[x+i*34,y+14*Math.sin(i*.8+t*9+k)]),'#b9c6ff',5+k%3*2)}g.globalAlpha=1}
  // Spring birds come to the tree and sing. Two stay on it.
  const sing=smooth((t-3)/.4)*(1-smooth((t-5.1)/.4));if(sing>.01)for(let k=0;k<7;k++){const u=clamp((t-3-k*.12)/.9),go=smooth((t-4.5-k*.05)/.7),x=bx-900*(1-smooth(u))+(-170+k*58)+go*700,y=by-500-(k%3)*78-300*(1-u)-go*420,fly=u<1||go>0,w=34,f=fly?Math.sin(t*20+k)*.7:0;
   if(fly)line([[x-w,y-w*f],[x-w*.4,y-12],[x,y],[x+w*.4,y-12],[x+w,y-w*f]],'#fff3cf',10);else{g.fillStyle='#fff3cf';g.beginPath();g.ellipse(x,y,26,17,-.3,0,tau);g.fill();disc(x+20,y-16,12,'#fff3cf');const open=6+8*Math.abs(Math.sin(t*14+k*2));shape([[x+30,y-20-open/2],[x+52,y-16],[x+30,y-12+open/2]],'#ffb400')}}
  // Cicadas sit on the trunk while the air shakes with heat.
  if(heat>.01)for(let k=0;k<5;k++){const x=bx-16+(k%2)*34,y=by-70-k*62,b=5*Math.sin(t*90+k);g.globalAlpha=heat;for(const d of [-1,1]){g.fillStyle='#ffe9b8';g.beginPath();g.ellipse(x+d*(13+b*.4),y+8,11,31,d*-.3,0,tau);g.fill()}g.fillStyle='#ff8a2a';g.beginPath();g.ellipse(x,y,12,28,0,0,tau);g.fill();for(let r=0;r<2;r++){g.strokeStyle='#fff3cf';g.lineWidth=5;g.beginPath();g.arc(x+(k%2?1:-1)*26,y,26+r*22+b,(k%2?0:Math.PI)-.6,(k%2?0:Math.PI)+.6);g.stroke()}g.globalAlpha=1}
  if(rain>.01){g.globalAlpha*=rain;for(let k=0;k<130;k++){const y=((k*389+t*2600)%2100)-90,x=((k*211)%1200)-40-y*.06;line([[x,y],[x-5,y+62]],'#a9c2ff',4)}for(let k=0;k<22;k++){const u=(t*3+k*.37)%1;g.strokeStyle='#a9c2ff';g.lineWidth=4*(1-u);g.beginPath();g.ellipse((k*197)%1080,1890-(k%3)*18,6+u*40,2+u*11,0,0,tau);g.stroke()}}
 }
 function luz(t){
  const W=1080,H=1920;if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  const p=clamp((t-.9)/8.3),f=p<.5?2*p*p*.75+.25*p:1-(2*(1-p)**2*.75+.25*(1-p)),exact=364*f,today=Math.min(364,Math.floor(exact)),d=data.days[today],seen=exact+1;
  const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#0b1030');sky.addColorStop(.5,'#1d1b45');sky.addColorStop(1,'#0b1030');g.fillStyle=sky;g.fillRect(0,0,W,H);
  const words=1-smooth((t-9.2)/.45),turn=(t-9.5)*.16,night='#3a3d78';
  if(words>0){g.globalAlpha=words;const name=months[d.month].toUpperCase(),top=d.rise/24*H,low=d.set/24*H;
   fit(name,34,46,W-68,Math.max(40,top-92),night);fit(String(d.date).padStart(2,'0'),34,low+46,500,Math.max(40,H-low-92),night);g.globalAlpha=1}
  const cx=W/2,cy=H/2,R=h=>70+h/24*930;
  for(let n=0;n<=today;n++){
   const q=data.days[n],m=smooth(clamp((t-9.3-n/365*1.1)/1.15)),x0=n/seen*W,x1=Math.min(W,(n+1)/seen*W)+.6,a0=n/365*tau-Math.PI/2+turn*m,a1=a0+tau/365*.72,y0=q.rise/24*H,y1=q.set/24*H;
   const at=(x,y,a,h)=>{const r=R(h);return [x+(cx+Math.cos(a)*r-x)*m,y+(cy+Math.sin(a)*r-y)*m]};
   const len=clamp((q.length-9.4)/5.5),near=Math.max(0,1-(today-n)/Math.max(3,seen*.06))*(1-smooth((t-9.2)/.5)),pts=[at(x0,y0,a0,q.rise),at(x1,y0,a1,q.rise),at(x1,y1,a1,q.set),at(x0,y1,a0,q.set)];
   g.fillStyle=mix(mix('#d9482f','#ffcf57',len).replace(/rgb\((\d+),(\d+),(\d+)\)/,(_,a,b,c)=>'#'+[a,b,c].map(v=>(+v).toString(16).padStart(2,'0')).join('')),'#fff3cf',near*.75);g.beginPath();pts.forEach(v=>g.lineTo(...v));g.fill()}
  if(words>0){g.globalAlpha=words;const top=d.rise/24*H,low=d.set/24*H,total=Math.round(d.length*60),pad=46;
   // Every digit is as tall as the days it stands on.
   cells(Math.floor(total/60)+'H'+String(total%60).padStart(2,'0'),W-60).forEach(({l,x,w})=>{let a=0,b=24;for(let k=0;k<9;k++){const q=data.days[Math.max(0,Math.min(today,Math.floor((30+x+w*k/8)/W*seen)))];a=Math.max(a,q.rise);b=Math.min(b,q.set)}fit(l,34+x,a/24*H+pad,w-8,(b-a)/24*H-pad*2,'#1a1233')});
   text(clock(d.rise),40,top+34,'mono',30,'#1a1233',{weight:700});text(clock(d.set),40,low-14,'mono',30,'#1a1233',{weight:700});g.globalAlpha=1}
  if(words>0){g.globalAlpha=words;year(t);g.globalAlpha=1}
  // Birds cross the finished year.
  if(t>10.7)for(let k=0;k<13;k++){const u=t-11-(k%7)*.09,x=-60+u*520-(k%4)*90,y=(k<7?330:1560)+Math.abs(k%7-3)*52-u*60,w=34+k%3*12,f=Math.sin(t*15+k*1.9)*.6;if(x>-60&&x<W+60)line([[x-w,y-w*f],[x-w*.4,y-w*.34],[x,y],[x+w*.4,y-w*.34],[x+w,y-w*f]],'#ffe9b8',9)}
  const come=smooth((t-11.5)/.6);if(come>0){const longest=Math.max(...data.days.map(x=>x.length)),shortest=Math.min(...data.days.map(x=>x.length)),gap=Math.round((longest-shortest)*60);
   g.globalAlpha=come;g.save();g.translate(cx,cy);g.scale(.8+.2*come,.8+.2*come);fit(Math.floor(gap/60)+'H'+String(gap%60).padStart(2,'0'),-205,-150,410,210,'#ffe9b8');text('do dia mais curto',0,112,'sans',40,'#ffcf57',{align:'center'});text('ao mais longo',0,160,'sans',40,'#ffcf57',{align:'center'});g.restore();g.globalAlpha=1}
 }

 // 11 One day at the sea in one shot. The horizon, the sun and the camera never stop. The captions are not drawn here: Nooncut burns them in.
 const tide=[
  {t:0,top:'#3c4a86',low:'#f7b48f',sea:'#33587a',deep:'#142c49',glow:'#ffd9a8',x:330,y:980,r:150,h:800,star:.25},
  {t:3.2,top:'#8fb6d8',low:'#ffe3bd',sea:'#3f86a0',deep:'#14506c',glow:'#fff3d6',x:560,y:470,r:130,h:690,star:0},
  {t:5.4,top:'#4fb3dc',low:'#cdeef2',sea:'#169ab0',deep:'#04617f',glow:'#ffffff',x:1100,y:-170,r:150,h:60,star:0},
  {t:7.4,top:'#55a9cf',low:'#f8dfb0',sea:'#2391a3',deep:'#075a73',glow:'#fff4cf',x:1290,y:120,r:200,h:330,star:0},
  {t:9.6,top:'#7a2f63',low:'#ff8a4c',sea:'#a84457',deep:'#3b1a45',glow:'#ffdf8f',x:1180,y:560,r:440,h:690,star:0},
  {t:12,top:'#2b1b4d',low:'#e0564d',sea:'#57305f',deep:'#1b1236',glow:'#ffb86a',x:1130,y:1080,r:460,h:760,star:.15},
  {t:13.4,top:'#0a0f2b',low:'#243a70',sea:'#12224d',deep:'#050a1e',glow:'#dfe8ff',x:700,y:900,r:110,h:840,star:.9},
  {t:16,top:'#060a20',low:'#1a2c5c',sea:'#0e1c42',deep:'#040818',glow:'#eef3ff',x:560,y:330,r:120,h:890,star:1}
 ];
 const hex=v=>v.startsWith('#')?v:'#'+v.match(/\d+/g).map(n=>(+n).toString(16).padStart(2,'0')).join('');
 function legendas(t){
  const W=1920,H=1080;if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  const i=Math.max(0,Math.min(tide.length-2,tide.findLastIndex(k=>k.t<=t))),a=tide[i],b=tide[i+1],m=smooth((t-a.t)/(b.t-a.t))*.6+clamp((t-a.t)/(b.t-a.t))*.4,n=k=>a[k]+(b[k]-a[k])*m,col=k=>hex(mix(a[k],b[k],m));
  const top=col('top'),low=col('low'),sea=col('sea'),deep=col('deep'),glow=col('glow'),x=n('x'),y=n('y'),r=n('r'),hz=n('h')+6*Math.sin(t*.9);
  const sky=g.createLinearGradient(0,0,0,Math.max(40,hz));sky.addColorStop(0,top);sky.addColorStop(1,low);g.fillStyle=sky;g.fillRect(0,0,W,H);
  for(let k=0;k<190;k++){const s=n('star');if(s<.02)break;g.globalAlpha=s*(.3+.7*Math.abs(Math.sin(t*1.3+k*1.7)));disc((k*277+t*5)%W,(k*431)%H,1.3+k%4*.8,'#fff')}g.globalAlpha=1;
  const halo=g.createRadialGradient(x,y,r*.6,x,y,r*4.5);halo.addColorStop(0,glow+'aa');halo.addColorStop(1,glow+'00');g.fillStyle=halo;g.fillRect(0,0,W,H);disc(x,y,r,glow);
  if(t>12.9){g.globalAlpha=.16*smooth((t-12.9)/1);disc(x-34,y-22,26,'#8a97c4');disc(x+30,y+30,18,'#8a97c4');disc(x+20,y-44,13,'#8a97c4');g.globalAlpha=1}
  const body=g.createLinearGradient(0,hz,0,H);body.addColorStop(0,sea);body.addColorStop(1,deep);g.fillStyle=body;g.fillRect(0,hz,W,H-hz);
  // Swells come towards us, taller and slower the closer they get.
  for(let k=0;k<26;k++){
   const z=((k/26+t*.016)%1),py=hz+4+z**1.9*(H-hz+190),amp=1.5+z*z*46,len=70+z*520,roll=t*(1.5-z*.6)+k*2.1;
   g.beginPath();g.moveTo(-20,H+40);for(let px=-20;px<=W+20;px+=12)g.lineTo(px,py-amp*(Math.sin(px/len+roll)**3+.35*Math.sin(px/len*2.3-roll*.7)));g.lineTo(W+20,H+40);g.closePath();g.globalAlpha=.30;g.fillStyle=mix(sea,deep,clamp(z*1.3));g.fill();g.globalAlpha=.16+.3*z;g.strokeStyle=hex(mix(low,'#ffffff',.35));g.lineWidth=1+z*5;g.stroke();
   // Broken light under the sun.
   g.strokeStyle=glow;g.lineCap='round';const wide=(r*.7+z*520)*(hz<300?2.3:1);for(let q=0;q<7;q++){const s=Math.sin(k*7.1+q*3.3+t*(1.2+q*.13)),w=(14+z*150)*Math.abs(s),px=x+Math.sin(k*5.3+q*2.4+t*.7)*wide,wy=py-amp*(Math.sin(px/len+roll)**3);g.globalAlpha=.75*Math.abs(s)*(1-.45*z);g.lineWidth=1.5+z*9;g.beginPath();g.moveTo(px-w/2,wy);g.lineTo(px+w/2,wy);g.stroke()}}
  g.globalAlpha=1;
  // Terns at dawn, a boat that takes all day to cross.
  for(let k=0;k<9;k++){const px=-200+t*330-k*96+(k%3)*40,py=330+(k*67)%230-t*26+18*Math.sin(t*2+k),w=26+(k%3)*13,f=Math.sin(t*9+k*1.3)*.5;if(px<-60||px>W+60)continue;g.strokeStyle=deep;g.lineWidth=5;g.lineJoin='round';g.beginPath();g.moveTo(px-w,py-w*f);g.quadraticCurveTo(px-w*.4,py-w*.35,px,py);g.quadraticCurveTo(px+w*.4,py-w*.35,px+w,py-w*f);g.stroke()}
  const bx=1760-t*92,by=hz+34+6*Math.sin(t*1.6);g.save();g.translate(bx,by);g.rotate(.03*Math.sin(t*1.6));g.fillStyle=mix(deep,'#000000',.3);g.beginPath();g.moveTo(-70,0);g.lineTo(78,0);g.lineTo(52,26);g.lineTo(-52,26);g.fill();g.beginPath();g.moveTo(-4,-8);g.lineTo(-4,-150);g.lineTo(66,-8);g.fill();g.fillStyle=mix(low,'#ffffff',.5);g.beginPath();g.moveTo(-12,-8);g.lineTo(-12,-128);g.lineTo(-58,-8);g.fill();
  const lamp=n('star');if(lamp>.2){const l=g.createRadialGradient(0,-156,2,0,-156,90);l.addColorStop(0,'rgba(255,214,130,'+lamp+')');l.addColorStop(1,'rgba(255,214,130,0)');g.fillStyle=l;g.fillRect(-90,-246,180,180)}g.restore();
 }
 const draw={metamorfose,passagens,sons,luz,legendas};
 window.frame=(study,t)=>{draw[study](t);return c.toDataURL('image/jpeg',.96).split(',')[1]};
}

// ---------- Editing. Everything from here on is a normal Nooncut project. ----------
// The first run creates it. Later runs change that same project, so its history and direction stay together.
function project(dir,source,{width,height},opt={}){
 if(fs.existsSync(path.join(dir,'project.json')))replaceSource(open(dir),source);
 else init(dir,source,{fps,size:width+'x'+height,silent:true,...opt});
 const p=open(dir);
 return {dir,clips:clips=>update(open(dir),{...open(dir).edit,clips,overlays:[],audioTracks:[]}),
  ops:operations=>apply(open(dir),{revision:open(dir).edit.revision,operations},false),duration:p.cfg.duration};
}
// Each entry is [excerpt, moment, what on screen makes it, {gain, start, from, seconds}]. The moment is the loudest instant unless `start` is set.
// `from` and `seconds` keep a part of the excerpt, for a cause that leaves the screen sooner.
function sounds(p,list){
 const ops=list.map(([name,moment,cue,{gain=0,start=false,from=0,seconds}={}],i)=>{
  const part=from>0||seconds>0,length=Math.min(seconds??99,library[name].seconds-from),file=part?name+'-'+Math.round(from*100)+'-'+Math.round(length*100)+'.wav':name+'.ogg',to=path.join(p.dir,'references',file);
  if(part)video(['-ss',from,'-i',path.join(shelf,name+'.ogg'),'-t',length,'-af','afade=t=in:d=0.03,afade=t=out:st='+Math.max(0,length-.35)+':d=0.35','-c:a','pcm_s16le',to]);
  else fs.copyFileSync(path.join(shelf,name+'.ogg'),to);
  const lead=start?0:library[name].hit-from,skip=Math.max(0,lead-moment);
  return {op:'audio',id:'s'+i,asset:file,at:Math.round(Math.max(0,moment-lead)*1000)/1000,...(skip?{start:skip}:{}),gainDb:gain,cue};
 });
 p.ops([...ops,{op:'mix',fields:{voice:'original',lufs:null}}]);
}
const edits={
 async metamorfose(dir,source,size){
  const p=project(dir,source,size);p.clips([{id:'one',start:0,end:p.duration}]);
  sounds(p,[
   ['birds-day',0,'Birds cross the sun',{gain:3,start:true,seconds:1.5}],['knife-1',2.42,'The knife makes the first cut in the lemon',{gain:2}],['knife-2',2.76,'The knife makes the second cut',{gain:3}],
   ['splash-big',4.18,'The fish lands and water jumps',{gain:2}],['bubbles',4.3,'Bubbles leave the mouth of the fish',{gain:-3,start:true}],['trees',5.75,'Leaves blow past the big leaf',{start:true,seconds:2}],
   ['owl',8.5,'The owl on the moon calls',{gain:3}],['birds-day',8.95,'The birds come back with the sun',{gain:1,start:true,seconds:1.05}]
  ]);
  return p;
 },
 async passagens(dir,source,size){
  const p=project(dir,source,size);
  p.clips(Array.from({length:names.length+1},(_,i)=>({id:'p'+String(i).padStart(2,'0'),start:Math.round(i*shot*1000)/1000,end:Math.round((i+1)*shot*1000)/1000})));
  p.ops(names.map((transition,i)=>({op:'set',id:'p'+String(i+1).padStart(2,'0'),fields:{transition,transitionDuration:join}})));
  // Each join carries one drawn thing. The sound is the recording of that thing, and its loudest instant is the middle of the join.
  const heard={fade:['foam','The wave runs up the sand',{gain:-3,from:.5,seconds:1.5}],dissolve:['bell','The clapper hits the bell',{gain:2}],fadeblack:['crumple','Two hands crush a sheet of paper'],fadewhite:['camera','The camera takes a photo',{gain:4}],wipeleft:['map','Two hands unfold a map'],wiperight:['page','A page turns in the book',{gain:2}],
   wipeup:['page-large','A newspaper page is lifted',{gain:1}],wipedown:['splash-big','The stone falls into the water'],slideleft:['car-door-open','The door of the van slides open'],slideright:['car-door-close','The door of the van slides shut'],slideup:['wings','The pigeon takes off',{gain:1}],slidedown:['knife-1','The knife cuts on the board',{gain:2}],
   smoothleft:['flag','The flag beats in the wind',{gain:1}],smoothright:['whistling-wind','Wind blows around the chimney',{gain:-1}],smoothup:['bubbles','Bubbles rise from the fish',{seconds:.55}],smoothdown:['soda','Sparkling water fills the glass',{from:.67,seconds:1.1}],circleopen:['splash-small','The pebble drops into the pond',{gain:3}],circleclose:['pop-1','The bubble bursts on the pin',{gain:4}],
   radial:['winding-2','The key of the music box turns'],zoomin:['owl','The owl calls',{gain:2,from:.3,seconds:1.1}],hblur:['steps-leaves','The boot lands on dry leaves',{from:.41,seconds:1}],pixelize:['rip','Two hands tear the paper']};
  sounds(p,names.flatMap((n,i)=>{const at=(i+1)*step+join/2,[name,cue,more]=heard[n];
   return n==='slidedown'?[[name,at,cue,more],['knife-2',at+.3,'The knife cuts a second slice',{gain:2}]]:[[name,at,cue,more]]}));
  return p;
 },
 async sons(dir,source,size){
  const p=project(dir,source,size);p.clips([{id:'one',start:0,end:p.duration}]);
  sounds(p,score.map(([kind,name,at,gain=0])=>[name,at,'The picture of the '+kind+' moves with this recording',{gain,start:true,...(kind==='birds'?{seconds:1.85}:{})}])); // The birds stop when the owl appears.
  return p;
 },
 async luz(dir,source,size){
  const p=project(dir,source,size);p.clips([{id:'one',start:0,end:p.duration}]);
  // The tree makes every sound of the year. Birds cross the finished flower.
  sounds(p,[['gale',0,'The storm bends the bare tree',{gain:-2,start:true,seconds:3.3}],['birds-day',3.1,'Birds sing in the new leaves',{gain:3,start:true,seconds:2}],['summer',4.75,'Cicadas on the trunk in the heat',{gain:-3,start:true,seconds:1.5}],
   ['trees',6.3,'The wind takes the leaves',{gain:2,start:true,seconds:1.9}],['rain',8,'Rain falls on the bare tree',{gain:-1,start:true,seconds:1.7}],['birds-many',11,'Birds cross the flower of the year',{gain:2,start:true,seconds:2.9}]]);
  return p;
 },
 async legendas(dir,source,size){
  // Four lines, one day. Each part of the day speaks in another caption style.
  const said=[['classic',.7,'The sea was awake before you.'],['karaoke',4.7,'At noon it only wants to shine.'],['pill',8.9,'Then the light takes its time.'],['pop',13,'And the dark keeps the waves.']];
  const list=said.flatMap(([,at,line])=>{let t=at;return line.split(' ').map(text=>{const start=t,end=t+.16+text.length*.045;t=end+.05;return {text,start:+start.toFixed(3),end:+end.toFixed(3)}})});
  const words=path.join(path.dirname(dir),'words.json');fs.writeFileSync(words,JSON.stringify({language:'en',words:list}));
  const p=project(dir,source,size,{words,silent:false}),cuts=[0,4.2,8.2,12.4,16];
  p.clips(said.map(([style],i)=>({id:style,start:cuts[i],end:cuts[i+1]})));
  p.ops([{op:'style',fields:{captions:true,ink:'#ffffff',accent:'#ffd84a',paper:'#0b2233',captionFont:'Hanken Grotesk'}},...said.map(([style],i)=>({op:'set',id:style,fields:{captionStyle:style,tint:['#fff3dd','#ffd84a','#ff9a5c','#9ec5ff'][i]}}))]);
  sounds(p,[['sea-dawn',0,'Terns fly over the sea at dawn',{gain:2,start:true}],['sea-night',4.2,'Small waves at noon',{gain:2,start:true}],['sea-sunset',7.7,'Waves come in under the low sun',{gain:1,start:true}],['foam',12.5,'A wave breaks in the dark',{gain:-3,start:true}],['sea-night',13.6,'Slow waves under the moon',{gain:-2,start:true,seconds:2.4}]]);
  return p;
 }
};

const spec=studies[name];
if(!spec){console.error('Choose a study: '+Object.keys(studies).join(', '));process.exit(1)}
// One folder per film. Running the study again changes the same project.
const dir=path.join(root,'work','films',name),home=path.join(dir,name),footage=path.join(dir,'footage.mp4'),stamp=path.join(dir,'drawing.txt');fs.mkdirSync(dir,{recursive:true});
const fonts=Object.entries({serif1:'bacasimeantique',sans:'hankengrotesk',mono:'azeretmono',big:'bigshoulders'}).map(([k,f])=>[k,fs.readFileSync(path.join(root,'typefaces',f+'.ttf')).toString('base64')]);
const total=Math.round(spec.seconds*fps),drawn=createHash('sha256').update(setup.toString()+JSON.stringify([{...spec,web:null},names,shot,join,name])).digest('hex');
async function draw(){
 const proof=mode==='proof',folder=fs.mkdtempSync(path.join(dir,proof?'proof-':'frames-')),browser=await playwright().launch({executablePath:chrome});
 try{
  const list=proof?(process.argv[4]?process.argv[4].split(',').map(x=>Math.round(x*fps)):Array.from({length:24},(_,i)=>Math.round((i+.5)*total/24))):Array.from({length:total},(_,i)=>i),pages=4;
  await Promise.all(Array.from({length:pages},async(_,w)=>{
   const page=await browser.newPage();await page.evaluate(setup,{fonts,data:spec.data,names,shot,join});
   for(let n=w;n<list.length;n+=pages)fs.writeFileSync(path.join(folder,String(n).padStart(4,'0')+'.jpg'),Buffer.from(await page.evaluate(([s,t])=>window.frame(s,t),[name,list[n]/fps]),'base64'));
  }));
 }finally{await browser.close()}
 if(proof)return console.log(folder);
 video(['-framerate',fps,'-i','%04d.jpg','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf',12,'-preset','fast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac',footage],folder);
 fs.rmSync(folder,{recursive:true,force:true});fs.writeFileSync(stamp,drawn);
}
if(mode==='proof')await draw();
else if(mode==='export'){
 // Exporting is a separate step, for the version you have already played in the timeline.
 if(process.argv[4]!=='approved'){console.error('Play it first: nooncut serve '+home+' --open\nThen run: node examples/studies.mjs '+name+' export approved');process.exit(1)}
 approve(open(home),'all',open(home).edit.revision);
 const result=await render(open(home)),film=path.join(dir,name+'.mp4'),[width,crf]=spec.web;
 video(['-i',result.file,'-vf','setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709,scale='+width+':-2:flags=lanczos','-c:v','libx264','-crf',crf,'-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',film]);
 console.log(film+' · '+Number(media(film).format.duration).toFixed(2)+' s');
}else{
 if(!fs.existsSync(footage)||!fs.existsSync(stamp)||fs.readFileSync(stamp,'utf8')!==drawn)await draw();
 await edits[name](home,footage,spec);
 console.log('nooncut serve "'+home+'" --open');
}
