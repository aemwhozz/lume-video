// Vector plates for a title sequence. Every frame is a pure function of time.
export function registerPrint(){
 window.printArtwork=(g,l,box,t,style)=>{
  const [x,y,w,h]=box,S=Math.min(w,h)/1000;
  const {paper:bg,ink:fg,accent:a}=style,b=l.secondary;
  const pi=Math.PI,tau=2*pi;
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  g.translate(x+w*.5,y+h*.5);g.scale(S,S);
  function circle(x,y,r,c,stroke=0){
   g.beginPath();g.arc(x,y,r,0,tau);
   if(stroke){g.lineWidth=stroke;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function rect(x,y,w,h,c,r=0){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
  function path(d,c,n=0){const p=new Path2D(d);if(n){g.strokeStyle=c;g.lineWidth=n;g.stroke(p)}else{g.fillStyle=c;g.fill(p)}}
  function line(x,y,z,q,c,v){g.beginPath();g.moveTo(x,y);g.lineTo(z,q);g.strokeStyle=c;g.lineWidth=v;g.stroke()}
  function clip(){g.save();g.clip()}
  const k=Math.sin(t*.93),u=Math.cos(t*.82);
  if(l.art==='art'){
   g.rotate(-.1+.035*k);
   circle(-105,-98+u*22,321,a);
   circle(-105,-98+u*22,321,b,2);
   g.save();g.rotate(-.56+.04*u);
   for(let i=-24;i<=24;i++){
    const yy=i*14,dx=Math.sqrt(342**2-yy*yy);
    line(82-dx,yy+126,82+dx,yy+126,fg,8+i/12);
   }
   g.restore();
   g.save();g.translate(76+u*36,-31+46*k);g.rotate(.55+k*.15);
   for(let n=0;n<7;n++){
    g.beginPath();g.ellipse(0,0,172+n*12,356+n*16,0,0,tau);g.lineWidth=4;g.strokeStyle=n%2?b:fg;g.stroke()
   }g.restore();
   circle(212+114*Math.sin(.9*t),-294+32*u,39,fg);
   circle(-228+30*k,215,59,b);
  }else if(l.art==='music'){
   g.rotate(.34*t);
   circle(0,0,460,fg);circle(0,0,456,'#111112');
   const grad=g.createConicGradient(0,0,0);
   for(let i=0;i<=8;i++)grad.addColorStop(i/8,i%2?'#141318':'#38383a');
   circle(0,0,444,grad);
   for(let i=168;i<444;i+=6)circle(0,0,i,i%42===0?'#030304':'#080809a0',i%42===0?5:2);
   circle(0,0,155,a);circle(0,0,126,b,2);
   g.save();g.beginPath();g.arc(0,0,126,0,tau);clip();
   for(let i=-13;i<14;i++)rect(i*10,-132,4,132+57*Math.sin(i*.48),b);
   g.restore();g.restore();
   circle(0,0,27,bg);circle(0,0,10,fg);circle(0,0,472,fg,1.5);
   g.rotate(-.34*t);
   g.save();g.translate(365,-383);g.rotate(.48+.05*k);
   line(0,0,0,421,bg,30);line(0,0,0,421,fg,15);circle(0,0,39,b);circle(0,0,16,fg);
   rect(-23,374,46,97,b,6);rect(-13,438,26,22,fg);g.restore();
  }else if(l.art==='marketing'){
   g.rotate(.02*k);
   for(let i=0;i<48;i++){
    const angle=t*.09+tau*i/48,r=415+(i%3)*27;
    line(327*Math.cos(angle),327*Math.sin(angle),r*Math.cos(angle),r*Math.sin(angle),b,9);
   }
   circle(0,0,324,b);
   g.save();g.translate(0,16*k);g.rotate(-.32);
   const loaf='M-379 61 C-358 -178 -197 -241 6 -240 C237 -240 355 -152 390 64 C383 208 176 237 -4 237 C-221 237 -384 176 -379 61Z';
   path(loaf,a);path(loaf,fg,11);
   for(let i=-2;i<=2;i++){
    g.save();g.translate(i*119,Math.abs(i)*24);
    path('M-36 -205 Q-118 -94 12 22 Q-23 -50 20 -197 Q-6 -220 -36 -205',b);
    path('M-29 -198 Q-108 -93 9 17',fg,8);g.restore();
   }
   for(let i=0;i<153;i++){
    const xx=Math.sin(i*326.21)*307,yy=46+(124-61*(xx/325)**2)*((Math.sin(i*3.86)+1)*.5);
    circle(xx,yy,1.2+i%4*.71,fg);
   }
   path('M-359 122 C-262 222 274 232 376 97',fg,9);g.restore();
   for(let i=0;i<3;i++){
    g.save();g.translate((i-1)*114,-291+13*Math.sin(t*2+i));g.scale(.72,.72);
    path('M0 0 C-68 -70 69 -87 4 -158',fg,10);g.restore();
   }
  }else if(l.art==='company'){
   g.rotate(-.12+.035*k);
   for(let i=0;i<9;i++){
    g.save();g.translate((i%3-1)*278,(Math.floor(i/3)-1)*278);
    g.rotate(Math.PI/2*(i%4)+.052*Math.sin(t*1.2+i));
    rect(-131,-131,262,262,i===4?b:a,3);
    for(let j=0;j<4;j++){
     g.rotate(pi/2);
     path('M0 0 Q-48 -84 -114 -114 Q-88 -20 0 0',fg);
     path('M-122 -52 Q-60 -31 -73 0 L-122 0Z',bg);
     path('M-54 -120 Q0 -52 54 -120',bg);
     circle(-52,-52,11,bg);
    }circle(0,0,17,bg);g.restore();
   }
  }else if(l.art==='founder'){
   g.rotate(-.067+.013*k);
   const pos=111*Math.sin(t*1.52);
   for(let i=-40;i<=40;i++){
    const dx=i*10;
    const height=10+Math.pow(.5+.5*Math.sin(i*.37),.56)*(92+74*Math.cos(.24*i)+75*Math.sin(i*5.51));
    rect(dx,-Math.abs(height),6,Math.abs(height)*2,Math.abs(dx-pos)<91?a:fg,3);
   }
   g.lineCap='round';
   line(-421,-235,421,-235,fg,2);line(-421,234,421,234,fg,2);
   for(let j=-18;j<=18;j++){
    line(j*23,-235,j*23,-235-(j%3===0?28:11),fg,2);
   }
   line(pos,-276,pos,326,a,5);circle(pos,-289,14,a);
   rect(-421,276,312+pos,67,a,7);rect(pos+68,276,353-pos,67,fg,7);
   line(pos-91,-197,pos-91,197,a,2);line(pos+91,-197,pos+91,197,a,2);
  }else if(l.art==='daily'){
   const shape=new Path2D();shape.roundRect(-376,-433,752,866,[370,370,14,14]);g.save();g.clip(shape);
   rect(-450,-465,900,931,b);
   circle(86+23*k,-164+22*u,133,a);
   path('M-460 -2 Q-281 -283 -41 -8 Q108 106 482 -90 L460 470 L-460 470Z',fg);
   path('M-482 176 Q-207 -87 175 118 Q348 186 471 55 L470 467 L-482 467Z',a);
   path('M-481 128 Q-346 327 -67 215 Q275 63 450 187 L450 470 L-481 470Z',fg);
   path('M-60 470 C-405 218 364 179 11 61 C223 190 -497 120 -209 470Z',bg);
   g.save();g.translate(-201,99);path('M-55 0V-98L3 -148L57 -98V0Z',bg);rect(-6,-56,24,56,fg);rect(28,-84,18,17,a);g.restore();
   g.save();g.translate(t*37-175,-256+k*31);path('M-50 0Q-8 -11 0 12Q16 -22 56 -25',fg,6);g.restore();
   g.restore();
  }else if(l.art==='expert'){
   circle(0,0,440,b);circle(0,0,433,fg,3);circle(0,0,348,fg,3);
   g.rotate(.14*k);
   for(let j=0;j<108;j++){line(366,0,j%9===0?423:390,0,j%9===0?a:fg,j%9===0?8:3);g.rotate(tau/108)}
   circle(0,0,324,a);clip();
   for(let j=0;j<9;j++){
    g.rotate(tau/9);g.save();g.translate(138+65*k,0);g.rotate(.4+.07*u);
    path('M0 0L390 -328L472 250L0 256Z',bg);
    line(0,0,390,-328,fg,4);g.restore();
   }g.restore();circle(0,0,326,fg,5);
  }else if(l.art==='health'){
   g.rotate(-.067+.018*k);
   rect(-328,-309,735,711,a,63);rect(-383,-365,740,718,fg,60);
   rect(-353,-202,680,528,bg,31);
   for(let i=-2;i<=2;i++)rect(i*127-36,-420,49,112,b,23);
   for(let i=0;i<15;i++){
    const x=(i%5-2)*121-15,y=(Math.floor(i/5)-1)*143+57;
    if(i===8){circle(x,y,83+4*k,a);g.lineJoin='round';g.lineCap='round';g.strokeStyle=fg;g.lineWidth=16;g.beginPath();g.moveTo(x-40,y);g.lineTo(x-8,y+29);g.lineTo(x+43,y-33);g.stroke()}
    else circle(x,y,21,b);
   }
  }
  g.restore();
 };
}
