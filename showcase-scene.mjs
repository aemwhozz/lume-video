// This function runs only on an empty, offline canvas. All project strings are plain text.
export async function compose({profile:p,style:s,brand,total,logo,caption,tag,locale='und',stacks={}}){
 const W=p.width,H=p.height,portrait=H>=W,D=Math.min(W,H)/1080,canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const tx=window.lumeText;
 let language=locale;
 const g=canvas.getContext('2d',{alpha:false});
 const left=W*p.left/100,top=H*p.top/100,w=W*(100-p.left-p.right)/100,h=H*(100-p.top-p.bottom)/100;
 const unit=Math.min(D,h/910),cx=left+w*.5,cy=top+h*.5;
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**4,soft=x=>.5-.5*Math.cos(Math.PI*clamp(x));
 const img=new Image(),mark=new Image();
 if(logo){mark.src=logo;await mark.decode()}
 const line=(a,b,c,d,col,width=1)=>{g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
 const font=(px,f=s.captionFont,weight='400')=>{g.font=weight+' '+px+'px "'+f+'",'+(stacks[language]||stacks[locale]||'sans-serif')};
 function type(text,x,y,size,col,face=s.captionFont,align='left',max=w,weight){
  font(size,face,weight);g.direction=tx.direction(text);g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;
  g.fillText(text,x,y,max);
 }
 function lines(text,px,max,face){
  font(px,face);
  g.direction=tx.direction(text);
  return text.split('\n').flatMap(raw=>tx.lines(raw,language,max,part=>g.measureText(part).width));
 }
 function block(text,x,y,max,px,face,col,align,t,count=2){
  let rows=lines(text,px,max,face);
  while(rows.length>count&&px>18){px-=1;rows=lines(text,px,max,face)}
  rows.forEach((row,i)=>{
   const enter=ease((t-i*.105)/.62);
   g.save();g.globalAlpha*=enter;
   type(row,x,y+(i-(rows.length-1)/2)*px*(tx.natural(text)?1.32:1.09)+(1-enter)*24,px,col,face,align,max);
   g.restore();
  });
 }
 function mast(t){
  const size=46*unit,y=top+size*.66;
  let x=left;
  if(logo){
   const k=Math.min(size/mark.height,w*.12/mark.width);
   g.drawImage(mark,x,y-k*mark.height/2,k*mark.width,k*mark.height);x+=k*mark.width+16*unit;
  }
  type(brand,x,y,43*unit,s.ink,s.titleFont,'left',w*.45);
  type(tag||'',left+w,y,20*unit,s.accent,'Consolas','right',w*.42);
 }
 function atmosphere(t,card){
  g.fillStyle=s.paper;g.fillRect(0,0,W,H);
  const x=portrait?W*.78:W*.77,y=portrait?H*.63:H*.53;
  const r=(portrait?W*.81:H*.67)*(1+.04*Math.sin(t*.74));
  const glow=g.createRadialGradient(x,y,0,x,y,r*1.52);
  glow.addColorStop(0,s.accent+'33');glow.addColorStop(.65,s.accent+(card?'20':'0c'));glow.addColorStop(1,s.accent+'00');
  g.fillStyle=glow;g.fillRect(0,0,W,H);
  if(!card)return;
  g.save();g.translate(x,y);g.rotate(-.48+t*.026);
  for(let i=0;i<5;i++){
   g.beginPath();g.arc(0,0,r*(.74+i*.067),-.05,Math.PI*2);
   g.strokeStyle=s.accent+(i===0?'42':'22');g.lineWidth=1.3;g.stroke();
  }
  for(let i=0;i<120;i++){
   const k=i%5===0?26:9;
   line(-r*.876,0,-r*.876-k*unit,0,s.accent+(k>9?'77':'36'),1.5);g.rotate(Math.PI/60);
  }
  g.beginPath();g.arc(0,0,r*.737,0,Math.PI*2);
  const a=g.createLinearGradient(-r*.74,0,r*.2,0);a.addColorStop(0,s.accent);a.addColorStop(.027,s.accent+'70');a.addColorStop(.16,s.paper);a.addColorStop(1,s.paper);
  g.fillStyle=a;g.fill();
  g.rotate(.37*Math.sin(t*.72));g.beginPath();g.arc(-r*.876,0,7*unit,0,Math.PI*2);g.fillStyle=s.ink;g.fill();
  g.restore();
  const shade=g.createLinearGradient(0,0,portrait?0:W,portrait?H:0);shade.addColorStop(0,s.paper);shade.addColorStop(.42,s.paper+'c0');shade.addColorStop(.85,s.paper+'00');g.fillStyle=shade;g.fillRect(0,0,W,H);
 }
 function signal(x,y,max,t){
  const n=82;
  for(let i=0;i<n;i++){
   const mod=.28+.72*Math.abs(Math.sin(i*.172+t*1.2));
   const a=(2+31*mod**2*(.6+.4*Math.sin(i*4.37+t*4)))*unit;
   line(x+i*max/n,y-a,x+i*max/n,y+a,i/n<clamp(t*.32)?s.accent:s.ink+'56',Math.max(1,max/n*.49));
  }
 }
 function camera(scene,shot,t){
  const key=scene.views?.[p.id]??scene.views?.[portrait?'portrait':'wide']??scene.view;
  if(Array.isArray(key?.[0])){
   const next=key.findIndex(a=>a[0]>t);
   if(next<0)return key.at(-1).slice(1);
   if(!next)return key[0].slice(1);
   const a=key[next-1],b=key[next],k=soft((t-a[0])/(b[0]-a[0]));
   return b.slice(1).map((v,i)=>a[i+1]+(v-a[i+1])*k);
  }
  return key||(Array.isArray(scene.focus)?scene.focus:shot.focus)||[0,0,1,1];
 }
 function screen(scene,shot,t,x,y,sw,sh){
  let [a,b,c,d]=camera(scene,shot,t);
  const m=1-.014*soft(t/scene.duration);
  a+=c*(1-m)*.5;b+=d*(1-m)*.5;c*=m;d*=m;
  const ratio=img.width*c/(img.height*d);
  const iw=Math.min(sw,sh*ratio),ih=iw/ratio,dx=x+(sw-iw)/2,dy=y+(sh-ih)/2;
  const box=new Path2D();box.roundRect(dx,dy,iw,ih,Math.min(23*unit,iw*.06,ih*.06));
  g.save();g.shadowColor='#000a';g.shadowOffsetY=18;g.shadowBlur=42;g.fillStyle=s.paper;g.fill(box);g.restore();
  g.save();g.clip(box);g.imageSmoothingQuality='high';
  g.drawImage(img,a*img.width,b*img.height,c*img.width,d*img.height,dx,dy,iw,ih);
  if(shot.events.length&&scene.pointer!==false){
   let prev=[a+c*.65,b+d*.74],point=prev,hit=null;
   for(const e of shot.events){
    if(t>=e.at){prev=point=e.point;hit=e;continue}
    const k=soft(1+(t-e.at)/Math.min(.58,e.at-(hit?.at??0)));
    point=e.point.map((n,i)=>prev[i]+(n-prev[i])*k);break;
   }
   const position=v=>[dx+iw*(v[0]-a)/c,dy+ih*(v[1]-b)/d];
   if(hit&&t-hit.at<.67){
    const u=(t-hit.at)/.67;
    g.save();g.globalAlpha*=1-u;g.beginPath();g.arc(...position(hit.point),(10+50*ease(u))*unit,0,Math.PI*2);g.lineWidth=4;g.strokeStyle=s.accent;g.stroke();g.fillStyle=s.accent+'33';g.fill();g.restore();
   }
   g.translate(...position(point));let size=unit*(hit?1-.21*Math.sin(Math.PI*clamp((t-hit.at)/.25)):1);
   g.scale(size,size);g.shadowColor='#0008';g.shadowBlur=5;
   const pointer=new Path2D('M0 0 L8 39 L16 29 L24 44 L32 40 L24 25 L38 24 Z');
   g.lineJoin='round';g.strokeStyle='#080809';g.lineWidth=4;g.stroke(pointer);g.fillStyle='#fff';g.fill(pointer);
  }
  g.restore();g.strokeStyle=s.ink+'48';g.lineWidth=1.5;g.stroke(box);
 }
 window.paint=async({scene,shot,t,i,jpeg,guide=false})=>{
  language=tx.locale(scene.lang||locale);canvas.lang=language;
  if(jpeg){img.src='data:image/jpeg;base64,'+jpeg;await img.decode()}
  atmosphere(t,scene.card);
  g.save();
  const k=ease(t/.6),end=scene.card==='close';
  g.globalAlpha=end?clamp((scene.duration-t)*2.8):1;
  if(!end)mast(t);
  if(scene.card){
   const length=portrait?w:w*.71,x=left,sz=(portrait?119:142)*unit;
   const y=cy-(portrait?.04:.015)*h;
   if(!(end&&logo&&portrait))signal(x,y-h*(portrait?.286:.26),Math.min(w*.59,490*unit),t);
   block(scene.title,x,y,length,end?sz*1.36:sz,s.titleFont,s.ink,'left',t+.04,portrait?3:2);
   if(scene.subtitle)block(scene.subtitle,x,y+h*(portrait?.253:.234),length,46*unit,s.captionFont,s.accent,'left',t-.35);
   if(end&&logo){
    const amount=ease(t/.9);g.save();g.globalAlpha*=amount;g.translate(portrait?cx:left+w*.8,portrait?top+h*.13:cy);g.rotate((amount-1)*.44);
    const dim=Math.min((portrait?.17:.39)*h,w*.26)/Math.max(mark.width,mark.height);
    g.drawImage(mark,-mark.width*dim/2,-mark.height*dim/2,mark.width*dim,mark.height*dim);g.restore();
   }
  }else{
   const vertical=portrait;
   const titleWidth=vertical?w:w*.365;
   const label=scene.label||String(i+1).padStart(2,'0')+'  /  '+String(total).padStart(2,'0');
   if(vertical){
    block(scene.title,left,top+h*.15,w,78*unit,s.titleFont,s.ink,'left',t+.16,1);
    screen(scene,shot,t,left,top+h*.235+(1-k)*24,w,h*(caption?.595:.72));
   }else{
    type(label,left,top+h*.24,26*unit,s.accent,'Consolas','left',titleWidth);
    block(scene.title,left,top+h*.442,titleWidth,103*unit,s.titleFont,s.ink,'left',t+.16,3);
    screen(scene,shot,t,left+w*.403+(1-k)*30,top+h*.103,w*.597,h*.84);
   }
   const [a,b]=scene.speech||[0,scene.duration];
   if(caption&&scene.line&&t>=a&&t<b){
    g.save();g.globalAlpha*=Math.min(1,(t-a)*12,(b-t)*10);
    block(scene.line,vertical?cx:left,top+h*(vertical?.92:.723),titleWidth,(vertical?39:36)*unit,s.captionFont,s.ink+'dc',vertical?'center':'left',2,vertical?2:3);g.restore();
   }
  }
  const y=top+h-3,r=w/total;
  for(let n=0;n<total;n++){
   line(left+r*n,y,left+r*(n+1)-9,y,s.ink+'38',3);
   if(i>=n)line(left+r*n,y,left+r*n+(r-9)*(i===n?t/scene.duration:1),y,s.accent,4);
  }
  g.restore();
  if(guide){g.strokeStyle='#55e6b6';g.lineWidth=3;g.strokeRect(left,top,w,h)}
  return canvas.toDataURL('image/jpeg',.96).split(',')[1];
 };
}
