import fs from 'node:fs';
import {gradeFilter} from './finish.mjs';
import {playwright,chrome,board,asset,video,input,check,hash} from './core.mjs';
import {composition,props} from './motion.mjs';
import {blueprint,layoutGraph,resolveTargets} from './layouts.mjs';

// Measure each layer at rest, then reserve its full entry travel. Captions
// occupy the same track at different times, so compare each with the artwork.
export async function measure(page,p,beat,layout,still=false){
 const shot={...beat,...layout.shots[beat.id]};
 const x=props({...p,cfg:{...p.cfg,...layout,layout}},shot);
 await page.setViewportSize({width:x.w,height:x.h});
 const html=composition(x).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
 await page.setContent(html);
 const issues=await page.evaluate (async({L,motion,r})=>{
  await document.fonts.ready;
  const scene=document.querySelector('#scene'),w=scene.clientWidth,h=scene.clientHeight;
  const items=[...scene.querySelectorAll('.title,.rule,.label,.logo,.cap span')];
  const failures=new Set();
  const bounds=items.map(el=>{
   const b=el.getBoundingClientRect(),t=el.className||'legenda';
   const left=b.left-(t==='title'&&motion==='slide'?8:0);
   const bottom=b.bottom+(t==='title'&&motion==='rise'?38*r:t==='legenda'?4*r:0);
   if(left<w*L.left/100-.5||b.top<h*L.top/100-.5||b.right>w*(100-L.right)/100+.5||bottom>h*(100-L.bottom)/100+.5)failures.add(t);
   return {left,top:b.top,right:b.right,bottom,t};
  });
  for(const b of bounds)for(const a of bounds){
   if(a===b||a.t===b.t||!['legenda','logo'].includes(a.t))continue;
   if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)failures.add('sobreposição de '+a.t+' e '+b.t);
  }
  return [...failures];
 },{L:layout,motion:x.motion,r:x.ratio});
 if(still){
  const file=shot.asset?asset(p.root,'B-roll',shot.asset):p.raw;
  const seek=/\.(jpe?g|png|webp)$/i.test(file)?[]:['-ss',(shot.asset?shot.offset:shot.start)+Math.max(0,(shot.frames-1)*.35/x.fps)*(shot.speed||1)];
  const jpeg=video([...seek,...input(file),'-frames:v',1,'-vf',layoutGraph(x.w,x.h,shot.focal)+gradeFilter(shot,p.root),'-q:v',2,'-f','image2pipe','-vcodec','mjpeg','pipe:1'],undefined,true);
  check(jpeg.length,'O plano escolhido não cobre este ponto da montagem.');
  await page.evaluate(async({base,L})=>{
   const pic=new Image();pic.src='data:image/jpeg;base64,'+base;await pic.decode();
   const scene=document.querySelector('#scene');scene.style.backgroundImage='url('+pic.src+')';
   document.querySelectorAll('.cap').forEach((node,i)=>{if(i)node.remove()});
   const frame=document.createElement('div');
   Object.assign(frame.style,{position:'absolute',left:L.left+'%',top:L.top+'%',right:L.right+'%',bottom:L.bottom+'%',outline:'3px solid #ffe6a8',boxShadow:'0 0 0 3000px #0009'});
   scene.append(frame);
  },{base:jpeg.toString('base64'),L:layout});
  await page.screenshot({path:still,type:'jpeg',quality:88});
 }
 if(x.report.review)issues.push('tipografia · '+[...x.report.unavailable,...x.report.missing].join(' '));
 return issues;
}
export async function reviewLayouts(p,plans){
 const browser=await playwright().launch({executablePath:chrome});
 const checks=new Map();
 try{
  const page=await browser.newPage();
  for(const t of plans){
   if(t.skip)continue;
   const key=hash(t.layout);
   if(!checks.has(key)){
    const problems=[];
    for(const b of board(p)){
     const issues=await measure(page,p,b,t.layout);
     if(issues.length)problems.push(b.id+' ('+issues.join(', ')+')');
    }
    checks.set(key,problems);
   }
   if(checks.get(key).length)t.skip='Revê as margens ou encurta o texto em '+checks.get(key).join(', ')+'.';
  }
 }finally{await browser.close()}
}
export async function preview(p,id,beat,primary=false){
 check(resolveTargets(id).length===1,'Seleciona um destino.');
 const b=board(p).find(b=>b.id===beat);check(b,'Plano inválido.');
 const [plan]=blueprint(p,[id],undefined,primary),layout=plan.layout;
 const filename='social-'+hash([p.edit.revision,layout,beat]).slice(0,20)+'.jpg';
 const dest=p.f('cache',filename),metaFile=dest+'.json';
 if(fs.existsSync(dest)&&fs.existsSync(metaFile)){
  try{
   const cached=JSON.parse(fs.readFileSync(metaFile,'utf8'));
   return {filename,issues:cached.issues||[],review:plan.review.includes(beat),cached:true};
  }catch{}
 }
 const browser=await playwright().launch({executablePath:chrome});
 try{
  const issues=await measure(await browser.newPage(),p,b,layout,dest);
  fs.writeFileSync(metaFile,JSON.stringify({issues}));
  return {filename,issues,review:plan.review.includes(beat)};
 }finally{await browser.close()}
}
