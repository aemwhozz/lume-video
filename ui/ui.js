'use strict';
const $=id=>document.getElementById(id),v=$('player'),clone=structuredClone;
let data,e,tab='play',source=false,dirty=false,index=0,drag=null,undo=[],redo=[],msg,locked=false,active=null,wysiwygOn=true,guidesOn=false;
const SPEAKER_COLORS={S2:'#7dd3fc',S3:'#fde047',S4:'#86efac',S5:'#f9a8d4',S6:'#c4b5fd'};
const GRADE_CSS={original:'',natural:'contrast(1.03) saturate(1.03)',soft:'contrast(.96) saturate(.92) brightness(1.03)',warm:'sepia(.12) saturate(1.06)',cool:'hue-rotate(10deg) saturate(.95)',silver:'grayscale(1) contrast(1.06)'};
function cssGradeFor(d){
 const parts=[];
 if(d?.grade&&GRADE_CSS[d.grade])parts.push(GRADE_CSS[d.grade]);
 if(d?.effect==='mono')parts.push('grayscale(1)');
 else if(d?.effect==='contrast'||d?.effect==='contraste')parts.push('contrast(1.09) saturate(1.06)');
 if(typeof d?.brightness==='number'&&d.brightness!==0)parts.push('brightness('+(1+d.brightness)+')');
 if(typeof d?.contrast==='number'&&d.contrast!==1)parts.push('contrast('+d.contrast+')');
 if(typeof d?.saturation==='number'&&d.saturation!==1)parts.push('saturate('+d.saturation+')');
 return parts.join(' ');
}
// Same grouping, sizes and places as phrases() and props() in motion.mjs, so the live picture and the exported one agree.
// Shots with captions only are drawn by libass, which measures a font by its full height and not by its em.
const assSizes=new Map();
function assSize(font){
 if(!assSizes.has(font)||!assSizes.get(font)[1]){const g=document.createElement('canvas').getContext('2d');g.font='600 100px "'+font+'"';const m=g.measureText('x');assSizes.set(font,[100/(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent),document.fonts.check(g.font)])}
 return assSizes.get(font)[0];
}
function captionGroups(words){
 const out=[];let group=[];const flush=()=>{if(group.length)out.push(group);group=[]};
 for(const w of words){
  const next=tx.words([...group,w]);
  if(group.length&&w.speaker&&group.at(-1).speaker&&w.speaker!==group.at(-1).speaker)flush();
  else if((group.length>=5&&/\s/u.test(next))||tx.units(next)>32)flush();
  group.push(w);if(tx.sentence(w.text))flush();
 }
 flush();return out;
}
function textPlan(title){
 const {width:w,height:h,layout:L}=data.cfg,r=Math.min(w/1280,h/720),tall=h>w,k=$('stageOverlay').clientWidth/w;
 const left=L?L.left+1:7.1,right=L?L.right+1:7.1,bottom=L?L.bottom+1:tall?22:9,top=L?L.top+1+(e.brand?.logo?9:2):0,room=L?w*(100-left-right)/100:w*.86;
 const caption=text=>{let s=Math.min(Math.round(34*r*(tall?1.32:1)),Math.floor(.88*w/(Math.max(1,tx.units(text))*.58)));
  if(L)s=Math.round(Math.min(tall?48:52,room*1.55/(Math.max(tx.units(text),1)*.62),room*.93/(Math.max(tx.longest(text),1)*.72)));return s*k};
 const size=L?Math.floor(Math.min(tall?w*.17:w*.112,room/Math.max(3,tx.longest(title))/.78,h*(1-(L.top+L.bottom+2)/100)*.25/Math.max(1,Math.ceil(tx.units(title)/12)))):Math.round(Math.min(104*r,w*.78/Math.max(3,Math.min(tx.units(title),17)*.55),w*.8/Math.max(2,tx.longest(title))/.72));
 return {caption,title:size*k,label:(L?w*.025:21*r)*k,bottom,left:L?left:0,right:L?right:0,inset:L?top+'% '+right+'% '+(bottom+11)+'% '+left+'%':'0 7.1% 3%',placed:!!L};
}
function updateWysiwyg(t){
 const ov=$('stageOverlay'),cap=$('liveCaption'),lt=$('liveText'),lTitle=$('liveTitle'),lLabel=$('liveLabel'),lRule=$('liveRule'),bImg=$('brollImg'),safe=$('safeOverlay');
 if(!ov||!e||!data)return;
 const inFilm=tab==='play',activeOverlay=wysiwygOn&&!source&&!validReview();
 ov.hidden=!activeOverlay&&!guidesOn;
 // Fit #stageOverlay to the exact rendered <video> rect inside object-fit:contain
 const sw=v.clientWidth,sh=v.clientHeight,vw=data.cfg.width||16,vh=data.cfg.height||9;
 if(sw>0&&sh>0){
  const scale=Math.min(sw/vw,sh/vh),rw=vw*scale,rh=vh*scale;
  ov.style.left=Math.round((sw-rw)/2)+'px';ov.style.top=Math.round((sh-rh)/2)+'px';
  ov.style.width=Math.round(rw)+'px';ov.style.height=Math.round(rh)+'px';
  ov.style.right='auto';ov.style.bottom='auto';
 }
 const prof=data.profiles?.find(x=>x.id===data.cfg.target)||data.profiles?.[0];
 if(guidesOn&&prof){
  safe.hidden=false;
  safe.style.top=prof.top+'%';safe.style.bottom=prof.bottom+'%';safe.style.left=prof.left+'%';safe.style.right=prof.right+'%';
 }else safe.hidden=true;
 if(!activeOverlay){v.style.filter='';bImg.style.filter='';cap.hidden=true;lTitle.hidden=true;lLabel.hidden=true;lRule.hidden=true;bImg.hidden=true;return}
 const c=e.clips[index];
 const d=c?e.designs?.[c.id]||{}:{};
 const gradeCSS=inFilm?'':cssGradeFor(d);
 v.style.filter=gradeCSS;bImg.style.filter=gradeCSS;
 if(!inFilm&&d.asset&&/\.(png|jpg|jpeg|webp)$/i.test(d.asset)){
  const src='broll/'+encodeURIComponent(d.asset);
  if(bImg.getAttribute('src')!==src)bImg.src=src;
  bImg.hidden=false;
 }else bImg.hidden=true;
 const title=d.title||'',label=d.label||'';
 const plan=textPlan(title);lt.style.inset=plan.inset;lt.dataset.pos=plan.placed?d.placement||'top':'left';lTitle.style.fontSize=plan.title+'px';lTitle.style.maxWidth=plan.placed?'100%':'80%';lLabel.style.fontSize=plan.label+'px';
 lRule.hidden=!(title||label);lRule.style.background=d.tint||e.style.accent;
 lLabel.hidden=!label;lLabel.textContent=label;lLabel.style.color=d.tint||e.style.accent;
 lTitle.hidden=!title;lTitle.textContent=title;lTitle.style.color=e.style.ink;lTitle.style.fontFamily='"'+e.style.titleFont+'",'+data.stack;
 const showCaps=(d.captions??e.style.captions)&&c;
 if(!showCaps){cap.hidden=true;return}
 const shotWords=data.words.filter(w=>selected(c,w)).map(w=>({...w,text:e.corrections?.[w.id]||w.text}));
 const chunk=captionGroups(shotWords).find(g=>g[0].start<=t&&g.at(-1).end>t);
 if(!chunk){cap.hidden=true;return}
 Object.assign(cap.style,{fontSize:plan.caption(tx.words(chunk))*(title||label||e.brand?.logo?1:assSize(e.style.captionFont))+'px',bottom:plan.bottom+'%',left:plan.left+'%',right:plan.right+'%'});
 const capStyle=d.captionStyle||e.style.captionStyle||'classic';
 const isKaraoke=capStyle==='karaoke'||capStyle==='pill'||capStyle==='pop';
 const span=el('span');
 span.style.fontFamily='"'+e.style.captionFont+'",'+data.stack;
 const sp=chunk[0]?.speaker;
 span.style.color=sp&&SPEAKER_COLORS[sp]?SPEAKER_COLORS[sp]:e.style.ink;
 span.style.background=capStyle==='pop'?'transparent':e.style.paper+'eb';if(capStyle==='pop')span.style.textShadow='0 3px 12px #000d,0 0 4px #000f';
 for(let j=0;j<chunk.length;j++){
  const w=chunk[j];
  const node=el('b',((j>0&&w.spaceBefore!==false)?' ':'')+w.text,!isKaraoke?'':w.start<=t?'kw on':'kw');
  node.style.fontWeight='inherit';
  if(isKaraoke&&w.start<=t)node.style.color=e.style.accent||'#f5c542';
  span.append(node);
 }
 cap.replaceChildren(span);
 cap.hidden=false;
}
const digits=n=>String(n).padStart(2,'0');
const clock=s=>digits(Math.floor(s/60))+':'+digits(Math.floor(s%60))+'.'+String(Math.floor((s%1)*100)).padStart(2,'0');
const sec=t=>Math.round(t*1000)/1000;
const mid=w=>(w.start+w.end)/2,selected=(c,w)=>mid(w)>=c.start&&mid(w)<c.end;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(cls==='spoken'){n.dir='auto';n.style.fontFamily='"'+e.style.captionFont+'",'+data.stack}if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(label,fn,cls)=>{const b=el('button',label,cls);b.onclick=fn;return b};
const row=(...nodes)=>{const r=el('div',null,'row');r.append(...nodes);return r};
const inPlay=()=>tab==='play';
const validReview=()=>tab==='review'&&data.gates.render&&v.getAttribute('src')?.startsWith('review');
function show(text,stay=false){$('message').textContent=text;$('message').hidden=false;clearTimeout(msg);if(!stay)msg=setTimeout(()=>$('message').hidden=true,4600)}
async function api(route,body){
 const r=await fetch(route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const j=await r.json();if(!r.ok)throw Error(T(j.error));return j;
}
const tx=window.lumeText;
const line=b=>tx.words(data.words.filter(w=>selected(b,w)).map(w=>({...w,text:e.corrections?.[w.id]||w.text})));
// Mirrors outputTimes() in core.mjs: a transition overlaps the previous shot.
function beats(){
 const fps=data.cfg.fps;let end=0,prev=0;
 return e.clips.map((c,i)=>{
  const d=e.designs?.[c.id]||{},speed=d.speed||1,frames=Math.max(1,Math.round(((c.end-c.start)/speed)*fps));
  const overlap=i&&d.transition&&d.transition!=='none'?Math.max(0,Math.min(Math.round((d.transitionDuration||.35)*fps),Math.floor(prev/2),Math.floor(frames/2))):0;
  const at=(end-overlap)/fps;end+=frames-overlap;prev=frames;
  return {...c,at,len:frames/fps,speed};
 });
}
const edited=()=>{const b=beats().at(-1);return b.at+b.len};
function toSource(t){
 if(!validReview())return t;
 const a=beats(),b=a.find(x=>x.at+x.len>t)||a.at(-1);
 return Math.min(b.end,b.start+(t-b.at)*(b.speed||1));
}
function toTimeline(t){const b=beats().find(x=>t>=x.start&&t<x.end);return b?b.at+(t-b.start)/(b.speed||1):null}
function jump(t,exact=false,shotIdx=null){
 let i=shotIdx;
 if(i===null||i===undefined||i<0||i>=e.clips.length){
  i=e.clips.findIndex(x=>t>=x.start&&t<x.end);
  if(i<0)i=e.clips.findIndex(x=>x.end>t);
  if(i<0)i=e.clips.length-1;
 }
 index=i;
 if(validReview())v.currentTime=shotIdx!==null?beats()[index].at:(toTimeline(t)??beats()[index].at);
 else{if(exact)source=true;v.currentTime=source?t:Math.max(e.clips[index].start,Math.min(e.clips[index].end,t))}
 highlight();
}
function locate(){
 const value=$('findShot').value.trim();
 if(!value)return;
 const norm=tx.search;
 const list=beats().filter(b=>b.id===value||(norm(value)&&norm(line(b)).includes(norm(value)))||data.words.some(w=>w.id===value&&selected(b,w)));
 if(!list.length)return show(T('No matches in the current edit.'));
 const b=list.find(b=>b.start>e.clips[index].start)||list[0];
 const w=data.words.find(w=>selected(b,w)&&(w.id===value||norm(w.text).includes(norm(value))))||data.words.find(w=>selected(b,w));
 v.pause();jump(w?.start??b.start);
 const target=tab==='cut'&&w?$(w.id):[...$('side').querySelectorAll('[data-beat]')].find(x=>x.dataset.beat===b.id);
 if(target){target.scrollIntoView({block:'center'});target.animate([{background:'#806848'},{}],{duration:960})}
 show(b.id+' · '+list.length+T(' match(es)'));
}
$('findNext').onclick=locate;
$('findShot').onkeydown=event=>{if(event.key==='Enter')locate()};
function highlight(){
 document.body.dataset.beat=e.clips[index]?.id||'';document.body.dataset.stage=tab;
 $('mode').textContent=inPlay()?T('Live'):validReview()?T('Review'):source?'Original':T('Edit');
 $('switch').textContent=source?T('View edit'):T('View original');$('switch').disabled=validReview()||inPlay();
 $('selection').textContent=T('Shot ')+digits(index+1)+' / '+digits(e.clips.length);
 document.querySelectorAll('.clip').forEach((n,i)=>{n.classList.toggle('selected',i===index);n.setAttribute('aria-pressed',String(i===index))});
}
let rafId=0;
function renderFrame(){
 if(!e)return;
 if(inPlay())return;
 let t=toSource(v.currentTime);
 const c=e.clips[index];
 if(!source&&!drag&&!validReview()&&!v.paused){
  if(t>=c.end-.002){
   if(index===e.clips.length-1){v.pause();v.currentTime=c.end;return}
   const next=e.clips[++index];
   if(Math.abs(next.start-t)>.015)v.currentTime=next.start;
   highlight();
  }else if(t<c.start-.02)v.currentTime=c.start;
 }else if(!drag&&validReview()){
  const a=beats(),i=a.findIndex(b=>v.currentTime>=b.at&&v.currentTime<b.at+b.len);if(i>=0&&i!==index){index=i;highlight()}
 }else if(!drag&&source){
  const i=e.clips.findIndex(c=>t>=c.start&&t<c.end);if(i>=0&&i!==index){index=i;highlight()}
 }
 $('needle').style.left=Math.min(100,100*t/data.cfg.duration)+'%';
 const curBeat=beats()[index];
 const editNow=curBeat&&t>=curBeat.start&&t<=curBeat.end?curBeat.at+(t-curBeat.start)/(curBeat.speed||1):toTimeline(t)??(index===e.clips.length-1?edited():0);
 const now=validReview()?v.currentTime:source?t:editNow;
 $('clock').textContent=clock(now)+' / '+clock(source?data.cfg.duration:edited());
 const id=data.words.find(w=>w.start<=t&&w.end>t)?.id;
 if(active!==id){if(active)$(active)?.classList.remove('active');if(id)$(id)?.classList.add('active');active=id}
 updateWysiwyg(t);
}
function tick(){
 renderFrame();
 if(!v.paused&&!v.ended){rafId=requestAnimationFrame(tick)}else{rafId=0}
}
function startTick(){if(!rafId)rafId=requestAnimationFrame(tick)}
function play(){if(inPlay())return program.playing?program.pause():program.play();if(!v.paused)return v.pause();v.playbackRate=1;const lastClip=e.clips.at(-1);if(v.ended||(!source&&index===e.clips.length-1&&toSource(v.currentTime)>=lastClip.end-.01))jump(source?0:e.clips[0].start,false,0);v.play().catch(err=>show(err.message))}
function remember(){undo.push(clone(e));if(undo.length>75)undo.shift();redo=[]}
function mark(){dirty=true;$('saved').textContent=T('Unsaved');$('save').disabled=false;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function after(){index=Math.min(index,e.clips.length-1);mark();paint();showFilm();panel()}
function travel(from,to){
 if(locked)return;
 // Steps that an agent has since replaced no longer change anything, so they are passed over.
 while(from.length&&!lumeMerge(e,from.at(-1),e).changed)from.pop();
 if(!from.length){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;return}
 to.push(clone(e));e=from.pop();e.revision=data.edit.revision;after();
}
function draw(){
 const canvas=$('wave'),W=canvas.width=Math.round($('track').clientWidth),H=canvas.height=62;
 const context=canvas.getContext('2d'),w=data.wave;
 for(let x=0;x<W;x+=2){
  let amp=0;for(let i=Math.floor(w.length*x/W);i<Math.ceil((x+2)*w.length/W);i++)amp=Math.max(amp,w[i]||0);
  const a=Math.max(1,Math.pow(amp,.62)*29),t=x/W*data.cfg.duration;
  context.fillStyle=e.clips.some(c=>t>=c.start&&t<c.end)?'#c6c6c4':'#4c4d4e';context.fillRect(x,H/2-a,1.25,a*2);
 }
 if(Array.isArray(e.score?.beats))for(const beat of e.score.beats){
  const b=beats().find(b=>beat>=b.at&&beat<b.at+b.len);
  if(b){context.fillStyle='#ceab74';context.fillRect((b.start+beat-b.at)/data.cfg.duration*W,0,1,62)}
 }
}
function pos(ev){const rect=$('track').getBoundingClientRect();return sec(Math.max(0,Math.min(1,(ev.clientX-rect.left)/rect.width))*data.cfg.duration)}
function paint(){
 $('track').style.width=100*+$('zoom').value+'%';
 const r=$('ruler'),cs=$('clips'),d=data.cfg.duration;r.replaceChildren();cs.replaceChildren();
 const n=Math.max(2,Math.floor($('track').clientWidth/100));
 for(let j=0;j<n;j++){const l=el('span',clock(j*d/n).slice(0,5));l.style.left=100*j/n+'%';r.append(l)}
 e.clips.forEach((c,i)=>{
  const div=el('div',null,'clip');div.style.left=c.start/d*100+'%';div.style.width=(c.end-c.start)/d*100+'%';
  div.tabIndex=0;div.setAttribute('role','button');div.dataset.beat=c.id;
  div.setAttribute('aria-label',T('Shot ')+c.id+' · '+(line(c)||clock(c.start)));
  div.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();ev.stopPropagation();v.pause();jump(c.start,false,i)}};
  div.onclick=ev=>{ev.stopPropagation();if(locked)return;v.pause();jump(c.start,false,i)};
  div.title=clock(c.start)+' – '+clock(c.end);div.append(el('span',digits(i+1)+'   '+(line(c)||c.id)));
  for(const edge of ['left','right']){
   const h=el('div',null,'handle '+edge);h.onpointerdown=ev=>{
    ev.stopPropagation();if(locked||tab!=='cut')return;
    v.pause();remember();index=i;drag={i,edge,start:c.start,offset:e.designs[c.id]?.offset};$('track').setPointerCapture(ev.pointerId);
   };div.append(h);
  }
  cs.append(div);
 });
 $('summary').textContent=d.toFixed(2)+' s  →  '+edited().toFixed(2)+' s   ·   '+e.clips.length+T(' shots');
 $('hint').textContent=tab==='cut'?T('Drag handles to trim each shot. Press Space to play.'):T('Select a shot to jump to its speech.');
 draw();highlight();
}
$('track').onpointerdown=ev=>{if(e&&!locked){v.pause();jump(pos(ev),source)}};
$('track').onpointermove=ev=>{
 if(!drag)return;const {i,edge}=drag,c=e.clips[i],t=pos(ev);
 let minStart=0,maxEnd=data.cfg.duration;
 if(!c.repeat){
  for(const other of e.clips){
   if(other.id===c.id||other.repeat)continue;
   if(other.end<=c.start+.001)minStart=Math.max(minStart,other.end);
   if(other.start>=c.end-.001)maxEnd=Math.min(maxEnd,other.start);
  }
 }
 if(edge==='left'){c.start=sec(Math.max(minStart,Math.min(t,c.end-.08)));followStart(c.id,c.start-drag.start,drag.offset)}
 else c.end=sec(Math.min(maxEnd,Math.max(t,c.start+.08)));
 v.currentTime=edge==='left'?c.start:c.end;mark();paint();
};
$('track').onpointerup=$('track').onpointercancel=()=>{if(drag){drag=null;after()}};

// ---------- Timeline. The film in its own time, played live from the edit. ----------
let program,picked=null,slide=null,filmKey='';
const colours={shot:'#3f4a55',overlay:'#57456b',sound:'#31584c',score:'#6b5430'};
const splitBox={pip:[.68,.68,.28,.28],'split-left':[0,0,.5,1],'split-right':[.5,0,.5,1],overlay:[0,0,1,1]};
function film(){
 const fps=data.cfg.fps,list=beats();let prev=null;
 const shots=list.map(b=>{
  const d=e.designs?.[b.id]||{},end=prev?prev.at+prev.len:0,overlap=prev?Math.max(0,end-b.at):0;prev=b;
  return {id:b.id,start:b.start,at:b.at,length:b.len,speed:b.speed,overlap:overlap<.5/fps?0:overlap,transition:d.transition||'none',asset:d.asset||'',offset:d.offset||0,focus:d.focus||(data.cfg.target?[.5,.5]:null),gainDb:d.gainDb||0,
   // How far the recording is heard before and after its own picture, in source seconds, with the limits of the render.
   lead:data.cfg.sound?Math.min(d.audioLead||0,b.start,b.at*b.speed):0,trail:data.cfg.sound?Math.min(d.audioTrail||0,Math.max(0,data.cfg.duration-b.end)):0,filter:cssGradeFor(d)};
 });
 const speech=[];
 for(const b of list)for(const w of data.words)if(selected(b,w)){const a=b.at+(w.start-b.start)/b.speed,z=b.at+(w.end-b.start)/b.speed,last=speech.at(-1);if(last&&a-last[1]<.5)last[1]=Math.max(last[1],z);else speech.push([a,z])}
 return {shots,take:data.cfg.sha.slice(0,12),stamps:data.stamps,seconds:edited(),voiced:data.cfg.sound,voice:e.mix?.voice||'original',speech,
  overlays:(e.overlays||[]).map(o=>{const [x,y,width,height]=splitBox[o.mode||'pip']||splitBox.pip;return {...o,box:{x:o.x??x,y:o.y??y,width:o.width??width,height:o.height??height}}}),
  sounds:(e.audioTracks||[]).map(a=>({...a,url:'sound/'+encodeURIComponent(a.asset)+'?'+(data.stamps[a.asset]||'')})),
  score:e.score?{url:'score?'+(data.stamps[e.score.file]||''),gain:e.score.gain||0,offset:e.score.offset||0,name:e.score.file}:null};
}
let current=null;
function showFilm(){
 if(!inPlay())return;
 current=film();program.size(data.cfg.width,data.cfg.height);
 const key=JSON.stringify([current,e.style,e.designs,data.cfg.sha]);
 if(key!==filmKey){filmKey=key;program.update(current)}else program.seek(program.time);
 if(picked&&!current.sounds.some(s=>s.id===picked))picked=null;
 paintFilm();
}
function filmFrame(t,i){
 if(!current)return;
 const b=current.shots[i];if(!b)return;
 if(i!==index){index=i;markShot();if(!program.playing&&!picked&&!$('side').contains(document.activeElement))panel()}
 $('clock').textContent=clock(t)+' / '+clock(current.seconds);
 $('rowNeedle').style.left=100*t/current.seconds+'%';
 const box=$('score'),x=$('rows').clientWidth*t/current.seconds;if(program.playing&&(x<box.scrollLeft||x>box.scrollLeft+box.clientWidth-30))box.scrollLeft=Math.max(0,x-60);
 updateWysiwyg(b.start+(t-b.at)*b.speed);
}
function filmState(what){
 if(what==='sound')return inPlay()&&paintFilm();
 $('play').textContent=program.playing?'Ⅱ':'▶';
 if(what==='pause'&&!picked&&!$('side').contains(document.activeElement))panel();
}
const stepShot=by=>{program.pause();const t=program.time,list=current.shots,i=list.findLastIndex(s=>s.at<=t+.001);program.seek(list[Math.max(0,Math.min(list.length-1,by<0&&t-list[i].at>.6?i:i+by))].at)};
function markShot(){
 document.body.dataset.beat=e.clips[index]?.id||'';$('selection').textContent=T('Shot ')+digits(index+1)+' / '+digits(e.clips.length);
 document.querySelectorAll('#lanes .shotBlock').forEach((n,i)=>n.classList.toggle('selected',i===index&&!picked));
}
// Long shots show what happens along them. One hidden player steps through the footage and every frame is kept.
const reel=new Map();let reelPlayer,reelRun=0;
async function filmstrip(list){
 const run=++reelRun,tall=54,wide=Math.round(tall*Math.min(1.9,data.cfg.width/data.cfg.height)),src='preview?'+current.take,jobs=[];
 for(const [node,s] of list){
  const room=node.clientWidth,n=Math.min(60,Math.floor(room/wide));if(n<2)continue;
  const c=el('canvas',null,'strip');c.width=room;c.height=tall;node.prepend(c);
  for(let k=0;k<=n;k++)jobs.push({c,x:k*wide,t:Math.min(s.start+s.length*s.speed-.05,s.start+(k+.5)*wide/room*s.length*s.speed)});
 }
 const put=(j,frame)=>j.c.getContext('2d').drawImage(frame,j.x,0);
 for(const j of jobs){
  const key=src+Math.round(j.t*5)+'x'+wide;if(reel.has(key)){put(j,reel.get(key));continue}
  if(!reelPlayer){reelPlayer=el('video');reelPlayer.muted=true;reelPlayer.preload='auto'}
  if(reelPlayer.getAttribute('src')!==src){reelPlayer.src=src;reel.clear()}
  await new Promise(done=>{reelPlayer.onseeked=reelPlayer.onerror=done;reelPlayer.currentTime=j.t;setTimeout(done,1500)});
  if(run!==reelRun)return;
  const vw=reelPlayer.videoWidth,vh=reelPlayer.videoHeight;if(!vw)return;
  const frame=el('canvas'),k=Math.max(wide/vw,tall/vh);frame.width=wide;frame.height=tall;frame.getContext('2d').drawImage(reelPlayer,(wide-vw*k)/2,(tall-vh*k)/2,vw*k,vh*k);
  reel.set(key,frame);put(j,frame);
 }
}
/** Packs blocks that overlap in time into as few rows as possible. */
function pack(list){const rows=[];for(const item of [...list].sort((a,b)=>a.at-b.at)){let row=rows.find(r=>r.at(-1).at+r.at(-1).length<=item.at+.001);if(!row)rows.push(row=[]);row.push(item)}return rows}
function paintFilm(){
 const total=current.seconds,rows=$('rows'),lanes=$('lanes'),place=(n,at,len)=>{n.style.left=at/total*100+'%';n.style.width=len/total*100+'%'};
 rows.style.width=100*+$('zoom').value+'%';lanes.replaceChildren();$('rowRuler').replaceChildren();
 const step=[.1,.25,.5,1,2,5,10,15,30,60,120,300,600].find(n=>n/total*rows.clientWidth>=72)||1200;
 for(let t=0;t<total-step*.4;t+=step){const l=el('span',clock(t+.0001).slice(0,step<1?8:5));l.style.left=100*t/total+'%';$('rowRuler').append(l)}
 const lane=(name,cls)=>{const n=el('div',null,'lane '+cls);n.dataset.name=name;n.append(el('i',T(name),'laneName'));lanes.append(n);return n};
 const block=(kind,id,at,len,text)=>{const n=el('div',null,'block '+kind+'Block');n.dataset.id=id;n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',text+' · '+clock(at));n.title=text+' · '+clock(at)+' – '+clock(at+len);n.style.background=colours[kind];place(n,at,len);n.append(el('span',text));return n};
 const wave=(n,s,len)=>{
  const peaks=program.peaks(s);if(!peaks){if(program.error(s))n.classList.add('broken');return}
  const c=el('canvas'),W=c.width=Math.max(8,Math.min(4000,Math.round(rows.clientWidth*len/total))),H=c.height=34,g=c.getContext('2d'),from=(s.start||s.offset||0)*100;g.fillStyle='#ffffff8c';
  for(let x=0;x<W;x+=2){let top=0;for(let k=Math.floor(from+x/W*len*100);k<=from+(x+2)/W*len*100;k++)top=Math.max(top,peaks[k]||0);const h=Math.max(1,top**.6*H*.92);g.fillRect(x,(H-h)/2,1.3,h)}n.prepend(c);
 };
 const picture=lane('Video','picture'),strips=[];
 current.shots.forEach((s,i)=>{
  const b=beats()[i],saved=data.beats.find(x=>x.id===s.id),n=block('shot',s.id,s.at,s.length,e.designs[s.id]?.title||line(b)||s.id);
  if(saved?.still){n.style.backgroundImage='linear-gradient(#0006,#0006),url('+saved.still+')'}
  if(!s.asset)strips.push([n,s]);
  if(s.overlap){const j=el('b','','joint');j.title=T(s.transition);j.style.width=s.overlap/s.length*100+'%';n.append(j)}
  n.onpointerdown=ev=>{ev.stopPropagation();picked=null;program.pause();program.seek(s.at+.001);index=i;markShot();panel()};
  n.onkeydown=ev=>{if(ev.key==='Enter'){picked=null;program.seek(s.at);panel()}};picture.append(n);
 });
 for(const row of pack(current.overlays.map(o=>({...o,at:o.start,length:o.end-o.start})))){const l=lane('Overlay','small');for(const o of row)l.append(block('overlay',o.id,o.at,o.length,o.asset))}
 if(current.score){const l=lane('Music','audio'),n=block('score','score',0,total,current.score.name);wave(n,current.score,total);l.append(n)}
 for(const row of pack(current.sounds.map(s=>({...s,length:Math.min(program.length(s)||.1,Math.max(.05,total-s.at))})))){
  const l=lane('Sound','audio');
  for(const s of row){
   // A sound after the last frame is never heard. It waits at the edge, marked, so it can be dragged back.
   const past=s.at>=total,from=past?total-.05:s.at,n=block('sound',s.id,from,s.length,s.asset.replace(/\.[^.]+$/,''));wave(n,s,s.length);if(s.cue)n.title=s.cue;if(past){n.classList.add('past');n.title=T('This sound starts at ')+clock(s.at)+T(', after the end of the film. Drag it back or remove it.')}n.classList.toggle('selected',picked===s.id);
   n.onpointerdown=ev=>{ev.stopPropagation();if(locked)return;program.pause();picked=s.id;slide={id:s.id,x:ev.clientX,at:from,moved:false,node:n,pointer:ev.pointerId};n.setPointerCapture(ev.pointerId);document.querySelectorAll('#lanes .selected').forEach(x=>x.classList.remove('selected'));n.classList.add('selected');panel()};
   n.onpointermove=ev=>{if(slide?.id!==s.id)return;const by=(ev.clientX-slide.x)/rows.clientWidth*total;if(!slide.moved&&Math.abs(ev.clientX-slide.x)<3)return;slide.moved=true;slide.to=sec(Math.max(0,Math.min(total-.05,slide.at+by)));n.style.left=slide.to/total*100+'%';$('hint').textContent=clock(slide.to)};
   n.onpointerup=n.onpointercancel=()=>{const d=slide;slide=null;if(d?.moved){remember();e.audioTracks.find(a=>a.id===d.id).at=d.to;after()}};
   n.onkeydown=ev=>{if(ev.key==='Enter'){picked=s.id;program.seek(s.at);panel()}};l.append(n);
  }
 }
 filmstrip(strips);
 $('summary').textContent=total.toFixed(2)+' s   ·   '+e.clips.length+(e.clips.length===1?T(' shot'):T(' shots'))+'   ·   '+current.sounds.length+(current.sounds.length===1?T(' sound'):T(' sounds'));
 $('hint').textContent=T('Press Space to play. Drag a sound to move it.');markShot();
}
$('rows').onpointerdown=ev=>{if(!current||locked)return;const box=$('rows').getBoundingClientRect(),to=x=>program.seek(Math.max(0,Math.min(1,(x-box.left)/box.width))*current.seconds);to(ev.clientX);$('rows').setPointerCapture(ev.pointerId);$('rows').onpointermove=m=>{if(!slide)to(m.clientX)};$('rows').onpointerup=$('rows').onpointercancel=()=>{$('rows').onpointermove=null}};
function dropSound(id){if(!(e.audioTracks||[]).some(a=>a.id===id))return;remember();e.audioTracks=e.audioTracks.filter(a=>a.id!==id);picked=null;after()}
/** Points at what the newest version changed, so a request is easy to check. */
function flashChanges(was){
 if(!inPlay())return 0;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ids=[];
 for(const c of e.clips){const o=was.clips.find(x=>x.id===c.id);if(!o||!same([o,was.designs?.[c.id]||{}],[c,e.designs?.[c.id]||{}]))ids.push(c.id)}
 for(const key of ['audioTracks','overlays'])for(const a of e[key]||[])if(!same((was[key]||[]).find(x=>x.id===a.id),a))ids.push(a.id);
 const gone=[['clips',was.clips],['audioTracks',was.audioTracks||[]],['overlays',was.overlays||[]]].reduce((n,[k,l])=>n+l.filter(a=>!(e[k]||[]).some(x=>x.id===a.id)).length,0);
 for(const n of document.querySelectorAll('#lanes .block'))if(ids.includes(n.dataset.id))n.animate([{outline:'3px solid #debb87'},{outline:'3px solid #debb8700'}],{duration:2600});
 return ids.length+gone;
}
async function tellAgent(note){
 await save();
 const state=await api('send',{revision:e.revision,note,...(e.clips[index]?{beat:e.clips[index].id}:{}),...(inPlay()?{at:sec(program.time),...(picked?{track:picked}:{})}:{})});
 show(state.listening?T('Sent to your agent.'):T('Sent. Your agent gets it the next time it checks. Write “check Nooncut” in the chat to speed it up.'));
}
let asking='';
function filmPanel(side,actions){
 const ask=el('textarea');ask.rows=3;ask.maxLength=2000;ask.dir='auto';ask.value=asking;ask.placeholder=T('Ask for a change at this moment…');ask.setAttribute('aria-label',T('Ask your agent for a change'));ask.oninput=()=>asking=ask.value;
 const sendIt=button(T('Send to agent'),async()=>{if(!ask.value.trim())return ask.focus();sendIt.disabled=true;try{await tellAgent(ask.value);asking=ask.value=''}catch(err){show(err.message)}finally{sendIt.disabled=false}});
 side.append(el('p',T('Every change lands here, in this same project. Play it as often as you like. A video file is only made when you export.'),'guide'),ask,sendIt);ask.className='ask';
 const sound=(e.audioTracks||[]).find(a=>a.id===picked),c=e.clips[index];
 const box=el('div',null,'picked');side.append(box);
 if(sound){
  const change=(k,x)=>{sound[k]=x;after()},gain=field(T('Volume (dB)'),sound.gainDb||0,'number',x=>change('gainDb',Math.max(-30,Math.min(12,+x||0)))),at=field(T('Starts at (s)'),sound.at,'number',x=>change('at',sec(Math.max(0,+x||0))));
  const why=field(T('What on screen makes it'),sound.cue||'','text',x=>{if(x.trim())sound.cue=x.trim();else delete sound.cue;after()});why.lastChild.maxLength=200;why.lastChild.placeholder=T('The knife on the board…');
  const wrong=button(T('Doesn’t fit the picture'),async()=>{wrong.disabled=true;try{await tellAgent('The sound “'+sound.id+'” (it starts at '+sec(sound.at)+' s) does not fit the picture. Look at the frame there, then find or make a sound that belongs to what is on screen, show what makes it, or remove it.')}catch(err){show(err.message)}finally{wrong.disabled=false}},'wide');
  Object.assign(gain.lastChild,{min:-30,max:12,step:.5});Object.assign(at.lastChild,{min:0,step:.01});
  box.append(el('h3',T('Sound · ')+sound.asset.replace(/\.[^.]+$/,'')),row(at,gain),row(why),row(wrong,button(T('Remove sound'),()=>dropSound(sound.id)),button(T('Done'),()=>{picked=null;markShot();panel()})));
 }else if(c){
  const d=e.designs[c.id]||{},put=(k,x)=>{e.designs[c.id]={...e.designs[c.id],[k]:x};after()};
  box.append(el('h3',T('Shot ')+(index+1)+(line(c)?' · '+line(c).slice(0,80):'')),row(field(T('Title'),d.title||'','text',x=>put('title',x))));
  if(index){const len=field(T('Join length (s)'),d.transitionDuration||.35,'number',x=>put('transitionDuration',Math.max(.1,Math.min(1.5,+x||.35))));Object.assign(len.lastChild,{min:.1,max:1.5,step:.05});box.append(row(field(T('Join with the shot before'),d.transition||'none',data.transitions,x=>put('transition',x)),len))}
 }
 side.append(el('p',T('Titles and captions move when the video is exported. Here they show their text, place and time.'),'guide'));
 actions.append(button(data.gates.render&&!dirty?T('Open exported video'):T('Export video'),()=>data.gates.render&&!dirty?go('review'):exportFilm(),'white'));
}
async function exportFilm(){
 if(!confirm(T('Approve this version and make the video file?')))return;
 if(!data.gates.board||dirty)if(!await operate('approve',{stage:'all',quiet:true}))return;
 await operate('render',{engine:'hyperframes',master:false},T('Making the video file…'));
}
const fresh=()=> 'm'+crypto.randomUUID().slice(0,10);
const movingAsset=d=>!!d?.asset&&/\.(mp4|mov|webm|mkv|m4v)$/i.test(d.asset);
// Trimming the head of a shot keeps its B-roll in sync, as the agent's trim does.
function followStart(id,delta,offset=e.designs[id]?.offset){
 const d=e.designs[id];
 if(movingAsset(d)&&delta)d.offset=sec(Math.max(0,(offset||0)+delta));
 else if(movingAsset(d)&&offset!==undefined)d.offset=offset;
}
// The second half keeps the look, the B-roll position and the L-cut tail.
function inherit(from,id,delta,at){
 const d=e.designs[from];
 if(d){
  const {transition:_tr,transitionDuration:_td,audioLead:_al,audioTrail:_at,...rest}=d;
  e.designs[id]={...rest,label:'',title:'',...(_at!==undefined?{audioTrail:_at}:{}),...(movingAsset(d)?{offset:sec((d.offset||0)+delta)}:{})};
  delete d.audioTrail;
 }
 for(const n of e.notes)if(n.beat===from&&n.source>=at)n.beat=id;
}
function split(){
 const c=e.clips[index],t=sec(v.currentTime);if(t-c.start<.08||c.end-t<.08)return show(T('Pick a point inside the shot.'));
 remember();const id=fresh();e.clips.splice(index+1,0,{start:t,end:c.end,id,...(c.repeat?{repeat:true}:{})});c.end=t;
 inherit(c.id,id,t-c.start,t);
 index++;after();
}
function remove(){
 if(e.clips.length===1)return show(T('Keep at least one shot.'));
 remember();e.clips.splice(index,1);after();jump(e.clips[index].start,false,index);
}
function moveShot(delta){
 const target=index+delta;
 if(target<0||target>=e.clips.length)return;
 remember();
 const [item]=e.clips.splice(index,1);
 e.clips.splice(target,0,item);
 index=target;
 after();
}
function toggle(w){
 if(locked)return;v.pause();let follow=()=>{};const clips=clone(e.clips),i=clips.findIndex(c=>!c.repeat&&selected(c,w));
 if(i<0){
  const sorted=clips.filter(c=>!c.repeat).sort((a,b)=>a.start-b.start);
  const prev=sorted.findLast(c=>c.end<=mid(w)),next=sorted.find(c=>c.start>=mid(w));
  const start=Math.max(prev?.end??0,w.start),end=Math.min(next?.start??data.cfg.duration,w.end);
  if(end-start<.04)return show(T('Adjust the shot boundary to restore this word.'));
  if(prev&&start-prev.end<.025)prev.end=end;
  else if(next&&next.start-end<.025){const {id,start:old}=next;follow=()=>followStart(id,start-old);next.start=start}
  else clips.push({id:fresh(),start,end});
 }else{
  const c=clips[i],parts=[];
  if(w.start-c.start>.06)parts.push({...c,end:w.start});
  if(c.end-w.end>.06){
   const id=parts.length?fresh():c.id;
   follow=()=>id===c.id?followStart(id,w.end-c.start):inherit(c.id,id,w.end-c.start,w.end);
   parts.push({...c,id,start:w.end});
  }
  clips.splice(i,1,...parts);
 }
 if(!clips.length)return show(T('Keep at least one shot.'));
 remember();e.clips=clips;follow();after();jump(w.start);
}
function field(key,value,type,change){
 const label=el('label',key),select=Array.isArray(type),f=el(select?'select':'input');
 f.setAttribute('aria-label',key);
 if(select)for(const x of type)f.append(new Option(T(x||'Original'),x));
 else f.type=type;
 if(type==='checkbox')f.checked=value;else f.value=value;
 f.onchange=()=>{remember();change(type==='checkbox'?f.checked:f.value);mark()};label.append(f);return label;
}
let lastDelivery=null,network='instagram-reels',shotIndex=0;
function socialPanel(side){
 const box=el('div',null,'social');
 box.append(el('h3',T('Compose for social')),el('p',T('Fit each shot to the destination screen. The gold line marks the area for text and logo.'),'guide'));
 const select=(name,list,value)=>{
  const s=el('select');s.setAttribute('aria-label',name);
  for(const [id,label] of list)s.append(new Option(label,id));
  s.value=value;return s;
 };
 const dest=select(T('Destination'),data.profiles.map(p=>[p.id,p.name]),network);
 shotIndex=Math.min(shotIndex,data.beats.length-1);
 const num=select(T('Shot'),data.beats.map((b,i)=>[i,T('Shot ')+(i+1)]),shotIndex);
 const selectors=el('div',null,'social-choice');selectors.append(dest,num);
 const form=el('div',null,'creative');box.append(selectors,form);
 let modified=false;
 function compose(){
  modified=false;form.replaceChildren();
  const p=data.profiles.find(p=>p.id===network),b=data.beats[shotIndex];
  const d={focus:b.focus,placement:b.placement,...data.plan.layouts[p.shape]?.[b.id],...data.plan.targets[p.id]?.[b.id]};
  const asset=select(T('Image or video'),[['',T('Original recording')],...data.assets.map(n=>[n,n])],d.asset??b.asset);
  const pos=select(T('Title on screen'),[['top',T('At the top')],['left',T('On the left')],['center',T('In the centre')],['right',T('On the right')]],d.placement||(p.height>p.width?'top':'left'));
  const title=el('input');title.value=d.title??b.title;title.placeholder=T('Title');title.maxLength=68;
  const label=el('input');label.value=d.label??b.label;label.placeholder=T('Label');label.maxLength=40;
  const control=(name,node)=>{node.setAttribute('aria-label',name);const t=el('label',name);t.append(node);return t};
  const slider=(n,value)=>{
   const f=el('input');f.type='range';f.min=0;f.max=100;f.value=Math.round(value*100);
   const l=control(n+' · '+f.value+'%',f);f.oninput=()=>l.firstChild.nodeValue=n+' · '+f.value+'%';return l;
  };
  const focus=String(d.focus??'0.5,0.5').split(',');
  const x=slider(T('Focus X'),+focus[0]),y=slider(T('Focus Y'),+focus[1]);
  const img=el('img',null,'native');img.alt=T('Layout for ')+p.name+T(' with guides');img.hidden=true;
  const status=el('p','','guide'),preview=async()=>{
   if(locked)return;
   status.textContent=T('Preparing the frame…');form.inert=true;
   try{
    const r=await api('frame',{revision:e.revision,target:p.id,beat:b.id});
    img.src=r.filename+'?v='+Date.now();img.hidden=false;
    status.className=r.review||r.issues.length?'warn':'guide';
    status.textContent=r.issues.length?T('Check the area of ')+r.issues.map(T).join(', '):r.review?T('The crop removes much of the picture. Pick another shot or confirm the focus.'):T('Still frame with the first caption. Check the motion in the video.');
   }catch(err){status.textContent=err.message}finally{form.inert=false}
  };
  const persist=async reset=>{
   if(locked)return;
   const plan=clone(data.plan);
   const map=plan.targets[p.id]??={};
   if(reset)delete map[b.id];
   else{
    const patch={...map[b.id],asset:asset.value,title:title.value,label:label.value,placement:pos.value,focus:[x.lastChild.value/100,y.lastChild.value/100]};
    if(asset.value!==(d.asset??b.asset)){patch.offset=0;patch.effect='natural'}
    map[b.id]=patch;
   }
   form.inert=true;
   try{
    const r=await api('design',{plan,base:data.base,revision:e.revision});
    data.plan=r.plan;data.base=r.base;modified=false;
    if(reset){compose();return}
    await preview();
   }catch(err){show(err.message)}finally{form.inert=false}
  };
  form.oninput=()=>{modified=true;img.hidden=true;status.textContent=T('Save the shot to update the preview.')};
  form.append(el('p',p.width+' × '+p.height+'  ·  '+p.top+T('% above and ')+p.bottom+T('% below'),'guide'),el('p',b.line||b.id,'spoken'),
   row(control(T('Image or video'),asset),control(T('Position'),pos)),row(control(T('Title'),title),control(T('Label'),label)),row(x,y),
   row(button(T('Show guides'),()=>modified?show(T('Save the shot first.')):preview()),button(T('Reset'),()=>persist(true),'time')),
   button(T('Save shot and preview'),()=>persist(false),'white'),status,img);
 }
 function choose(){
  if(modified&&!confirm(T('Discard the changes to this shot?'))){dest.value=network;num.value=shotIndex;return}
  network=dest.value;shotIndex=Number(num.value);compose();
 }
 dest.onchange=num.onchange=choose;compose();
 box.append(el('h3',T('Export versions')),el('p',T('Each version includes the video, the captions, a cover and a picture with guides.'),'guide'));
 const checks=[];
 const all=button(T('Select all'),()=>{const yes=checks.some(c=>!c.checked);checks.forEach(c=>c.checked=yes);all.textContent=yes?T('Clear selection'):T('Select all')},'time');
 box.append(all);
 for(const target of data.profiles){
  const item=el('label',null,'social-target'),field=el('input');field.type='checkbox';field.value=target.id;
  field.checked=['instagram-reels','instagram-stories'].includes(target.id);
  const blocked=target.limit&&edited()>target.limit+.001;
  if(blocked){field.disabled=true;field.checked=false;item.title=T('This profile needs a shorter edit.')}else checks.push(field);
  item.append(field,el('span',target.name),el('small',blocked?T('Limit ')+target.limit+' s':target.width+' × '+target.height));
  box.append(item);
 }
 const go=button(T('Export for social'),()=>{
  const targets=checks.filter(c=>c.checked).map(c=>c.value).join(',');
  if(!targets)return show(T('Pick at least one destination.'));
  if(modified)return show(T('Save the shot before exporting.'));
  operate('social',{targets,base:data.base},T('Fitting the shots to the chosen formats…'));
 },'white');box.append(go);
 if(lastDelivery){
  const p=el('p',lastDelivery.ready+T(' versions in ')+lastDelivery.dir,'guide');box.append(p);
  for(const result of lastDelivery.results)if(result.status!=='ready')box.append(el('p',result.name+' · '+T(result.reason),'warn'));
 }
 side.append(box);
}
function panel(){
 const side=$('side'),actions=$('actions'),scroll=side.scrollTop;
 side.replaceChildren();actions.replaceChildren();
 $('heading').textContent=({play:T('This film'),cut:T('Transcript'),board:T('Visual direction'),review:T('Review & notes')})[tab];
 $('count').textContent=tab==='play'?'v'+e.revision:tab==='cut'?data.words.length+T(' words'):tab==='board'?e.clips.length+T(' shots'):e.notes.length+T(' notes');
 for(const id of ['split','remove','moveLeft','moveRight'])$(id).disabled=tab!=='cut';
 if(tab==='play')return filmPanel(side,actions);
 if(tab==='cut'){
  side.append(el('p',T('Click a word to remove or restore it. Timestamps on the left jump to the original recording.'),'guide'));
  let group,prev;
  for(const [pos,w] of data.words.entries()){
   if(!prev||w.start-prev.end>.42||tx.sentence(e.corrections?.[prev.id]||prev.text)){
    group=el('div',null,'line');group.dir=tx.direction(tx.words(data.words.slice(pos,pos+6)));group.append(button(clock(w.start),()=>jump(w.start,true),'time'));side.append(group);
   }
   const b=button(e.corrections?.[w.id]||w.text,()=>toggle(w),'word'+(e.clips.some(c=>selected(c,w))?'':' removed'));
   b.dir='auto';b.lang=data.typography.locale;b.style.fontFamily='"'+e.style.captionFont+'",'+data.stack;
   b.setAttribute('aria-pressed',String(!b.classList.contains('removed')));b.dataset.word=w.id;
   b.id=w.id;b.title=clock(w.start)+' · '+Math.round(w.confidence*100)+'%';group.append(b);prev=w;
  }
  const issues=data.suggest.issues,details=el('details');
  details.append(el('summary',issues.length+T(' item(s) to check')));
  for(const item of issues)details.append(button(clock(item.at)+'   '+T(item.label),()=>jump(item.at,true),'issue'));
  side.append(details,button(T('Reset initial suggestion'),()=>{remember();e.clips=clone(data.suggest.clips);after()}));
  actions.append(
   button(data.gates.cut&&!dirty?T('Open storyboard'):T('Approve cut'),()=>data.gates.cut&&!dirty?go('board'):approveStage('cut'),'white'),
   ...(!data.gates.board?[button(T('Approve cut & board'),()=>approveStage('all'))]:[])
  );
 }else if(tab==='board'){
  if(data.cfg.reference){const ref=el('img',null,'reference');ref.src='reference';side.append(el('p',T('Reference'),'guide'),ref)}
  const st=e.style;
  if(data.typography.review)side.append(el('p',T('Check characters and fonts in the preview · ')+[...data.typography.missing,...data.typography.unavailable].join(' '),'warn'));
  if(data.audience){
   const a=data.audience,detail=el('details',null,'studio');
   detail.append(el('summary',T('Direction · ')+T(a.name)));
   for(const line of [a.direction,a.sound,a.verify])detail.append(el('p',T(line),'guide'));
   side.append(detail);
  }
  if(!dirty&&data.copy?.findings.length){
   for(const f of data.copy.findings)side.append(el('p',f.where+' · '+(f.excerpt||'')+' '+T(f.advice),'warn'));
  }
  const mix=el('details',null,'studio');mix.append(el('summary',T('Voice and final volume')));
  const setMix=(k,v)=>{e.mix={...e.mix,[k]:v}};
  const voice=field(T('Treatment'),e.mix?.voice||'original',['original','clean','dialogue','speech','neural'],x=>setMix('voice',x));
  ['Original','Light cleanup','Dialogue','Noisy voice','Neural (RNNoise)'].forEach((x,i)=>voice.lastChild.options[i].text=T(x));
  const levels=['Original',...Array.from({length:13},(_,i)=>String(i-24))];
  if(e.mix?.lufs!=null&&!levels.includes(String(e.mix.lufs)))levels.push(String(e.mix.lufs));
  const level=field(T('Volume in LUFS'),e.mix?.lufs??'Original',levels,x=>setMix('lufs',x==='Original'?null:+x));
  mix.append(row(voice,level),el('p',T('Compare the voice on headphones. Normalization measures the whole programme.'),'guide'));side.append(mix);
  side.append(row(...['ink','accent','paper'].map((k,i)=>field([T('Text'),T('Highlight'),T('Background')][i],st[k],'color',x=>st[k]=x))));
  side.append(row(field(T('Title'),st.titleFont,data.fonts,x=>st.titleFont=x),field(T('Caption'),st.captionFont,data.fonts,x=>st.captionFont=x),field(T('Show captions'),st.captions,'checkbox',x=>st.captions=x)));
  if(e.brand)side.append(el('p',T('Brand applied')+(e.brand.font?T(' · embedded font'):'')+(e.brand.logo?T(' · logo'):'')+'.','guide'));
  side.append(el('p',T('Save to update the pictures. Effects and captions are added in the render.'),'guide'));
  for(const [i,b] of beats().entries()){
   const d=e.designs[b.id]||{},saved=data.beats.find(y=>y.id===b.id),wrap=el('div',null,'shot');
   wrap.dataset.beat=b.id;wrap.setAttribute('role','group');wrap.setAttribute('aria-label',T('Direction of ')+b.id);
   const set=(k,x)=>{e.designs[b.id]={...e.designs[b.id],[k]:x}};
   wrap.append(button(clock(b.at)+'   /   '+b.id,()=>jump(b.start,false,i),'time'),el('div',line(b)||T('No speech'),'spoken'));
   const thumb=button('',()=>jump(b.start,false,i),'thumb');
   thumb.setAttribute('aria-label',T('View ')+b.id);thumb.style.aspectRatio=data.cfg.width+'/'+data.cfg.height;
   if(data.cfg.height>data.cfg.width)thumb.classList.add('portrait');
   if(saved){const img=el('img');img.src=saved.still;img.alt=T('Shot ')+(i+1);thumb.append(img)}
   if(e.brand?.logo){const logo=el('img',null,'mark');logo.src='logo';thumb.append(logo)}
   const t=el('span',d.title||'');t.style.color=st.ink;t.dir='auto';t.lang=data.typography.locale;t.style.fontFamily='"'+(e.brand?.font?'Marca':st.titleFont)+'",'+data.stack;thumb.append(t);wrap.append(thumb);
   if(saved?.missing)wrap.append(el('p',T('Missing file ')+saved.asset,'warn'));
   wrap.append(row(field(T('Title'),d.title||'','text',x=>{set('title',x);t.textContent=x}),field(T('Label'),d.label||'','text',x=>set('label',x))),
    row(field(T('Visual'),d.visual||saved?.visual||'','text',x=>set('visual',x))),
    row(field('B-roll',d.asset||'',['',...new Set([...data.assets,...(d.asset?[d.asset]:[])])],x=>set('asset',x)),field(T('Effect'),d.effect||'natural',['natural','zoom-in','zoom-out','mono','contrast'],x=>set('effect',x))),
    row(field(T('Motion'),d.motion||st.motion,data.motions,x=>set('motion',x)),field(T('Accent'),d.tint||st.accent,'color',x=>set('tint',x)),field(T('Captions'),d.captions??st.captions,'checkbox',x=>set('captions',x))));
   const finish=el('details',null,'studio');finish.append(el('summary',T('Colour, sharpness and gain')));
   const grade=field(T('Colour'),d.grade||'original',['original','natural','soft','warm','cool','silver'],x=>set('grade',x));
   ['Original','Natural','Soft','Warm','Cool','Silver'].forEach((x,i)=>grade.lastChild.options[i].text=T(x));
   const number=(key,title,start,min,max,step=.01)=>{
    const c=field(title,d[key]??start,'number',v=>set(key,v===''?start:Number(v)));Object.assign(c.lastChild,{min,max,step});return c;
   };
   finish.append(row(grade,number('gainDb',T('Voice gain (dB)'),0,-30,12,.5)),row(number('brightness',T('Brightness'),0,-.2,.2),number('contrast',T('Contrast'),1,.65,1.4),number('gamma',T('Gamma'),1,.7,1.4)),row(number('saturation',T('Saturation'),1,0,1.7),number('sharpen',T('Sharpness'),0,0,1)));wrap.append(finish);
   if(data.cfg.target){
    const proof=button(T('View layout with guides'),async()=>{
     if(dirty)return show(T('Save the storyboard to update the guides.'));
     proof.disabled=true;
     try{
      const shot=await api('frame',{revision:e.revision,target:data.cfg.target,beat:b.id,primary:true});
      const img=el('img');img.src=shot.filename+'?t='+Date.now();img.alt=T('Guides for ')+b.id;thumb.replaceChildren(img);
      if(shot.review||shot.issues.length)show(shot.review?T('Confirm the focus or pick another shot.'):T('Check ')+shot.issues.map(T).join(', '));
     }catch(err){show(err.message)}finally{proof.disabled=false}
    },'time');wrap.append(proof);
    let focus=d.focus||[.5,.5];
    const axis=(at,key)=>field(key,focus[at],'number',v=>{focus=[...focus];focus[at]=Number(v);set('focus',focus)});
    const points=row(axis(0,T('Focus X')),axis(1,T('Focus Y')),field(T('Position'),d.placement||(data.cfg.width<data.cfg.height?'top':'left'),['top','left','center','right'],v=>set('placement',v)));
    for(const input of points.querySelectorAll('input')){input.min=0;input.max=1;input.step=.05}
    wrap.append(points,button(T('Confirm focus on this shot'),()=>{remember();set('focus',focus);mark();show(T('Focus set. Save the storyboard.'))},'time'));
   }
   side.append(wrap);
  }
  const btn=button(data.gates.board&&!dirty?T('Open review'):T('Approve storyboard'),()=>data.gates.board&&!dirty?go('review'):approveStage('board'),'white');
  btn.disabled=!data.gates.cut;if(btn.disabled)side.append(el('p',T('Approve the cut to continue.'),'warn'));actions.append(btn);
 }else{
  side.append(el('p',data.gates.render?T('Watch the rendered version and write down changes by time.'):T('The preview shows the cut. Approve the storyboard to render the effects.'),'guide'));
  for(const [bi,b] of beats().entries()){const jumpBtn=button(clock(b.at)+'   '+(line(b)||b.id),()=>jump(b.start,false,bi),'issue');jumpBtn.dataset.beat=b.id;side.append(jumpBtn)}
  const note=el('input');note.setAttribute('aria-label',T('Note at this point'));note.placeholder=T('Note at this point…');note.maxLength=1200;
  const add=()=>{if(!note.value.trim())return;remember();e.notes.push({source:sec(Math.min(data.cfg.duration,toSource(v.currentTime))),beat:e.clips[index].id,text:note.value.trim()});after()};
  note.onkeydown=ev=>{if(ev.key==='Enter')add()};side.append(row(note,button(T('Add'),add)));
  for(const [i,n] of e.notes.entries()){
   const t=toTimeline(n.source),box=el('div',null,'note');
   box.append(button(t===null?T('Outside the cut'):clock(t),()=>jump(n.source),'time'),el('span',n.text),button('×',()=>{remember();e.notes.splice(i,1);after()},'time'));side.append(box);
  }
  if(!data.gates.render){
   const choice=el('select');choice.append(new Option('HyperFrames','hyperframes'),new Option('Remotion','remotion'));
   const master=el('input');master.type='checkbox';const toggleMaster=el('label',T('Include ProRes 422 HQ master (large file) '));toggleMaster.append(master);side.append(row(toggleMaster));
   const btn=button(T('Render'),()=>operate('render',{engine:choice.value,master:master.checked},T('Rendering shots…')),'white');btn.disabled=!data.gates.board;actions.append(choice,btn);
  }else if(!data.gates.final||dirty)actions.append(button(T('Approve final video'),()=>approveStage('final'),'white'));
  else {socialPanel(side);actions.append(button(e.render?.master?T('Export MP4 + MOV + SRT'):T('Export MP4 + SRT'),()=>operate('export',{}),'white'))}
 }
 side.scrollTop=scroll;
}
function go(name){
 const from=tab;tab=name;source=false;v.pause();document.body.dataset.tab=name;
 if(name!=='play')program.pause();
 $('program').hidden=$('score').hidden=name!=='play';$('scroll').hidden=name==='play';v.style.visibility=name==='play'?'hidden':'';
 if(name==='play'){showFilm();if(from!=='play')program.seek(beats()[index]?.at||0)}
 const src=tab==='review'&&data.gates.render?'review?key='+e.render.key:'preview?'+data.cfg.sha.slice(0,12);
 if(src!==v.getAttribute('src')){v.src=src;index=0;v.currentTime=src.startsWith('preview')?e.clips[0].start:0}
 document.querySelectorAll('nav button').forEach(n=>{n.classList.toggle('on',n.dataset.tab===tab);n.setAttribute('aria-pressed',String(n.dataset.tab===tab))});
 $('side').scrollTop=0;panel();highlight();
}
let take='';
/** Takes in the saved film. What is not saved yet stays, and the steps to undo never take back what an agent did. */
async function load(next){
 next??=await api('state');
 const was=data?.edit;let clashes=[];
 if(was&&next.edit.revision!==was.revision){
  const rebase=u=>({...lumeMerge(was,u,next.edit,'theirs').edit,revision:next.edit.revision});undo=undo.map(rebase);redo=redo.map(rebase);
 }
 data=next;
 if(was&&dirty){const r=lumeMerge(was,e,data.edit);e=r.edit;dirty=r.changed;clashes=r.clashes}else{e=clone(data.edit);dirty=false}
 index=Math.min(index,e.clips.length-1);
 // A new take has the same address, so the players must let go of the old one.
 if(take&&take!==data.cfg.sha){v.removeAttribute('src');program.forget()}take=data.cfg.sha;document.body.dataset.revision=e.revision;
 $('project').textContent=data.cfg.name;$('format').textContent=data.cfg.width+' × '+data.cfg.height+'  ·  '+data.cfg.fps+' fps';
 $('saved').textContent=T('Saved  ·  v')+e.revision;$('save').disabled=true;
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;if(dirty)mark();
 if(e.brand?.font){const f=new FontFace('Marca','url(font)');f.load().then(x=>document.fonts.add(x))}
 go(tab);paint();
 return clashes;
}
/** Saves, joining the edit with anything an agent saved meanwhile. `joined` says that the film now holds changes nobody has looked at. */
async function save(){
 const report={joined:false,clashes:[]};
 for(let tries=0;dirty;tries++){
  const sent=clone(e);let saved;
  try{saved=await api('save',sent)}
  catch(err){
   const next=await api('state');if(tries>2||next.edit.revision===sent.revision)throw err;
   report.joined=true;report.clashes.push(...await load(next));continue;
  }
  data={...data,edit:{...sent,revision:saved.revision}};dirty=lumeMerge(sent,e,sent).changed;e.revision=saved.revision;
  await load();if(data.edit.revision!==saved.revision)report.joined=true;
  break;
 }
 return report;
}
const kept=clashes=>clashes.length?T(' You both changed the same thing and yours was kept. The other version is in the history.'):'';
async function operate(op,opts,text){
 if(locked)return;locked=true;v.pause();document.querySelector('main').inert=true;document.querySelector('header').inert=true;
 try{
  const {joined,clashes}=await save();
  if(op==='save')return show((joined?T('Saved together with the changes of your agent.'):T('Changes saved.'))+kept(clashes));
  // Nobody approves or exports changes they have not seen.
  if(joined)throw Error(T('Your agent changed the film at the same time. Your work is saved and both are joined. Look at the result and repeat.')+kept(clashes));
  if(text)show(text,true);
  const r=await api(op,{...opts,revision:e.revision});
  if(op==='social')lastDelivery=r;
  const before=clone(e);
  await load();
  // Undo takes back the whole step to the earlier version.
  if(op==='restore'){undo=[{...before,revision:e.revision}];redo=[];go(tab);$('undo').disabled=false;$('redo').disabled=true;return show(T('Version {} is back. Undo returns to what you had.').replace('{}',opts.to))}
  if(op==='approve'&&!opts.quiet)go(opts.stage==='cut'?'board':'review');
  if(op==='render')go('review');
  if(op==='social')$('side').scrollTop=$('side').scrollHeight;
  show(op==='social'?r.ready+T(' format(s) exported.'):op==='export'?T('Exported · ')+r.file:op==='approve'?T('Approval saved.'):T('Render complete.'));
 return true;
 }catch(err){show(err.message);return false}finally{locked=false;document.querySelector('main').inert=false;document.querySelector('header').inert=false}
}
function approveStage(stage){if(confirm(T('Confirm approval for ')+({cut:T('the cut'),board:T('the storyboard'),final:T('the final version'),all:T('cut & storyboard')})[stage]+'?'))operate('approve',{stage})}
$('save').onclick=()=>operate('save');$('play').onclick=play;v.onclick=$('program').onclick=play;v.onplay=()=>{$('play').textContent='Ⅱ';startTick()};v.onpause=()=>{$('play').textContent='▶';renderFrame()};v.onseeked=renderFrame;v.ontimeupdate=renderFrame;
$('prev').onclick=()=>{if(inPlay())return stepShot(-1);const t=Math.max(0,index-1);jump(e.clips[t].start,false,t)};$('next').onclick=()=>{if(inPlay())return stepShot(1);const t=Math.min(index+1,e.clips.length-1);jump(e.clips[t].start,false,t)};
$('full').onclick=()=>(inPlay()?document.querySelector('.screen'):v).requestFullscreen();$('split').onclick=split;$('remove').onclick=remove;
$('moveLeft').onclick=()=>moveShot(-1);$('moveRight').onclick=()=>moveShot(1);
$('undo').onclick=()=>travel(undo,redo);$('redo').onclick=()=>travel(redo,undo);
$('switch').onclick=()=>{source=!source;jump(v.currentTime,source);highlight();renderFrame()};
$('wysiwyg').onclick=()=>{wysiwygOn=!wysiwygOn;$('wysiwyg').setAttribute('aria-pressed',String(wysiwygOn));$('wysiwyg').textContent='WYSIWYG: '+(wysiwygOn?T('On'):T('Off'));renderFrame()};
$('guides').onclick=()=>{guidesOn=!guidesOn;$('guides').setAttribute('aria-pressed',String(guidesOn));renderFrame()};
$('zoom').oninput=()=>{paint();if(inPlay())paintFilm()};window.onresize=()=>{if(e){paint();if(inPlay()){program.size(data.cfg.width,data.cfg.height);paintFilm();filmFrame(program.time,index)}}};
document.querySelectorAll('nav button').forEach(n=>n.onclick=()=>go(n.dataset.tab));
function trimToPlayhead(edge){
 if(tab!=='cut'||!e)return;
 const c=e.clips[index],t=sec(toSource(v.currentTime));
 if(t<c.start-5&&edge==='out'||t>c.end+5&&edge==='in')return show(T('Move playhead closer to the active shot before trimming.'));
 let minStart=0,maxEnd=data.cfg.duration;
 if(!c.repeat){
  for(const other of e.clips){
   if(other.id===c.id||other.repeat)continue;
   if(other.end<=c.start+.001)minStart=Math.max(minStart,other.end);
   if(other.start>=c.end-.001)maxEnd=Math.min(maxEnd,other.start);
  }
 }
 const nextStart=edge==='in'?sec(Math.max(minStart,Math.min(t,c.end-.08))):c.start;
 const nextEnd=edge==='out'?sec(Math.min(maxEnd,Math.max(t,c.start+.08))):c.end;
 if(nextStart===c.start&&nextEnd===c.end)return;
 remember();
 c.start=nextStart;c.end=nextEnd;
 after();
}
function syncIndexAt(nt){
 const ni=validReview()?beats().findIndex(b=>nt>=b.at&&nt<b.at+b.len):e.clips.findIndex(c=>nt>=c.start&&nt<c.end);
 if(ni>=0&&ni!==index){index=ni;highlight()}
}
document.addEventListener('keydown',ev=>{if(locked||tlDialog.open||/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))return;
 if(ev.code==='Space'&&ev.target.tagName!=='BUTTON'){ev.preventDefault();play()}
 if(ev.ctrlKey&&ev.key==='z'){ev.preventDefault();travel(undo,redo)}
 if(ev.ctrlKey&&ev.key==='s'){ev.preventDefault();operate('save')}
 if(!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&e&&data){
  const k=ev.key.toLowerCase();
  if(inPlay()){
   const move={j:-.5,l:.5,ArrowLeft:-1/data.cfg.fps,ArrowRight:1/data.cfg.fps}[ev.key.length===1?k:ev.key];
   if(move){ev.preventDefault();program.pause();program.seek(program.time+move)}
   else if(k==='k')program.pause();
   else if(ev.key==='Delete'&&picked)dropSound(picked);
   return;
  }
  if(k==='k'){ev.preventDefault();v.pause();v.playbackRate=1}
  else if(k==='j'){ev.preventDefault();v.pause();v.playbackRate=1;const nt=Math.max(0,v.currentTime-0.5);v.currentTime=nt;syncIndexAt(nt);renderFrame()}
  else if(k==='l'){ev.preventDefault();if(v.paused){v.playbackRate=1;play()}else{v.playbackRate=v.playbackRate>=2?1:v.playbackRate>=1.5?2:1.5;show(T('Speed ')+v.playbackRate+'x')}}
  else if(ev.key==='ArrowLeft'){ev.preventDefault();v.pause();const nt=Math.max(0,v.currentTime-1/data.cfg.fps);v.currentTime=nt;syncIndexAt(nt);renderFrame()}
  else if(ev.key==='ArrowRight'){ev.preventDefault();v.pause();const nt=Math.min(v.duration||data.cfg.duration,v.currentTime+1/data.cfg.fps);v.currentTime=nt;syncIndexAt(nt);renderFrame()}
  else if(k==='i'&&tab==='cut'){ev.preventDefault();trimToPlayhead('in')}
  else if(k==='o'&&tab==='cut'){ev.preventDefault();trimToPlayhead('out')}
  else if(k==='s'&&tab==='cut'){ev.preventDefault();split()}
 }
});
window.onbeforeunload=ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}};
const tlDialog=$('timelineDialog');

function tlExplain(){
 const format=$('tlFormat').value;
 $('tlFormatHelp').textContent=format==='resolve'?T('One file with the edit and the footage it uses. In Resolve use File › Import › Timeline.'):format==='all'?T('Includes all four sequences and a second copy of the files in the OTIOZ.'):T('Take the whole folder. If you change computer, relink the files in the media folder.');
 $('tlHandleWarning').hidden=+$('tlHandles').value===0;
 $('tlCreate').textContent=dirty?T('Save and create editable project'):T('Create editable project');
}
$('tlFormat').onchange=$('tlHandles').onchange=tlExplain;
$('tlClose').onclick=()=>tlDialog.close();
tlDialog.oncancel=event=>{if(locked)event.preventDefault()};
$('tlOpen').onclick=()=>{
 if(!data||locked)return;
 v.pause();
 $('tlSpec').textContent=data.cfg.width+' × '+data.cfg.height+' · '+data.cfg.fps+' fps · '+e.clips.length+(e.clips.length===1?T(' shot'):T(' shots'))+' · '+clock(edited());
 $('tlNotes').checked=$('tlGraphics').checked=false;
 $('tlHandles').value='0';$('tlNotes').disabled=!e.notes.length;
 $('tlGraphics').disabled=!data.gates.board||dirty;
 $('tlGraphicHelp').textContent=$('tlGraphics').disabled?T('Available once the cut and the storyboard are saved and approved. Titles go along as markers.'):T('You can move the layer with titles, logo and captions. The text in the layer is rendered.');
 $('tlResult').hidden=true;$('tlForm').hidden=false;$('tlStatus').textContent='';
 tlExplain();tlDialog.showModal();
};
$('tlCreate').onclick=async()=>{
 if(locked)return;
 const options={format:$('tlFormat').value,handles:+$('tlHandles').value,notes:$('tlNotes').checked,graphics:$('tlGraphics').checked};
 locked=true;
 $('tlForm').inert=true;$('tlClose').disabled=true;$('tlStatus').textContent=T('Preparing the edit and checking every track…');
 try{
  const {joined,clashes}=await save();if(joined)throw Error(T('Your agent changed the film at the same time. Your work is saved and both are joined. Look at the result and repeat.')+kept(clashes));
  const result=await api('timeline',{revision:e.revision,...options});
  const folder=el('input');folder.readOnly=true;folder.value=result.folder;folder.setAttribute('aria-label',T('Export folder'));folder.onclick=()=>folder.select();
  const reveal=button(T('Open folder'),async()=>{
   try{await api('open-timeline',{id:result.id,revision:e.revision})}
   catch(err){$('tlStatus').textContent=err.message}
  },'white');
  const copy=button(T('Copy path'),async()=>{
   try{await navigator.clipboard.writeText(result.folder);copy.textContent=T('Copied')}catch{folder.select()}
  });
  const more=button(T('Create another version'),()=>{$('tlForm').hidden=false;$('tlResult').hidden=true;$('tlStatus').textContent='';tlExplain()});
  $('tlForm').hidden=true;
  $('tlResult').replaceChildren(el('h3',T('Editable project created')),el('p',result.files.join(' · ')),...result.tracks.map(tr=>el('div',T(tr.name)+' · '+tr.clips)),folder,row(reveal,copy),el('p',T('Read README.txt to open the timeline and verify audio, cuts, and captions.')),more);
  $('tlResult').hidden=false;$('tlStatus').textContent='';tlDialog.scrollTop=0;reveal.focus();
 }catch(err){$('tlStatus').textContent=err.message}
 finally{locked=false;$('tlForm').inert=false;$('tlClose').disabled=false}
};
// The agent working on this computer gets the note, the revision and the selected shot.
$('tellClose').onclick=()=>$('tellDialog').close();
$('tell').onclick=()=>{
 if(locked||!e)return;
 $('tellInfo').textContent=T('Your edits are saved first. ')+(e.clips[index]?T('The agent also sees that shot ')+(index+1)+T(' is selected.'):'');
 $('tellDialog').showModal();$('tellNote').focus();
};
$('tellSend').onclick=async()=>{
 if(locked)return;
 $('tellSend').disabled=true;
 try{
  await tellAgent($('tellNote').value);$('tellNote').value='';$('tellDialog').close();renderFrame();
 }catch(err){$('tellInfo').textContent=err.message}
 finally{$('tellSend').disabled=false}
};
// The versions of the film, in words.
const made={take:['New take of the picture'],'shots-added':['1 new shot','{} new shots'],'shots-removed':['1 shot removed','{} shots removed'],'shots-trimmed':['1 shot trimmed','{} shots trimmed'],'shots-moved':['Shots in another order'],titles:['1 title changed','{} titles changed'],looks:['Look of 1 shot','Look of {} shots'],
 style:['Style'],mix:['Voice and volume'],music:['Music'],corrections:['Captions corrected'],notes:['Notes'],sounds:['1 sound changed','{} sounds changed'],layers:['1 layer changed','{} layers changed'],'approved-cut':['Cut approved'],'approved-board':['Storyboard approved'],'approved-final':['Final version approved'],rendered:['Video rendered']};
let pastBefore=null;
function pastRow(x){
 const row=el('li'),info=el('div'),what=x.first?T('First version'):x.changes.map(c=>{const [one,many]=made[c.what]||[c.what];return T(c.n>1&&many?many:one).replace('{}',c.n)}).join(' · ')||T('Nothing visible changed');
 const at=x.at?new Date(x.at).toLocaleString(T.pt?'pt-PT':'en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 const top=el('strong');top.textContent='v'+x.revision+(x.current?' · '+T('now'):'');
 const who=x.changes.some(c=>c.what==='rendered')?'Nooncut':x.by==='person'?T('You'):x.by==='agent'?T('Agent'):'';
 const line=el('span'),meta=el('small');line.textContent=what;meta.textContent=[who,at,x.shots+T(x.shots===1?' shot':' shots'),x.seconds.toFixed(1)+' s'].filter(Boolean).join(' · ');
 info.append(top,line,meta);row.append(info);
 if(!x.current){const b=el('button');b.textContent=T('Bring back');b.setAttribute('aria-label',T('Bring back')+' v'+x.revision);b.onclick=()=>{$('historyDialog').close();operate('restore',{to:x.revision})};row.append(b)}
 return row;
}
async function pastPage(){
 $('historyMore').disabled=true;$('historyStatus').textContent='';
 try{const r=await api('history'+(pastBefore?'?before='+pastBefore:''));$('historyList').append(...r.items.map(pastRow));pastBefore=r.more;$('historyMore').hidden=!r.more}
 catch(err){$('historyStatus').textContent=err.message}
 finally{$('historyMore').disabled=false}
}
$('historyOpen').onclick=()=>{if(locked||!e)return;pastBefore=null;$('historyList').replaceChildren();$('historyDialog').showModal();pastPage()};
$('historyClose').onclick=()=>$('historyDialog').close();$('historyMore').onclick=pastPage;
const steps={listen:T('Transcribing speech'),apply:T('Editing the shots'),reframe:T('Following faces'),index:T('Looking through the images'),audit:T('Checking picture and sound'),rough:T('Rendering the rough cut'),render:T('Rendering the video'),social:T('Preparing the formats'),export:T('Exporting'),timeline:T('Preparing the timeline'),music:T('Adding music'),align:T('Aligning to the music'),assemble:T('Assembling the cut')};
async function pollLive(){
 if(document.hidden)return;
 try{
  const {listening,activity:a}=await api('live'),text=a&&(a.text||steps[a.cmd]&&steps[a.cmd]+(a.state==='done'?T(' · done'):a.state==='failed'?T(' · failed'):'…'));
  $('tell').classList.toggle('linked',listening);$('tell').title=listening?T('Your agent is connected'):T('No agent is listening. It gets the message the next time it checks.');
  $('live').hidden=!text;$('live').dataset.state=a?.state||'working';if(text&&$('liveStatus').textContent!==text)$('liveStatus').textContent=text;
 }catch{}
}
let arriving=0;
async function arrive(revision){
 if(locked||!e||revision===e.revision)return;
 // A drag in progress finishes first.
 clearTimeout(arriving);if(drag||slide){arriving=setTimeout(()=>arrive(revision),300);return}
 try{
  const next=await api('state');if(locked||next.edit.revision===e.revision)return;
  if(drag||slide){arriving=setTimeout(()=>arrive(revision),300);return}
  // A field still being typed in counts as a change, and the request box keeps the cursor.
  const field=$('side').contains(document.activeElement)?document.activeElement:null,ask=field?.className==='ask'?[field.selectionStart,field.selectionEnd]:null;
  if(field&&/INPUT|SELECT/.test(field.tagName))field.blur();
  const was=clone(e),mine=dirty,clashes=await load(next);renderFrame();
  if(ask){const box=$('side').querySelector('.ask');box?.focus();box?.setSelectionRange(...ask)}
  const n=flashChanges(was);show(T('Same film, version ')+e.revision+(n?' · '+n+(n===1?T(' change'):T(' changes')):'')+(mine&&dirty?T('. Your unsaved changes are still here.'):'')+kept(clashes));
 }catch{}
}
function connectEvents(){
 pollLive();setInterval(pollLive,1500);
 if(typeof EventSource==='undefined')return;
 const es=new EventSource('events');
 es.addEventListener('revision',ev=>{try{arrive(JSON.parse(ev.data).revision)}catch{}});
}
program=lumeProgram({stage:$('program'),onFrame:filmFrame,onState:filmState});
load().then(()=>{renderFrame();connectEvents()}).catch(err=>show(err.message,true));
