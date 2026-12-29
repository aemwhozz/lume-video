// Runs in the isolated renderer. Only inert data and local raster frames cross the boundary.
export async function stage({style,profile:p,logo,volume,live=false,locale='und',stacks={}}){
 const W=p.width,H=p.height,U=Math.min(W,H)/1080;
 const safe=[W*p.left/100,H*p.top/100,W*(100-p.left-p.right)/100,H*(100-p.top-p.bottom)/100];
 const canvas=live?document.getElementById('canvas'):document.createElement('canvas');canvas.width=W;canvas.height=H;
 const fx=window.lumeMotion,tx=window.lumeText;
 let stencil;
 let g=canvas.getContext('2d',{alpha:false}),images=new Map(),mark=new Image();
 if(logo){mark.src=logo;await mark.decode()}
 const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>1-(1-clamp(n))**4,soft=n=>(1-Math.cos(Math.PI*clamp(n)))/2;
 const col=c=>style[c]||c;
 function frame([x,y,w,h],[a,b,c,d]){return [x+a*w,y+b*h,c*w,d*h]}
 function path(box,r){const shape=new Path2D();shape.roundRect(...box,r*U);return shape}
 function line(x,y,X,Y,c,width=1){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=width;g.strokeStyle=c;g.stroke();
 }
 function view(c,t){
  if(!Array.isArray(c?.[0]))return c||[0,0,1,1];
  const i=c.findIndex(k=>k[0]>t);
  if(i<0)return c.at(-1).slice(1);
  if(!i)return c[0].slice(1);
  const a=c[i-1],b=c[i],k=soft((t-a[0])/(b[0]-a[0]));
  return b.slice(1).map((v,i)=>a[i+1]+(v-a[i+1])*k);
 }
 function text(l,[x,y,w,h],t,issues,elapsed){
  const face=l.face==='mono'?'Consolas':l.face==='body'?style.captionFont:style.titleFont;
  const language=tx.locale(l.lang||locale),flow=tx.direction(l.text),keep=tx.natural(l.text),leading=keep?1.32:1.075;
  canvas.lang=language;g.direction=flow;
  const align=l.align||(flow==='rtl'?'right':'left'),anchor=align==='left'?x:align==='right'?x+w:x+w/2;
  let size=(l.size||85)*U,rows;
  do{
   g.font=(l.italic?'italic ':'')+(l.weight||400)+' '+size+'px "'+face+'",'+(stacks[language]||stacks[locale]||'sans-serif');
   g.letterSpacing=(keep?0:(l.tracking||0)*size/100)+'px';
   rows=l.text.split('\n').flatMap(raw=>tx.lines(raw,language,w,part=>g.measureText(part).width,l.single));
   if(rows.length*size*leading<=h&&rows.every(row=>g.measureText(row).width<=w))break;
   size-=1;
  }while(size>6);
  if(size<24*U)issues.push({kind:'small-type',text:l.text,px:Math.floor(size)});
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=col(l.color||'ink');
  if(l.back){g.fillStyle=col(l.back);g.fill(path([x-7,y,w+14,h],l.radius??8));g.fillStyle=col(l.color||'ink')}
  for(const [i,row] of rows.entries()){
   const by=y+h*.5+(i-(rows.length-1)*.5)*size*leading;
   const metrics=g.measureText(row);
   const baseline=by+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
   const [from,to]=l.read||[l.stagger||0,l.end-l.start-(l.exit||0)];
   if((l.read||l.keys)&&elapsed>=from&&elapsed<to){
    const [a,b,c,d]=safe,m=g.getTransform();
    const xs=[anchor-metrics.actualBoundingBoxLeft,anchor+metrics.actualBoundingBoxRight];
    const ys=[baseline-metrics.actualBoundingBoxAscent,baseline+metrics.actualBoundingBoxDescent];
    if(xs.some(x=>ys.some(y=>{
     const p=m.transformPoint({x,y});
     return p.x<a-1||p.x>a+c+1||p.y<b-1||p.y>b+d+1;
    })))issues.push({kind:'moving-text-outside-safe',text:l.text,at:Math.round(t*30)/30});
   }
   if(l.stagger&&elapsed<l.stagger)fx.glyphs(g,l,row,anchor,baseline,align,elapsed,size);
   else g.fillText(row,anchor,baseline);
   if(l.caret&&i===rows.length-1&&Math.cos(t*7)>.12){
    const xx=flow==='rtl'?Math.max(x+2,anchor-metrics.actualBoundingBoxLeft-size*.08):Math.min(x+w-2,anchor+metrics.actualBoundingBoxRight+size*.08);
    line(xx,by-size*.45,xx,by+size*.45,style.accent,Math.max(2,size*.033));
   }
  }
 }
 function pointer(l,data,project,bounds,issues){
  const {at,events}=data;
  if(l.pointer===false||!events?.length)return;
  const index=events.findIndex(e=>e.at>at);
  const next=events[index],last=index<0?events.at(-1):events[index-1];
  let [x,y]=last?project(last.point):[bounds[0]+bounds[2]*.65,bounds[1]+bounds[3]*.76];
  const dt=last?at-last.at:-1;
  if(last){
   const rise=ease((dt-.045)/.34);
   if(dt<.55){
    const [a,b,c,d]=safe;
    const visible=g.getTransform().transformPoint({x,y});
    if(dt<=.04&&(visible.x<a||visible.y<b||visible.x>a+c||visible.y>b+d))issues.push({kind:'action-outside-safe',at:last.at});
    g.save();g.globalAlpha*=1-dt/.55;
    g.beginPath();g.arc(x,y,U*(7+47*ease(dt/.55)),0,Math.PI*2);
    g.lineWidth=4*U;g.strokeStyle=style.accent;g.stroke();g.fillStyle=style.accent+'30';g.fill();g.restore();
   }
   x+=rise*57*U;y+=rise*35*U;
  }
  if(next){
   const k=soft(1+(at-next.at)/Math.max(.01,Math.min(.55,next.at-(last?.at||0))));
   const [endX,endY]=project(next.point);x+=(endX-x)*k;y+=(endY-y)*k-24*U*Math.sin(k*Math.PI);
  }
  g.save();
  if(!next)g.globalAlpha*=1-soft((dt-.29)/.34);
  g.translate(x,y);
  const scale=U*(1-.2*Math.sin(Math.PI*clamp(dt/.16)));
  g.scale(scale,scale);g.rotate(-.08);
  const arrow=new Path2D('M0 0L8 42L17 30L27 47L35 42L26 26L42 25Z');
  g.lineJoin='round';g.shadowBlur=8;g.shadowColor='#0008';g.strokeStyle='#0e0f11';g.lineWidth=4;g.stroke(arrow);
  g.fillStyle='#fff';g.fill(arrow);g.restore();
 }
 function picture(l,im,box,data,t,k,issues){
  const [x,y,w,h]=box,[a,b,c,d]=view(l.crop??data.focus,t);
  const r=im.width*c/(im.height*d);
  const width=l.fit==='cover'?Math.max(w,h*r):Math.min(w,h*r);
  const height=width/r,dx=x+(w-width)/2,dy=y+(h-height)/2;
  const actual=l.fit==='cover'?box:[dx,dy,width,height];
  const pad=l.matte?14*U:0;
  const outline=path([actual[0]-pad,actual[1]-pad,actual[2]+pad*2,actual[3]+pad*2],l.radius??(l.panel?22:0));
  if(l.panel){
   g.save();g.shadowColor='#0008';g.shadowBlur=55*U;g.shadowOffsetY=23*U;
   g.fillStyle=col(l.matte||'paper');g.fill(outline);g.restore();
  }
  g.save();g.clip(outline);
  const zoom=l.motion==='push'?1+k*.065:l.motion==='pull'?1.09-.09*k:1;
  g.translate(x+w/2,y+h/2);g.scale(zoom,zoom);g.translate(-x-w/2,-y-h/2);
  g.imageSmoothingQuality='high';
  g.drawImage(im,a*im.width,b*im.height,c*im.width,d*im.height,dx,dy,width,height);
  pointer(l,data,v=>[dx+width*(v[0]-a)/c,dy+height*(v[1]-b)/d],actual,issues);
  g.restore();
  if(l.panel){g.strokeStyle=style.ink+'48';g.lineWidth=1.7*U;g.stroke(outline)}
 }
 window.direct=async({layers,data,t,abs,guide})=>{
  const issues=[];
  if(t===0)images.clear();
  await Promise.all(data.map(async(d,i)=>{
   if(!d?.jpeg)return;
   const im=new Image();im.src='data:image/jpeg;base64,'+d.jpeg;await im.decode();images.set(i,im);
  }));
  g.fillStyle=style.paper;g.fillRect(0,0,W,H);
  for(const [i,l] of layers.entries()){
   const d=data[i];if(!d)continue;
   const u=t-l.start,span=l.end-l.start,k=soft(u/span),attack=ease(u/(l.enter||.45)),exit=l.exit?soft((l.end-t)/l.exit):1;
   const box=frame(l.bleed?[0,0,W,H]:safe,l.box),[x,y,w,h]=box;
   const color=col(l.color||'accent');
   g.save();g.globalAlpha=(l.alpha??1)*exit;
   if(['rise','slide','fade'].includes(l.motion))g.globalAlpha*=attack;
   if(l.motion==='rise')g.translate(0,(1-attack)*50*U);
   if(l.motion==='slide')g.translate((1-attack)*76*U,0);
   if(l.motion==='wipe'){
    const width=w*soft(u/(l.enter||.75));
    if(l.divider&&width>0&&width<w-1)line(x+width,y,x+width,y+h,style.accent,5*U);
    g.beginPath();g.rect(x,y,width,h);g.clip();
   }
   if(l.pulse){
    const beat=volume[Math.floor(abs*60)]||0;
    g.translate(x+w/2,y+h/2);g.scale(1+l.pulse*.04*beat,1+l.pulse*.04*beat);g.translate(-x-w/2,-y-h/2);
   }
   if(l.blend)g.globalCompositeOperation=l.blend;
   const v=fx?.sample(l,u);
   if(l.keys)fx.transform(g,l,v,box,W,H);
   if(l.mask||l.kind==='shape'){
    fx.outline(g,l,v,box);
    if(l.kind==='shape'){
     if(l.outline){g.lineWidth=l.outline*U;g.strokeStyle=color;g.stroke()}
     else {g.fillStyle=color;g.fill()}
    }else g.clip();
   }
   if(l.kind==='glow'){
    const rad=Math.min(w,h)/2,glow=g.createRadialGradient(x+w/2,y+h/2,0,x+w/2,y+h/2,rad);
    for(const [p,alpha] of [[0,'ff'],[.07,'af'],[.22,'43'],[.56,'0f'],[1,'00']])glow.addColorStop(p,color+alpha);
    g.fillStyle=glow;g.fillRect(x,y,w,h);
   }
   if(l.kind==='ribbon')fx.ribbon(g,l,v,box,color,col(l.edge||'ink'));
   if(l.kind==='artwork')window.printArtwork(g,l,box,u,style);
   if(l.kind==='text'){
    const surface=g;
    if(l.knockout){
     if(!stencil){stencil=document.createElement('canvas');stencil.width=W;stencil.height=H}
     g=stencil.getContext('2d');g.save();g.fillStyle=l.knockout;g.fillRect(0,0,W,H);
     g.globalCompositeOperation='destination-out';g.setTransform(surface.getTransform());
    }
    text(l.keys?{...l,tracking:v.tracking}:l,box,t+(l.globalAt||0),issues,u);
    if(l.knockout){
     g.restore();g=surface;g.save();g.resetTransform();g.drawImage(stencil,0,0);g.restore();
    }
   }
   if(l.kind==='fill'){
    g.fillStyle=color;g.fill(path(box,l.radius??0));
   }
   if(l.kind==='shade'){
    const shade=l.axis==='y'?g.createLinearGradient(x,y,x,y+h):g.createLinearGradient(x,y,x+w,y);
    shade.addColorStop(l.reverse?1:0,color);shade.addColorStop(l.reverse?0:1,color+'00');g.fillStyle=shade;g.fillRect(...box);
   }
   if(l.kind==='rule')line(x,y+h/2,x+w,y+h/2,color,(l.stroke??2)*U);
   if(l.kind==='wave'){
    const n=Math.min(200,Math.ceil(w/(U*6))),from=Math.floor(abs*60);
    for(let j=0;j<n;j++){
     const val=volume[from+j-Math.floor(n*.41)]||0;
     const a=w*j/n;
     line(x+a,y+h*(.49-.49*val),x+a,y+h*(.51+.49*val),j/n<=.41?color:color+'66',w/n*.56);
    }
   }
   if(l.kind==='guides'){
    const [T,R,B,L]=l.margins.map(v=>v/100);
    const a=x+w*L,b=y+h*T,c=w*(1-R-L),q=h*(1-T-B);
    g.beginPath();g.rect(x,y,w,h);g.rect(a,b,c,q);g.fillStyle='#06070a72';g.fill('evenodd');
    g.strokeStyle=color;g.lineWidth=2*U;g.setLineDash([10*U,7*U]);g.strokeRect(a,b,c,q);g.setLineDash([]);
    for(const xx of [a,a+c])for(const yy of [b,b+q]){
     line(xx,yy,xx+(xx===a?1:-1)*24*U,yy,color,4*U);
     line(xx,yy,xx,yy+(yy===b?1:-1)*24*U,color,4*U);
    }
   }
   if(['film','capture','mark'].includes(l.kind))picture(l,l.kind==='mark'?mark:images.get(i),box,d,t+(l.globalAt||0),k,issues);
   g.restore();
  }
  if(guide){g.strokeStyle='#66dfc6';g.lineWidth=2;g.strokeRect(...safe)}
  if(live)return {issues};
  return {jpeg:canvas.toDataURL('image/jpeg',.965).split(',')[1],issues};
 };
}
