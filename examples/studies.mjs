// Five short studies. Each one draws its own footage, then Lume edits it: cuts, joins, captions and sound.
// Run from a Lume source checkout with the shared runtime installed.
//   node examples/studies.mjs metamorfose          render one study
//   node examples/studies.mjs metamorfose proof    draw sample frames only
// Studies: metamorfose, passagens, sons, luz, legendas
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {playwright,chrome,video,init,open,update,approve,transitions,media} from '../core.mjs';
import {apply} from '../agent.mjs';
import {render} from '../render.mjs';
import {sfx,synth} from '../sfx.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),fps=30;
const [name,mode]=process.argv.slice(2);
const names=transitions.filter(t=>t!=='none');
const shot=1.4,join=.5,step=shot-join;

// The score of the sound study. Each entry is [effect, start in seconds, length, seed].
const score=[
 ['tick',.6,,1],['tick',.85,,2],['tick',1.1,,3],['tick',1.35,,4],['click',1.9,,1],['click',2.3,,2],['pop',2.9,,1],['pop',3.2,,2],['pop',3.5,,3],
 ['whoosh',4.2,.9,1],['riser',5.6,1.9,1],['impact',7.5,1.4,1],['shimmer',9.2,1.9,1],['reverse',11.3,1.3,1],['sub',12.6,1.8,1],['swell',14.5,3.2,1]
];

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
 metamorfose:{width:1080,height:1080,seconds:10},
 passagens:{width:1920,height:1080,seconds:(names.length+1)*shot},
 sons:{width:1920,height:1080,seconds:18.4,data:{score:score.map(([kind,at,seconds,seed])=>{
  const s=synth(kind,{seconds,seed}),bins=Math.max(3,Math.round(s.seconds*60)),size=s.frames/bins;
  return {kind,at,seconds:s.seconds,peaks:Array.from({length:bins},(_,i)=>{
   let top=0;for(let k=Math.floor(i*size);k<Math.floor((i+1)*size);k++)top=Math.max(top,Math.abs(s.channels[0][k]),Math.abs(s.channels[1][k]));return top;
  })};
 })}},
 luz:{width:1080,height:1920,seconds:14,data:{days:Array.from({length:365},(_,i)=>sun(i))}},
 legendas:{width:1080,height:1920,seconds:5.5,variants:['classic','karaoke','pill','pop']}
};

// ---------- Drawing. Runs inside the page, one call per frame. ----------
async function setup({fonts,data,names,shot,join}){
 for(const [family,src] of fonts){const f=new FontFace(family,'url(data:font/ttf;base64,'+src+')');document.fonts.add(f);await f.load()}
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),tau=Math.PI*2;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},out=x=>1-(1-clamp(x))**4;
 const back=x=>{x=clamp(x);return 1+2.4*(x-1)**3+1.4*(x-1)**2};
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join()+')'};
 const text=(s,x,y,font,size,color,{align='left',weight=400,spacing=0}={})=>{g.font=weight+' '+size+'px "'+font+'"';g.letterSpacing=spacing+'px';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)};
 const disc=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,Math.max(0,r),0,tau);g.fill()};
 const line=(points,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.lineCap=g.lineJoin='round';g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.stroke()};

 // 07 One outline, five things. Every shape is resampled to the same number of points and the points are paired by distance.
 // Two circles make the crescent. The path starts at the upper tip and runs along the outside first.
 const moon={x:24,y:4,r:258},bite={x:134,y:-34,r:206};
 const tips=(()=>{const dx=bite.x-moon.x,dy=bite.y-moon.y,d=Math.hypot(dx,dy),a=(d*d+moon.r**2-bite.r**2)/(2*d),h=Math.sqrt(moon.r**2-a*a);return [[1,-1],[-1,1]].map(([p,q])=>[moon.x+a*dx/d+p*h*dy/d,moon.y+a*dy/d+q*h*dx/d])})().sort((a,b)=>a[1]-b[1]);
 const crescent=()=>'M'+tips[0]+'A258 258 0 1 0 '+tips[1]+'A206 206 0 1 1 '+tips[0]+'Z';
 const count=480,shapes=[
  {word:'sol',bg:'#f4572e',fill:'#ffcf3f',ink:'#fff1cf',d:'M0-235C130-235 235-130 235 0C235 130 130 235 0 235C-130 235-235 130-235 0C-235-130-130-235 0-235Z'},
  {word:'limão',bg:'#0f6b52',fill:'#ffdf3a',ink:'#fdf3cf',d:'M-322 18C-300-20-272-34-246-62C-180-170-80-212 20-206C130-200 210-130 256-54C284-40 306-26 318-2C306 26 282 38 256 56C206 148 120 206 10 206C-100 206-196 160-250 62C-276 46-300 40-322 18Z'},
  {word:'peixe',bg:'#1239c4',fill:'#ff7d4d',ink:'#ffe9cf',d:'M-330 8C-270-96-150-168-10-158C90-150 158-96 206-36C250-84 300-132 356-150C330-90 318-40 318 6C318 54 332 104 358 160C300 142 250 96 206 50C156 112 84 164-14 168C-150 174-270 108-330 8Z'},
  {word:'folha',bg:'#f3e3c3',fill:'#1f7a4d',ink:'#15402c',d:'M-318 196C-300 168-272 146-246 126C-268 0-214-130-92-196C32-262 190-254 318-232C312-96 268 74 150 158C34 240-118 226-214 158C-240 178-266 200-290 222C-304 226-322 212-318 196Z'},
  {word:'lua',bg:'#14142e',fill:'#f8ecd2',ink:'#f8ecd2',d:crescent()}
 ];
 for(const s of shapes){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',s.d);const length=p.getTotalLength();
  s.points=Array.from({length:count},(_,i)=>{const q=p.getPointAtLength(length*i/count);return [q.x,q.y]});
  s.path=new Path2D(s.d);
 }
 const pair=(a,b)=>{let best=Infinity,shift=0;for(let k=0;k<count;k+=4){let sum=0;for(let i=0;i<count;i+=8){const p=a[i],q=b[(i+k)%count];sum+=(p[0]-q[0])**2+(p[1]-q[1])**2}if(sum<best){best=sum;shift=k}}return b.map((_,i)=>b[(i+shift)%count])};
 shapes.forEach((s,i)=>s.next=pair(s.points,shapes[(i+1)%5].points));
 // The moon fills out from its tips: the outside keeps its side of the sun and the inside swings across.
 {const p=shapes[4].points,near=([x,y])=>p.reduce((b,q,i)=>Math.hypot(q[0]-x,q[1]-y)<Math.hypot(p[b][0]-x,p[b][1]-y)?i:b,0),end=near(tips[1]);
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
 function metamorfose(t){
  const phase=(t/2)%5,i=Math.floor(phase),q=(phase-i)*2,a=shapes[i],b=shapes[(i+1)%5];
  const m=smooth((q-1.2)/.8),settle=q<.5&&1-Math.exp(-q*9)*Math.cos(q*22)*.055||1,dip=1-.07*Math.sin(Math.PI*clamp((q-1.05)/.3));
  c.width!==1080&&(c.width=c.height=1080);
  g.fillStyle=mix(a.bg,b.bg,m);g.fillRect(0,0,1080,1080);
  const show=(s,k,clock,index)=>k>.002&&details[index](k,clock,s);
  const enter=t<2&&i===0?1:back((q+.02)/.42),leave=1-smooth((q-1.02)/.26),k=clamp(Math.min(enter,1.15))*leave;
  g.save();g.translate(540,452+7*Math.sin(t*tau/5));g.rotate(.10*Math.sin(Math.PI*m));g.scale((q<.5?settle:1)*(2-dip),(q<.5?2-settle:1)*dip);
  if(i===0||i===4)show(a,k,t,i);
  g.fillStyle=mix(a.fill,b.fill,m);g.beginPath();a.points.forEach((p,n)=>g.lineTo(p[0]+(a.next[n][0]-p[0])*m,p[1]+(a.next[n][1]-p[1])*m));g.closePath();g.fill();
  if(i>0)show(a,k,t,i);
  g.restore();
  const word=(s,v,y)=>{g.save();g.globalAlpha=v;text(s.word,540,y,'serif1',150,s.ink,{align:'center',spacing:-3});g.restore()};
  const gone=smooth((q-1.05)/.4),come=smooth((q-1.5)/.5);
  word(a,1-gone,946-46*gone);word(b,come,946+40*(1-come));
  for(let n=0;n<5;n++)disc(460+n*40,1036,n===(m>.5?(i+1)%5:i)?7:3.5,mix(a.ink,b.ink,m));
 }

 // 08 One plate per join. The plate is ours. The join between plates is made by Lume.
 const schemes=[['#f2ead8','#1b1b1b','#e8442a'],['#1746d1','#f4efe2','#ffb400'],['#ffb400','#161616','#f4efe2'],['#0d5c4a','#f2ead8','#ff8f6b'],['#e8442a','#fbf1dd','#1b1b1b'],['#1a1a22','#f2ead8','#8fb8ff'],['#f3b8c4','#26203b','#e8442a']];
 const meaning={fade:'a breath',dissolve:'time passes',fadeblack:'a chapter ends',fadewhite:'a memory',wipeleft:'this replaces that',wiperight:'and back again',wipeup:'lift the page',wipedown:'lower the curtain',slideleft:'next door',slideright:'the way back',slideup:'one floor up',slidedown:'one floor down',smoothleft:'drift on',smoothright:'drift back',smoothup:'rise',smoothdown:'sink',circleopen:'a world opens',circleclose:'look here',radial:'time turns',zoomin:'we go inside',hblur:'out of focus',pixelize:'breaking up'};
 const motifs=[
  (u,a,b)=>{for(let i=9;i>0;i--)disc(540,540,i*84+84*(u%1),i%2?a:b)},
  (u,a,b)=>{g.fillStyle=a;for(let i=-3;i<16;i++){g.save();g.translate(540,540);g.rotate(-Math.PI/4);g.fillRect(-900+(i+u)*150,-900,75,1800);g.restore()}},
  (u,a,b)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.save();g.translate(x*270+135,y*270+135);g.rotate(Math.PI/2*((x*3+y*5)%4+smooth(clamp(u*1.4-(x+y)*.07))));g.fillStyle=(x+y)%2?a:b;g.beginPath();g.moveTo(-135,-135);g.arc(-135,-135,270,0,Math.PI/2);g.fill();g.restore()}},
  (u,a,b)=>{for(let y=0;y<13;y++){g.strokeStyle=y%3===1?b:a;g.lineWidth=34;g.beginPath();for(let x=-40;x<=1120;x+=20)g.lineTo(x,y*92+36*Math.sin(x/108+u*3+y*.35));g.stroke()}},
  (u,a,b)=>{for(let y=0;y<9;y++)for(let x=0;x<9;x++)disc(60+x*120,60+y*120,14+38*(.5+.5*Math.sin(u*4-Math.hypot(x-4,y-4)*.95)),(x+y)%5?a:b)},
  (u,a,b)=>{g.save();g.translate(540,540);for(let i=0;i<18;i++){g.rotate(tau/18);g.fillStyle=i%3?a:b;g.save();g.rotate(u*.5);g.beginPath();g.moveTo(0,0);g.lineTo(820,-72);g.lineTo(820,72);g.fill();g.restore()}disc(0,0,128,b);g.restore()}
 ];
 function passagens(t){
  if(c.width!==1920){c.width=1920;c.height=1080}
  const i=Math.min(names.length,Math.floor(t/shot+1e-6)),q=t-i*shot,[bg,ink,pop]=schemes[i%7];
  g.fillStyle=bg;g.fillRect(0,0,1920,1080);
  g.save();g.beginPath();g.rect(840,0,1080,1080);g.clip();g.translate(840,0);g.fillStyle=ink;motifs[(i*5+2)%6](.1+q*.72,ink,pop);g.restore();
  const title=i?names[i-1]:'22 joins',size=Math.min(430,(g.letterSpacing='0px',g.font='900 100px "big"',690)/g.measureText(title).width*100);
  text(title,70,610,'big',size,ink,{weight:900,spacing:-2});
  text(i?meaning[names[i-1]]:'one film',76,742,'sans',52,ink);
  text(i?String(i).padStart(2,'0'):'00',72,122,'mono',34,ink);text('/ '+names.length,126,122,'mono',34,pop===bg?ink:pop);
  g.fillStyle=ink;g.fillRect(74,980,680,3);g.fillStyle=pop;g.fillRect(74,974,680*i/names.length,15);
 }

 // 09 The bars are the real samples. Ink turns red as the playhead passes.
 function sons(t){
  if(c.width!==1920){c.width=1920;c.height=1080}
  const scale=330,head=720,x=time=>head+(time-t)*scale,ink='#1c1a17',red='#e0371b';
  g.fillStyle='#efe6d3';g.fillRect(0,0,1920,1080);
  g.fillStyle='#1c1a1722';for(let n=-2;n<3;n++)g.fillRect(0,600+n*92,1920,2);
  for(let s=Math.floor(t-3);s<t+5;s++)if(s>=0&&s<=18){g.fillStyle=ink;g.fillRect(x(s),900,2,24);text(String(s).padStart(2,'0'),x(s)+12,924,'mono',24,ink)}
  let seen='';
  for(const s of data.score){
   const w=s.seconds*scale/s.peaks.length,first=s.kind!==seen;seen=s.kind;
   if(x(s.at+s.seconds)<-900||x(s.at)>2000)continue;
   const top=Math.max(...s.peaks);
   s.peaks.forEach((p,n)=>{const at=s.at+(n+.5)*s.seconds/s.peaks.length,px=x(at),h=Math.max(3,(p/top)**.62*225);
    if(px<-10||px>1930)return;const age=t-at,hot=age>=0?Math.exp(-age*3.2):0;
    g.fillStyle=age>=0?mix(ink,red,Math.min(1,.0+hot)):'#1c1a1766';const grow=1+.16*hot;g.fillRect(px-Math.max(2,w*.34),600-h*grow,Math.max(4,w*.68),h*2*grow)});
   if(first){const on=t>=s.at-.02;text(s.kind,x(s.at),270,'serif1',128,on?ink:'#1c1a1766',{spacing:-3})}
  }
  g.fillStyle=red;g.fillRect(head-2,318,4,606);disc(head,318,11,red);
  text('Ten sounds',74,106,'serif1',54,ink,{spacing:-1});text('synthesised by lume sfx',1846,102,'mono',26,ink,{align:'right'});
 }

 // 10 One ray per day, from sunrise to sunset. Midnight is at the centre and at the rim.
 const months=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const clock=h=>{const m=Math.round(h*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
 function luz(t){
  if(c.width!==1080||c.height!==1920){c.width=1080;c.height=1920}
  const sky=g.createLinearGradient(0,0,0,1920);sky.addColorStop(0,'#0b1026');sky.addColorStop(1,'#1a1733');g.fillStyle=sky;g.fillRect(0,0,1080,1920);
  const p=clamp((t-.7)/10.3),today=Math.min(364,Math.floor(365*(p<.5?2*p*p*.9+.1*p:1-(2*(1-p)**2*.9+.1*(1-p))))),d=data.days[today],done=out((t-11)/1.4),old=1-smooth((t-11)/.35),come=smooth((t-11.4)/.6);
  const cx=540,cy=900,r=h=>120+h/24*355,ang=n=>n/365*tau-Math.PI/2;
  const halo=g.createRadialGradient(cx,cy,60,cx,cy,620);halo.addColorStop(0,'rgba(255,170,80,'+(.05+.2*(d.length-9)/6)+')');halo.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=halo;g.fillRect(0,200,1080,1400);
  for(const h of [0,6,12,18,24]){g.strokeStyle='#f6e6c81f';g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,r(h),0,tau);g.stroke()}
  months.forEach((m,n)=>{const a=ang(n*365/12+15),on=n<=d.month&&t>.7;text(m.slice(0,1).toUpperCase(),cx+Math.cos(a)*505,cy+Math.sin(a)*505+12,'mono',34,on?'#ffe2ac':'#f6e6c855',{align:'center'})});
  for(let n=0;n<=today&&t>.7;n++){
   const q=data.days[n],a=ang(n+.5),age=(today-n)/16,len=(q.length-9.4)/5.5,fresh=Math.max(0,1-age)*(1-done);
   line([[cx+Math.cos(a)*r(q.rise),cy+Math.sin(a)*r(q.rise)],[cx+Math.cos(a)*r(q.set),cy+Math.sin(a)*r(q.set)]],fresh>0?mix(len>.5?'#ffd27a':'#f08a4b','#ffffff',fresh*.8):mix('#d9583a','#ffd98a',clamp(len)),2.7+fresh*2.2);
  }
  if(t>.7&&done<1){const a=ang(today+.5);g.globalAlpha=1-done;disc(cx+Math.cos(a)*r(d.set),cy+Math.sin(a)*r(d.set),10,'#fff4d8');disc(cx+Math.cos(a)*r(d.rise),cy+Math.sin(a)*r(d.rise),7,'#ffb37a');g.globalAlpha=1}
  text('Luz de Lisboa',540,262,'serif1',132,'#fdf1d8',{align:'center',spacing:-3});
  const big=(h,y,a)=>{g.globalAlpha=a;const total=Math.round(h*60);text(Math.floor(total/60)+' h '+String(total%60).padStart(2,'0'),540,y,'serif1',148,'#fdf1d8',{align:'center',spacing:-2});g.globalAlpha=1};
  big(d.length,1610,old);
  g.globalAlpha=old;text(d.date+' de '+months[d.month],540,1700,'sans',42,'#ffd98a',{align:'center'});
  text(clock(d.rise)+'   →   '+clock(d.set),540,1766,'mono',32,'#f6e6c8b0',{align:'center'});g.globalAlpha=1;
  if(come>0){const longest=data.days.reduce((a,b)=>b.length>a.length?b:a),shortest=data.days.reduce((a,b)=>b.length<a.length?b:a),year=Math.round(data.days.reduce((a,b)=>a+b.length,0));
   big((longest.length-shortest.length),1610+30*(1-come),come);g.globalAlpha=come;text('entre o dia mais curto e o mais longo',540,1700,'sans',42,'#ffd98a',{align:'center'});text(year.toLocaleString('pt-PT').replace(/\D/,' ')+' horas de dia num ano',540,1766,'mono',30,'#f6e6c8b0',{align:'center'});g.globalAlpha=1}
 }

 // 11 The same sea at four hours, composed for a close-up of a vertical frame. The captions are not drawn here: Lume burns them in.
 const hours={classic:['#f5b49a','#f9ddc0','#39606e','#fff3dd','07:10'],karaoke:['#4fa3d1','#cfe9ee','#0d5f7d','#ffffff','13:00'],pill:['#4a2a5e','#f2784b','#2b1f46','#ffd9a0','20:45'],pop:['#070b1d','#1c2a52','#091128','#e9efff','02:30']};
 function legendas(t,style){
  if(c.width!==1080||c.height!==1920){c.width=1080;c.height=1920}
  const [high,low,sea,glow,hour]=hours[style],horizon=880,sx=540,sy={classic:850,karaoke:765,pill:838,pop:775}[style]+t*(style==='pill'?9:-5),sr={classic:104,karaoke:52,pill:108,pop:50}[style];
  const sky=g.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,high);sky.addColorStop(1,low);g.fillStyle=sky;g.fillRect(0,0,1080,horizon);
  if(style==='pop')for(let i=0;i<70;i++){g.globalAlpha=.35+.5*Math.abs(Math.sin(t*1.4+i));disc((i*277)%1080,(i*431)%820,1.6+i%3,glow)}g.globalAlpha=1;
  const halo=g.createRadialGradient(sx,sy,sr*.7,sx,sy,sr*4.2);halo.addColorStop(0,glow+'99');halo.addColorStop(1,glow+'00');g.fillStyle=halo;g.fillRect(0,0,1080,horizon);disc(sx,sy,sr,glow);
  g.fillStyle=sea;g.fillRect(0,horizon,1080,1040);
  for(let i=0;i<46;i++){
   const z=i/45,y=horizon+6+z**1.7*1030,amp=2+z*17;
   g.strokeStyle=mix(low,sea,clamp(.35+z*.55));g.lineWidth=1.5+z*6;g.globalAlpha=.55;g.beginPath();for(let x=-20;x<=1100;x+=14)g.lineTo(x,y+amp*Math.sin(x/(46+z*150)+t*(1.1+z*.5)+i*1.9));g.stroke();
   g.globalAlpha=.85*(1-z*.72)*(1-.85*smooth(1-Math.abs(y-1480)/150));g.strokeStyle=glow;g.lineWidth=2+z*9;g.lineCap='round';const wide=sr*(.5+z*1.5);
   for(let n=0;n<3;n++){const w=wide*(.2+.55*Math.abs(Math.sin(i*3.7+n*2.1+t*.9))),x=sx+Math.sin(i*5.3+n*2.4+t*1.2)*wide*.62;g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x+w/2,y);g.stroke()}
  }
  g.globalAlpha=1;text(style,312,746,'mono',24,style==='classic'||style==='karaoke'?'#14323d':'#fff3dd');text(hour,768,746,'mono',24,style==='classic'||style==='karaoke'?'#14323d':'#fff3dd',{align:'right'});
 }
 const draw={metamorfose,passagens,sons,luz,legendas};
 window.frame=(study,t,variant)=>{draw[study](t,variant);return c.toDataURL('image/jpeg',.96).split(',')[1]};
}

// ---------- Editing. Everything from here on is a normal Lume project. ----------
function project(dir,source,{width,height},opt={}){
 init(dir,source,{fps,size:width+'x'+height,silent:true,...opt});
 const p=open(dir);
 return {dir,clips:clips=>update(open(dir),{...open(dir).edit,clips}),
  ops:operations=>apply(open(dir),{revision:open(dir).edit.revision,operations},false),duration:p.cfg.duration};
}
// Sounds are placed by their peak, so the moment you hear lands on the moment you see.
function sounds(p,list){
 const ops=list.map(([kind,moment,gainDb=-4,seconds,seed=1],i)=>{
  const file=kind+'-'+i+'.wav',made=sfx(kind,{output:path.join(p.dir,'references',file),...(seconds?{seconds}:{}),seed});
  return {op:'audio',id:'s'+i,asset:file,at:Math.max(0,Math.round((moment-made.peakAt)*1000)/1000),gainDb};
 });
 p.ops([...ops,{op:'mix',fields:{voice:'original',lufs:null}}]);
}
async function finish(p){
 approve(open(p.dir),'all',open(p.dir).edit.revision);
 const result=await render(open(p.dir));
 return path.resolve(p.dir,'exports',path.basename(result.file));
}
const edits={
 async metamorfose(dir,source,size){
  const p=project(dir,source,size);p.clips([{id:'one',start:0,end:p.duration}]);
  sounds(p,[['shimmer',.25,-2],...[0,1,2,3,4].flatMap(i=>[['whoosh',i*2+1.6,0,.8,i+1],...(i<4?[['pop',i*2+2.05,0,,i+1]]:[])]),['shimmer',8.1,-1,1.6,3]]);
  return finish(p);
 },
 async passagens(dir,source,size){
  const p=project(dir,source,size);
  p.clips(Array.from({length:names.length+1},(_,i)=>({id:'p'+String(i).padStart(2,'0'),start:Math.round(i*shot*1000)/1000,end:Math.round((i+1)*shot*1000)/1000})));
  p.ops(names.map((transition,i)=>({op:'set',id:'p'+String(i+1).padStart(2,'0'),fields:{transition,transitionDuration:join}})));
  sounds(p,names.flatMap((n,i)=>{const at=(i+1)*step+join/2;return /^(fade|dissolve|hblur)/.test(n)?[['reverse',at+.1,-2,.7,i+1]]:/^circle|radial/.test(n)?[['shimmer',at-.1,-1,1,i+1]]:n==='pixelize'?[0,1,2,3].map(k=>['tick',at-.15+k*.08,2,,k+9]):[['whoosh',at,0,.55,i+1]]}));
  return finish(p);
 },
 async sons(dir,source,size){
  const p=project(dir,source,size);p.clips([{id:'one',start:0,end:p.duration}]);
  const quiet={riser:-5,impact:-3,sub:-3,whoosh:-3,swell:0,shimmer:-1};
  sounds(p,score.map(([kind,at,seconds,seed])=>[kind,at+synth(kind,{seconds,seed}).peakAt,quiet[kind]??-2,seconds,seed]));
  return finish(p);
 },
 async luz(dir,source,size){
  const p=project(dir,source,size);p.clips([{id:'one',start:0,end:p.duration}]);
  sounds(p,[['swell',4,-3,8,2],['swell',9.3,-4,6,4],['shimmer',5.7,-10,2.4,2],['sub',11.05,-9],['shimmer',11.2,-7,2.6,5]]);
  return finish(p);
 },
 async legendas(dir,source,size,style){
  const spoken=[['Some',.5,.8],['light',.8,1.25],['only',1.25,1.6],['shows',1.6,2.15],['when',2.7,2.95],['you',2.95,3.15],['slow',3.15,3.7],['down.',3.7,4.3]];
  const words=path.join(path.dirname(dir),style+'-words.json');fs.writeFileSync(words,JSON.stringify({language:'en',words:spoken.map(([text,start,end])=>({text,start,end}))}));
  const p=project(dir,source,size,{words,silent:false});p.clips([{id:'one',start:0,end:p.duration}]);
  const look={classic:{ink:'#fff8ea',accent:'#fff8ea',paper:'#173641',captionFont:'Literata'},karaoke:{ink:'#ffffff',accent:'#ffd84a',paper:'#06384b',captionFont:'Hanken Grotesk'},pill:{ink:'#ffe9d0',accent:'#ff9a5c',paper:'#2a1738',captionFont:'Onest'},pop:{ink:'#ffffff',accent:'#9ec5ff',paper:'#050814',captionFont:'Gabarito'}}[style];
  p.ops([{op:'style',fields:{...look,captionStyle:style}},{op:'mix',fields:{voice:'original',lufs:null}}]);
  return finish(p);
 }
};

const spec=studies[name];
if(!spec){console.error('Choose a study: '+Object.keys(studies).join(', '));process.exit(1)}
const work=path.join(root,'work');fs.mkdirSync(work,{recursive:true});
const dir=fs.mkdtempSync(path.join(work,name+'-'));
const fonts=Object.entries({serif1:'bacasimeantique',sans:'hankengrotesk',mono:'azeretmono',big:'bigshoulders'}).map(([k,f])=>[k,fs.readFileSync(path.join(root,'typefaces',f+'.ttf')).toString('base64')]);
const browser=await playwright().launch({executablePath:chrome});
const sources=[];
try{
 const page=await browser.newPage();await page.evaluate(setup,{fonts,data:spec.data,names,shot,join});
 const total=Math.round(spec.seconds*fps);
 for(const variant of spec.variants||['film']){
  const folder=path.join(dir,'frames-'+variant);fs.mkdirSync(folder);
  const list=mode==='proof'?Array.from({length:12},(_,i)=>Math.round((i+.5)*total/12)):Array.from({length:total},(_,i)=>i);
  for(const [n,i] of list.entries())fs.writeFileSync(path.join(folder,String(n).padStart(4,'0')+'.jpg'),Buffer.from(await page.evaluate(([s,t,v])=>window.frame(s,t,v),[name,i/fps,variant]),'base64'));
  const file=path.join(dir,variant+'.mp4');sources.push([variant,file]);
  if(mode!=='proof')video(['-framerate',fps,'-i','%04d.jpg','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf',12,'-preset','fast','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac',file],folder);
 }
}finally{await browser.close()}
if(mode!=='proof'){
 const made=[];
 for(const [variant,file] of sources)made.push(await edits[name](path.join(dir,'project-'+variant),file,spec,variant));
 const film=path.join(dir,name+'.mp4');
 if(made.length>1)video([...made.flatMap(f=>['-i',f]),'-filter_complex',made.map((_,i)=>'['+i+':v]crop=500:890:290:690,scale=480:-2:flags=lanczos[v'+i+']').join(';')+';'+made.map((_,i)=>'[v'+i+']').join('')+'hstack='+made.length+'[v]','-map','[v]','-an','-c:v','libx264','-crf',18,'-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',film]);
 else video(['-i',made[0],...(spec.width>1080?['-vf','scale=1280:-2:flags=lanczos']:[]),'-c:v','libx264','-crf',spec.width>1080?25:21,'-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',film]);
 console.log(film+' · '+Number(media(film).format.duration).toFixed(2)+' s');
}else console.log(dir);
