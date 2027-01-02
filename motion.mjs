import {lang} from './language.mjs';
import {typeCSS,typography,fallbacks,stack} from './type.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {app,rt,run,runAsync,hf,gsap,write,check,sec,defaultThreads,normalizeMotion} from './core.mjs';
const esc=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function phrases(b,fps){
 const out=[];let group=[];
 const speed=b.speed||1;
 function flush(){
  if(!group.length)return;
  const max=Math.round(b.frames/fps*1000);
  const ms=t=>Math.max(0,Math.min(max,Math.round(((t-b.start)/speed)*1000)));
  const a=ms(group[0].start),z=ms(group.at(-1).end);
  if(z>a){
   const words=group.map(w=>({text:w.text,spaceBefore:w.spaceBefore,startMs:ms(w.start),endMs:ms(w.end),...(w.speaker?{speaker:w.speaker}:{})}));
   const spCounts=new Map();
   for(const w of group)if(w.speaker)spCounts.set(w.speaker,(spCounts.get(w.speaker)||0)+1);
   const speaker=spCounts.size?[...spCounts.entries()].sort((x,y)=>y[1]-x[1])[0][0]:undefined;
   out.push({text:lang.words(group),startMs:a,endMs:z,timestampMs:a,confidence:null,words,...(speaker?{speaker}:{})});
  }
  group=[];
 }
 for(const w of b.words){
  const candidate=lang.words([...group,w]);
  if(group.length&&w.speaker&&group.at(-1).speaker&&w.speaker!==group.at(-1).speaker)flush();
  else if((group.length>=5&&/\s/u.test(candidate))||lang.units(candidate)>32)flush();
  group.push(w);if(lang.sentence(w.text))flush();
 }
 flush();return out;
}
export function props(p,b){
 const {width:w,height:h,fps}=p.cfg,s=b.captionStyle?{...p.edit.style,captionStyle:b.captionStyle}:p.edit.style;
 const brand=p.edit.brand;
 const data=(key,mime)=>brand?.[key]?'data:'+mime+';base64,'+fs.readFileSync(p.f('references',brand[key])).toString('base64'):null;
 const font=data('font','font/woff2'),logo=data('logo','image/png');
 const ratio=Math.min(w/1280,h/720),title=b.title, label=b.label;
 const size=Math.round(Math.min(104*ratio,w*.78/Math.max(3,Math.min(lang.units(title),17)*.55),w*.8/Math.max(2,lang.longest(title))/.72));
 const captions=(b.captions?phrases(b,fps):[]).map(c=>({...c,size:Math.min(Math.round(34*ratio*(h>w?1.32:1)),Math.floor(.88*w/(Math.max(1,lang.units(c.text))*.58)))}));
 const L=p.cfg.layout,box=L?{left:L.left+1,right:L.right+1,top:L.top+1,bottom:L.bottom+1,placement:b.placement||'top'}:null;
 const vertical=h>w;
 const available=box?w*(100-box.left-box.right)/100:w*.86;
 if(box)for(const c of captions)c.size=Math.round(Math.min(vertical?48:52,available*1.55/(Math.max(lang.units(c.text),1)*.62),available*.93/(Math.max(lang.longest(c.text),1)*.72)));
 const headline=Math.min(vertical?w*.17:w*.112,available/Math.max(3,lang.longest(title))/.78);
 const rows=Math.max(1,Math.ceil(lang.units(title)/12));
 const titleSize=box?Math.floor(Math.min(headline,h*(1-(box.top+box.bottom)/100)*.25/rows)):size;
 if(box){
  box.labelSize=Math.round(Math.min(w*.025,available/(Math.max(1,lang.units(label))*.85)));
  box.anchor=box.placement==='top'?box.top+(logo?9:2):box.top+(logo?9:1);
  box.captionMax=Math.min(2,Math.floor((h*(1-(box.top+box.bottom)/100)*.23)/52));
  box.align=box.placement==='right'?'flex-end':box.placement==='left'?'flex-start':'center';
  box.justify=box.placement==='top'?'flex-start':'center';
  box.textAlign=box.placement==='right'?'right':box.placement==='left'?'left':'center';
 }
 const strings=[title,label,...captions.map(c=>c.text)];
 const report=typography(font?{}:s,strings,p.language||p.cfg.lang);
 return {defaultDir:lang.direction(title||label),faceCSS:typeCSS(font?{}:s,fallbacks(report)),support:stack(report),report,w,h,fps,frames:b.frames,ratio,title,label,size:titleSize,motion:b.motion,tint:b.tint,s,captions,font,logo,box};
}
export function composition(x){
 const {w,h,frames,fps,title,label,s,ratio:r,size,captions,motion,logo,font,tint}=x;
 const duration=frames/fps;
 const box=x.box;
 const layoutCSS=box?'.stage{position:absolute;top:'+box.anchor+'%;height:'+(100-box.anchor-box.bottom-11)+'%;padding:0 '+box.right+'% 0 '+box.left+'%;align-items:'+box.align+';justify-content:'+box.justify+';text-align:'+box.textAlign+'}.title{max-width:100%;text-wrap:balance}.rule{width:11%;margin-bottom:1.7%}.label{font-size:'+box.labelSize+'px;max-width:100%;overflow-wrap:anywhere}.cap{bottom:'+box.bottom+'%;left:'+box.left+'%;width:'+(100-box.left-box.right)+'%}.cap span{max-width:100%;text-wrap:balance}.logo{top:'+box.top+'%;right:'+box.right+'%;max-height:7%}':'';
 const type=font?'Brand':s.titleFont;
 const locale=lang.locale(x.report?.locale),support=x.support||'sans-serif';
 const leading=lang.natural(title)?1.32:1.03;
 const tracking=lang.natural(title)?'normal':'-.042em';
 const direction=lang.direction(title||label);
 const capStyle=s.captionStyle||'classic';
 const capSpanCSS=capStyle==='pop'
  ?'.cap span{display:inline-block;line-height:1.34;max-width:92%;overflow-wrap:anywhere;padding:.1em .3em;text-shadow:0 3px 12px #000d,0 0 4px #000f}'
  :'.cap span{display:inline-block;line-height:1.34;max-width:92%;overflow-wrap:anywhere;padding:.13em .48em .2em;border-radius:.12em;background:'+s.paper+'eb}';
 const capWordCSS='.cap .kw{opacity:.72;transition:color .06s}.cap .kw.on{opacity:1;color:'+(s.accent||'#f5c542')+'}';
 const css=(x.faceCSS||'')+(font?'@font-face{font-family:Brand;src:url('+font+')}':'')+
 '*{box-sizing:border-box}html,body{margin:0;background:transparent;}#scene{width:'+w+'px;height:'+h+'px;overflow:hidden;position:relative}'+
 '.stage{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:0 7.1% 3%}'+
 '.title{font:normal '+size+'px/'+leading+' "'+type+'",'+support+';color:'+s.ink+';letter-spacing:'+tracking+';max-width:80%;overflow-wrap:anywhere;text-shadow:0 2px 16px #0008}'+
 '.rule{width:'+Math.round(76*r)+'px;height:'+Math.max(1,2*r)+'px;background:'+tint+';transform-origin:left center;margin-bottom:'+Math.round(20*r)+'px}'+
 '.label{font:normal '+Math.round(21*r)+'px Consolas,'+support+';letter-spacing:'+(lang.natural(label)?'normal':'.14em')+';color:'+tint+';margin-bottom:'+Math.round(15*r)+'px}'+
 '.cap{position:absolute;bottom:'+(h>w?22:9)+'%;width:100%;text-align:center;font-family:"'+(font?'Brand':s.captionFont)+'",'+support+';font-weight:600;color:'+s.ink+'}'+
 capSpanCSS+capWordCSS+
 '.logo{position:absolute;right:6%;top:7%;width:13%;max-height:12%;object-fit:contain}'+layoutCSS;
 let body='<div class="stage" dir="'+(box?'ltr':direction)+'">'+(title||label?'<div class="rule"></div>':'')+(label?'<div class="label" dir="auto">'+esc(label)+'</div>':'')+(title?'<div class="title" dir="auto">'+esc(title)+'</div>':'')+'</div>';
 if(logo)body+='<img class="logo" alt="" src="'+logo+'">';
 const isKaraoke=capStyle==='karaoke'||capStyle==='pill'||capStyle==='pop';
 const speakerPalette={S2:'#7dd3fc',S3:'#fde047',S4:'#86efac',S5:'#f9a8d4',S6:'#c4b5fd'};
 for(const [i,c] of captions.entries()){
  const inner=isKaraoke&&c.words?.length?c.words.map((wd,j)=>(j>0&&wd.spaceBefore!==false?' ':'')+'<b id="sub'+i+'w'+j+'" class="kw" style="font-weight:inherit">'+esc(wd.text)+'</b>').join(''):esc(c.text);
  const spColor=c.speaker&&speakerPalette[c.speaker]?';color:'+speakerPalette[c.speaker]:'';
  body+='<div id="sub'+i+'" class="clip cap" data-start="'+c.startMs/1000+'" data-duration="'+(c.endMs-c.startMs)/1000+'" data-track-index="2" style="font-size:'+c.size+'px'+spColor+'"><span dir="auto">'+inner+'</span></div>';
 }
 let tween='window.__timelines={};const tl=gsap.timeline({paused:true});window.__timelines["shot"]=tl;';
 const mot=normalizeMotion(motion);
 if(mot!=='static'&&(title||label)){
  const k=Math.min(1,duration/1.3);
  tween+='tl.from(".rule",{scaleX:0,duration:'+(.53*k)+',ease:"power2.out"},'+(.10*k)+');';
  if(label)tween+='tl.from(".label",{opacity:0,x:'+(box?0:-16*r)+',duration:'+(.55*k)+',ease:"sine.out"},'+(.14*k)+');';
  if(title)tween+='tl.from(".title",{opacity:0,x:'+(mot==='slide'?(box?-8:-54*r):0)+',y:'+(mot==='rise'?38*r:0)+',duration:'+(.83*k)+',ease:"power4.out"},'+(.21*k)+');';
 }
 for(const [i,c] of captions.entries()){
  tween+='tl.from("#sub'+i+' span",{opacity:0,y:'+4*r+',duration:'+Math.min(.08,(c.endMs-c.startMs)/3000)+',ease:"sine.out"},'+c.startMs/1000+');';
  if(isKaraoke&&c.words?.length){
   for(const [j,wd] of c.words.entries())tween+='tl.to("#sub'+i+'w'+j+'",{color:"'+(s.accent||'#f5c542')+'",opacity:1,duration:'+Math.max(.02,(wd.endMs-wd.startMs)/1000)+'},'+wd.startMs/1000+');';
  }
 }
 return '<!doctype html><html lang="'+locale+'"><head><meta charset="utf-8"><title>Nooncut</title><style>'+css+'</style><script src="gsap.min.js"></script></head><body><div id="scene" data-composition-id="shot" data-start="0" data-width="'+w+'" data-height="'+h+'" data-duration="'+duration+'" data-fps="'+fps+'">'+body+'</div><script>'+tween+'</script></body></html>';
}
export function needsBrowserOverlay(x){
 return Boolean(x&&(x.title||x.label||x.logo));
}
function overlaySpec(x,dir,engine){
 const file=path.join(dir,'overlay.mov');
 if(engine==='hyperframes'){
  fs.copyFileSync(gsap,path.join(dir,'gsap.min.js'));
  write(path.join(dir,'index.html'),composition(x));
  const workers=String(Math.min(4,Math.max(1,Math.floor(defaultThreads/2))));
  const a=['render','.','--fps',x.fps,'--workers',workers,'--format','mov','--output',file,'--refuse-outside-files','--quiet',...(process.env.LUME_NO_GPU==='1'?['--no-browser-gpu']:[])];
  return {bin:process.execPath,args:[hf,...a],cwd:dir,file};
 }
 check(engine==='remotion','Motor desconhecido');
 const fileProps=path.join(dir,'props.json');write(fileProps,x);
 const script=path.join(rt,'lume-scene.jsx');
 check(fs.existsSync(script),'Falta o módulo Remotion. Executa a instalação.');
 const conc=String(Math.min(4,defaultThreads));
 return {
  bin:process.execPath,
  args:[path.join(rt,'node_modules/@remotion/cli/remotion-cli.js'),'render',script,'Lume',file,
   '--props='+fileProps,'--codec=prores','--prores-profile=4444','--image-format=png','--pixel-format=yuva444p10le','--concurrency='+conc,
   ...(process.env.LUME_TEST==='1'?['--is-production=false']:[])],
  cwd:rt,file
 };
}
export function overlay(p,b,dir,engine){
 const x=props(p,b);
 if(!x.title&&!x.label&&!x.logo&&!x.captions.length)return false;
 const spec=overlaySpec(x,dir,engine);
 run(spec.bin,spec.args,spec.cwd);
 check(fs.existsSync(spec.file),'Sem camada de grafismo');return true;
}
export async function overlayAsync(p,b,dir,engine,precomputed=null){
 const x=precomputed||props(p,b);
 if(!x.title&&!x.label&&!x.logo&&!x.captions.length)return false;
 const spec=overlaySpec(x,dir,engine);
 await runAsync(spec.bin,spec.args,spec.cwd);
 check(fs.existsSync(spec.file),'Sem camada de grafismo');return true;
}
