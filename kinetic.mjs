// Serialized into the offline atelier and the isolated renderer. No DOM reads or system clock.
export function kinetics(){
 const ranges={x:[-5,5],y:[-5,5],scale:[.001,80],sx:[.001,80],sy:[.001,80],rotate:[-7200,7200],skew:[-78,78],
  alpha:[0,1],tracking:[-18,100],mx:[-5,5],my:[-5,5],mw:[.0001,10],mh:[.0001,10],power:[1,40],tilt:[-7200,7200],
  phase:[-600,600],fold:[0,1],depth:[0,1],spread:[0,1],reveal:[0,1]};
 const blends=['source-over','screen','multiply','darken','lighten','overlay','color-dodge','soft-light','hard-light','difference','exclusion','lighter','luminosity','color'];
 const curves=['linear','smooth','in','out','sine','hold','quint'];
 const base={x:0,y:0,scale:1,sx:1,sy:1,rotate:0,skew:0,alpha:1,tracking:0,mx:.5,my:.5,mw:1,mh:1,power:2,tilt:0,phase:0,fold:0,depth:.75,spread:.38,reveal:1};
 const finite=(n,[min,max])=>Number.isFinite(n)&&n>=min&&n<=max;
 function validate(l){
  if(l.blend!==undefined&&!blends.includes(l.blend))return false;
  if(l.pivot!==undefined&&(!Array.isArray(l.pivot)||l.pivot.length!==2||!l.pivot.every(n=>finite(n,[0,1]))))return false;
  if(l.mask!==undefined&&!['ellipse','square','strips'].includes(l.mask))return false;
  if(l.bands!==undefined&&(!Number.isInteger(l.bands)||!finite(l.bands,[2,96])))return false;
  if(l.outline!==undefined&&(l.kind!=='shape'||!finite(l.outline,[.25,240])))return false;
  if(l.read!==undefined&&(l.kind!=='text'||!Array.isArray(l.read)||l.read.length!==2||!l.read.every(t=>finite(t,[0,l.end-l.start+.00001]))||l.read[0]>=l.read[1]))return false;
  if(l.knockout!==undefined&&(l.kind!=='text'||!/^#[a-f0-9]{6}$/i.test(l.knockout)))return false;
  if(l.stagger!==undefined&&(l.kind!=='text'||!finite(l.stagger,[.05,8])||l.stagger>l.end-l.start+.00001))return false;
  if(l.keys===undefined)return true;
  return Array.isArray(l.keys)&&l.keys.length>0&&l.keys.length<=128&&l.keys.every((row,i)=>
   row&&finite(row.at,[0,l.end-l.start+.00001])&&(!i||l.keys[i-1].at<row.at)&&
   (row.ease===undefined||curves.includes(row.ease))&&Object.keys(row).some(k=>Object.hasOwn(ranges,k))&&
   Object.entries(row).every(([k,v])=>k==='at'||k==='ease'||(Object.hasOwn(ranges,k)&&finite(v,ranges[k]))));
 }
 function ease(t,name){
  t=Math.min(1,Math.max(0,t));
  switch(name){
   case 'linear':return t;
   case 'in':return t**3;
   case 'out':return 1-(1-t)**4;
   case 'sine':return .5-.5*Math.cos(Math.PI*t);
   case 'hold':return t===1?1:0;
   case 'quint':return t*t*t*(10-15*t+6*t*t);
   default:return t*t*(3-2*t);
  }
 }
 // Each keyed channel has its own neighbours. Easing belongs to the arriving key.
 function sample(l,t){
  const values={...base,tracking:l.tracking??0},last={},done={};
  for(const row of l.keys||[]){
   for(const key of Object.keys(row)){
    if(key==='at'||key==='ease'||done[key])continue;
    const prev=last[key];
    if(row.at<=t){last[key]=row;values[key]=row[key]}
    else{
     const k=prev?ease((t-prev.at)/(row.at-prev.at),row.ease):1;
     values[key]+=k*(row[key]-values[key]);done[key]=true;
    }
   }
  }
  return values;
 }
 function transform(g,l,v,box,W,H){
  const [x,y,w,h]=box,[a,b]=l.pivot||[.5,.5],cx=x+w*a,cy=y+h*b;
  g.globalAlpha*=v.alpha;
  g.translate(cx+v.x*W,cy+v.y*H);
  g.rotate(v.rotate*Math.PI/180);
  if(v.skew)g.transform(1,0,Math.tan(v.skew*Math.PI/180),1,0,0);
  g.scale(v.scale*v.sx,v.scale*v.sy);
  g.translate(-cx,-cy);
 }
 // A superellipse continuously changes from a diamond through a circle to a rounded rectangle.
 function outline(g,l,v,[x,y,w,h]){
  const m=Math.min(w,h),unit=l.mask==='square';
  const A=(unit?m:w)*v.mw*.5,B=(unit?m:h)*v.mh*.5,rx=x+w*v.mx,ry=y+h*v.my;
  const angle=v.tilt*Math.PI/180;
  g.save();g.translate(rx,ry);g.rotate(angle);g.beginPath();
  if(l.mask==='strips'){
   const count=l.bands||9,step=2*A/count;
   for(let i=0;i<count;i++){
    const k=Math.min(1,Math.max(0,v.reveal*(1+v.spread)-v.spread*i/(count-1)));
    g.rect(-A+i*step,-B,step*k+(k===1?.6:0),B*2);
   }
  }else if(v.power===2)g.ellipse(0,0,A,B,0,0,Math.PI*2);
  else{
   // Radial sampling stays stable on flat sides and at pointed corners.
   for(let i=0;i<256;i++){
    const t=Math.PI*i/128,c=Math.cos(t),s=Math.sin(t);
    const r=(Math.abs(c)**v.power+Math.abs(s)**v.power)**(-1/v.power);
    g.lineTo(A*c*r,B*s*r);
   }
   g.closePath();
  }
  g.restore();
 }
 function glyphs(g,l,row,anchor,baseline,align,elapsed,size){
  if(globalThis.lumeText?.natural(row)){
   // Keep a shaped run intact throughout a reveal, including mixed bidi text.
   const k=ease(elapsed/l.stagger,'sine'),m=g.measureText(row);
   const left=anchor-m.actualBoundingBoxLeft-size*.03,right=anchor+m.actualBoundingBoxRight+size*.03;
   const width=(right-left)*k;
   g.save();g.beginPath();g.rect(g.direction==='rtl'?right-width:left,baseline-size*2,width,size*4);
   g.clip();g.fillText(row,anchor,baseline);g.restore();return;
  }
  const words=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(row)].map(x=>x.segment):Array.from(row);
  const total=g.measureText(row).width;
  let walked='',left=anchor-(align==='center'?total/2:align==='right'?total:0);
  g.save();g.textAlign='left';
  for(const [i,ch] of words.entries()){
   const k=ease((elapsed/l.stagger-.56*i/Math.max(1,words.length-1))/.44,'out');
   walked+=ch;
   const x=left+g.measureText(walked).width-g.measureText(ch).width;
   if(k===0)continue;
   g.save();g.globalAlpha*=k;
   g.translate(x,baseline+size*.42*(1-k));g.rotate(.12*(1-k));
   g.fillText(ch,0,0);g.restore();
  }
  g.restore();
 }

 // A ribbon built from parallel 3-D curves, perspective projected and painted far to near.
 function ribbon(g,l,v,[x,y,w,h],c,edge){
  const {sin,cos,PI}=Math,T=PI*2,steps=160,n=l.bands||32,d=Math.min(w,h)*.39;
  const strips=[],s=v.phase,F=v.fold,P=v.spread,ca=cos(.64*s),sa=sin(.64*s);
  const rgb=col=>[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));
  const a=rgb(c),b=rgb(edge);
  for(let j=0;j<n;j++){
   const band=j/(n-1),u=band-.5;
   let prev;
   for(let i=0;i<=steps;i++){
    const t=i*T/steps,theta=t+.36*s+u*.65*P,roll=t*3+s+u*P*3;
    const radius=1+u*.48*P+F*(.48*cos(roll)-.22);
    const X=radius*cos(theta),Y=radius*sin(theta),Z=F*(.56*sin(roll)+u*P);
    const z=v.depth*(Y*sa*F+Z*ca),k=d*3.3/(3.3-z);
    const pt=[x+w*.5+k*X,y+h*.5+k*(Y*(1-F+F*ca)-Z*sa),z];
    if(prev&&i<=steps*v.reveal)strips.push([prev,pt,(z+prev[2])/2,band]);
    prev=pt;
   }
  }
  g.save();g.lineCap='round';
  strips.sort((a,b)=>a[2]-b[2]);
  const opacity=g.globalAlpha;
  for(const [p,q,z,r] of strips){
   const shade=Math.min(1,Math.max(.08,.63+z*.46)),spec=Math.max(0,.36-3*Math.abs(.8-r));
   g.globalAlpha=opacity*shade;
   g.strokeStyle='rgb('+a.map((val,i)=>Math.round(val+(b[i]-val)*Math.min(1,r*.82+spec))).join(',')+')';
   g.lineWidth=d/420*(l.stroke||2)*(1+.25*z);
   g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();
  }
  g.restore();
 }
 return {ranges,blends,curves,validate,sample,transform,outline,glyphs,ribbon};
}
