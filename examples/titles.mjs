import fs from 'node:fs';
import path from 'node:path';
// Run from a Nooncut source checkout with the shared runtime installed.
// node examples/titles.mjs proof produces sample frames. Omit proof to render both complete films.
import {fileURLToPath} from 'node:url';
import {playwright,chrome,video} from '../core.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const work=path.join(root,'work');fs.mkdirSync(work,{recursive:true});
const dir=fs.mkdtempSync(path.join(work,'titles-'));console.log(dir);
const fonts=['bacasimeantique','hankengrotesk','azeretmono','bigshoulders','splinesans'].map(n=>fs.readFileSync(path.join(root,'typefaces',n+'.ttf')).toString('base64'));
const browser=await playwright().launch({executablePath:chrome});
try{
const page=await browser.newPage();
await page.evaluate(async fonts=>{
 for(const [i,src] of fonts.entries()){
  const type=new FontFace('font'+i,'url(data:font/ttf;base64,'+src+')');document.fonts.add(type);await type.load();
 }
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});
 const tau=Math.PI*2,cos=Math.cos,sin=Math.sin;
 const text=(s,x,y,i,size,color,spacing=0,align='center',bold='normal')=>{
  g.font=bold+' '+size+'px font'+i;g.letterSpacing=spacing+'px';g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);
 };
 const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
 const sand='#ffe8c4',cream='#fff9ea';
 function hero(t){
  const a=t*tau;
  g.fillStyle='#0a0b0f';g.fillRect(0,0,1800,610);
  function halo(x,y,r,clr){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,clr);gr.addColorStop(1,'#00000000');g.fillStyle=gr;g.fillRect(0,0,1800,610)}
  halo(340+130*cos(a),220,710,'#7e361870');halo(1540+180*sin(a),420,620,'#dc522f44');
  g.globalCompositeOperation='lighter';
  for(let p=0;p<2;p++){
   for(let i=0;i<102;i++){
    const f=i/101,offset=f-.5;
    const phase=a+(p?2.8:0),height=(p?1:-1);
    const y=(x)=>{
     const u=x/1800,center=sin(3.14159*u)**4;
     return 304+height*((90+138*center)+121*sin(6.1*u-.56+phase)+75*cos(10*u-1.9*offset-phase))+
        offset*(174+65*sin(6*u+phase*2)+118*cos(9*u+phase)) +40*sin(8*u+phase+offset*2);
    };
    const alpha=.16+.57*Math.pow(Math.abs(sin(f*3.14+.75+a)),11);
    g.beginPath();for(let x=-4;x<=1806;x+=6)g.lineTo(x,y(x));
    g.strokeStyle='rgba('+(p?'246,105,53,':'255,174,98,')+alpha+')';g.lineWidth=.85;g.stroke();
    if(i%7===1){const pos=(i*.61803399+t*(p?1:-1)+10)%1;disc(pos*1800,y(pos*1800),1.6,sand)}
   }
  }
  g.globalCompositeOperation='source-over';
  g.save();g.translate(900,305);g.scale(1.6,1);g.translate(-900,-305);halo(900,305,510,'#09090dfd');halo(900,305,368,'#09090dea');g.restore();
  const c=cream;
  text('Nooncut',893,389,0,312,c,-17);
  text('V I D E O   E D I T O R',903,465,2,23,sand,6);
  g.save();g.translate(894,114);g.rotate(.08*sin(a));g.strokeStyle=sand;g.lineWidth=2.5;
  g.beginPath();g.arc(0,0,28,0,tau);g.stroke();g.fillStyle=sand;g.beginPath();g.arc(0,0,28,1.47,4.86);g.bezierCurveTo(-14,-16,-14,16,3,28);g.fill();
  g.beginPath();g.moveTo(-22,20);g.lineTo(22,-20);g.stroke();g.restore();
  for(const [x,y,l,r] of [[46,42,1,1],[1754,42,-1,1],[46,568,1,-1],[1754,568,-1,-1]]){
   g.strokeStyle='#fae5c78c';g.lineWidth=1.5;g.beginPath();g.moveTo(x+l*19,y);g.lineTo(x,y);g.lineTo(x,y+19*r);g.stroke();
  }
  for(let i=0;i<43;i++){g.fillStyle='#e6d7c488';g.fillRect(599+i*14,557,1.4,i%7===0?13:6)}
  disc(599+t*588,559,5,'#ff6530');
 }
 function poster(t){
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const phase=t*4,step=Math.floor(phase),q=phase-step;
  const blue='#162cde',tan='#fff3d2',lime='#d0fa49',red='#ff561f',night='#101010';
  const bg=[blue,red,lime,night],fg=[tan,night,blue,tan];
  g.fillStyle=bg[step];g.fillRect(0,0,1080,1080);
  g.save();g.translate(540,540);
  const star=(x,y,r,rot,n,col)=>{
   g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=col;g.beginPath();
   for(let i=0;i<2*n;i++){const k=tau*i/(2*n);g.lineTo(r*cos(k)*(i%2?.45:1),r*sin(k)*(i%2?.45:1))}
   g.closePath();g.fill();g.restore();
  };
  if(step===0){
   g.rotate(-.20+.13*ease(q));g.scale(.90+.035*ease(q),.90+.035*ease(q));star(246,-223,196,.8*q,17,lime);
   text('VIRA',-22,273,3,695,night,-16,'center','900');text('VIRA',-39,253,3,695,tan,-16,'center','900');
   disc(246,-223,60,blue);disc(246,-223,19,tan);
  }else if(step===1){
   for(let i=0;i<5;i++){g.save();g.translate(0,(-2+i)*168);g.scale(1.98,.66);
    text('VIRA',sin((q*2+i*.28)*3.14159)*41,111,3,300,i===2?tan:night,-3,'center','900');g.restore()}
  }else if(step===2){
   g.rotate(q*.58);for(let i=0;i<13;i++){g.rotate(tau/13);g.fillStyle=blue;g.beginPath();g.roundRect(-32,94,64,327,32);g.fill()}
   g.rotate(-q*.7);disc(0,0,247,night);disc(0,0,221,tan);text('VIRA',-8,63,3,190,blue,-3,'center','900');
  }else{
   for(let i=0;i<4;i++){
    const u=ease((q-i*.077)/.57);
    g.save();g.translate(i%2?179:-179,i>1?198:-191);g.rotate((1-u)*Math.PI/2);
    g.scale(1.45,1);text('VIRA'[i],-5,158,3,440,i===1?red:tan,-1,'center','900');g.restore();
   }
   star(0,0,139,q*2,13,lime);
  }
  g.restore();
  g.fillStyle=fg[step];g.fillRect(45,76,990,2);g.fillRect(45,996,990,2);
  text('ESTÚDIO   /   VIRA',46,55,2,22,fg[step],1,'left');text('NO. 0'+(step+1),1038,55,2,22,fg[step],1,'right');
  text('LISBOA',46,1043,2,22,fg[step],1,'left');text('EM MOVIMENTO',1038,1043,2,22,fg[step],1,'right');
  const k=ease((q-.76)/.24);if(k>0){g.save();g.translate(540,540);g.rotate((1-k)*1.2);g.fillStyle=bg[(step+1)%4];g.fillRect(-900,-900,1800,1800*k);g.restore()}
 }
 window.draw=(name,t)=>{
  const h=name==='nooncut';c.width=h?1800:1080;c.height=h?610:1080;
  if(h)hero(t);else poster(t);
  return c.toDataURL('image/png').split(',')[1];
 };
},fonts);
for(const name of ['nooncut','vira']){
 const folder=path.join(dir,name);fs.mkdirSync(folder,{recursive:true});
 const n=name==='nooncut'?120:144;
 for(const i of process.argv[2]==='proof'?[0,17,36,55,84,125]:Array.from({length:n},(_,i)=>i)){
  if(i>=n)continue;const data=await page.evaluate(([name,t])=>window.draw(name,t),[name,i/n]);
  fs.writeFileSync(folder+'/'+String(i).padStart(4,'0')+'.png',Buffer.from(data,'base64'));
 }
 if(process.argv[2]!=='proof')video(['-framerate',30,'-i','%04d.png','-vf','format=yuv420p','-crf',13,'-preset','medium','-c:v','libx264','-threads',5,'-movflags','+faststart','../'+name+'.mp4'],folder);
}
}finally{await browser.close()}
