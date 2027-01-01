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
 const j=await r.json();if(!r.ok)throw Error(j.error);return j;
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
 if(!list.length)return show('No matches in the current edit.');
 const b=list.find(b=>b.start>e.clips[index].start)||list[0];
 const w=data.words.find(w=>selected(b,w)&&(w.id===value||norm(w.text).includes(norm(value))))||data.words.find(w=>selected(b,w));
 v.pause();jump(w?.start??b.start);
 const target=tab==='cut'&&w?$(w.id):[...$('side').querySelectorAll('[data-beat]')].find(x=>x.dataset.beat===b.id);
 if(target){target.scrollIntoView({block:'center'});target.animate([{background:'#806848'},{}],{duration:960})}
 show(b.id+' · '+list.length+' match(es)');
}
$('findNext').onclick=locate;
$('findShot').onkeydown=event=>{if(event.key==='Enter')locate()};
function highlight(){
 document.body.dataset.beat=e.clips[index]?.id||'';document.body.dataset.stage=tab;
 $('mode').textContent=inPlay()?'Live':validReview()?'Review':source?'Original':'Edit';
 $('switch').textContent=source?'View edit':'View original';$('switch').disabled=validReview()||inPlay();
 $('selection').textContent='Shot '+digits(index+1)+' / '+digits(e.clips.length);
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
function mark(){dirty=true;$('saved').textContent='Unsaved';$('save').disabled=false;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function after(){index=Math.min(index,e.clips.length-1);mark();paint();showFilm();panel()}
function travel(from,to){if(!from.length||locked)return;to.push(clone(e));e=from.pop();e.revision=data.edit.revision;after()}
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
  div.setAttribute('aria-label','Shot '+c.id+' · '+(line(c)||clock(c.start)));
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
 $('summary').textContent=d.toFixed(2)+' s  →  '+edited().toFixed(2)+' s   ·   '+e.clips.length+' shots';
 $('hint').textContent=tab==='cut'?'Drag handles to trim each shot. Press Space to play.':'Select a shot to jump to its speech.';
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
  return {id:b.id,start:b.start,at:b.at,length:b.len,speed:b.speed,overlap:overlap<.5/fps?0:overlap,transition:d.transition||'none',asset:d.asset||'',offset:d.offset||0,focus:d.focus||(data.cfg.target?[.5,.5]:null),gainDb:d.gainDb||0,filter:cssGradeFor(d)};
 });
 const speech=[];
 for(const b of list)for(const w of data.words)if(selected(b,w)){const a=b.at+(w.start-b.start)/b.speed,z=b.at+(w.end-b.start)/b.speed,last=speech.at(-1);if(last&&a-last[1]<.5)last[1]=Math.max(last[1],z);else speech.push([a,z])}
 return {shots,take:data.cfg.sha.slice(0,12),stamps:data.stamps,seconds:edited(),voiced:data.cfg.sound,speech,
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
 document.body.dataset.beat=e.clips[index]?.id||'';$('selection').textContent='Shot '+digits(index+1)+' / '+digits(e.clips.length);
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
 const lane=(name,cls)=>{const n=el('div',null,'lane '+cls);n.dataset.name=name;n.append(el('i',name,'laneName'));lanes.append(n);return n};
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
  if(s.overlap){const j=el('b','','joint');j.title=s.transition;j.style.width=s.overlap/s.length*100+'%';n.append(j)}
  n.onpointerdown=ev=>{ev.stopPropagation();picked=null;program.pause();program.seek(s.at+.001);index=i;markShot();panel()};
  n.onkeydown=ev=>{if(ev.key==='Enter'){picked=null;program.seek(s.at);panel()}};picture.append(n);
 });
 for(const row of pack(current.overlays.map(o=>({...o,at:o.start,length:o.end-o.start})))){const l=lane('Overlay','small');for(const o of row)l.append(block('overlay',o.id,o.at,o.length,o.asset))}
 if(current.score){const l=lane('Music','audio'),n=block('score','score',0,total,current.score.name);wave(n,current.score,total);l.append(n)}
 for(const row of pack(current.sounds.map(s=>({...s,length:Math.min(program.length(s)||.1,Math.max(.05,total-s.at))})))){
  const l=lane('Sound','audio');
  for(const s of row){
   const n=block('sound',s.id,s.at,s.length,s.asset.replace(/\.[^.]+$/,''));wave(n,s,s.length);if(s.cue)n.title=s.cue;n.classList.toggle('selected',picked===s.id);
   n.onpointerdown=ev=>{ev.stopPropagation();if(locked)return;program.pause();picked=s.id;slide={id:s.id,x:ev.clientX,at:s.at,moved:false,node:n,pointer:ev.pointerId};n.setPointerCapture(ev.pointerId);document.querySelectorAll('#lanes .selected').forEach(x=>x.classList.remove('selected'));n.classList.add('selected');panel()};
   n.onpointermove=ev=>{if(slide?.id!==s.id)return;const by=(ev.clientX-slide.x)/rows.clientWidth*total;if(!slide.moved&&Math.abs(ev.clientX-slide.x)<3)return;slide.moved=true;slide.to=sec(Math.max(0,Math.min(total-.05,slide.at+by)));n.style.left=slide.to/total*100+'%';$('hint').textContent=clock(slide.to)};
   n.onpointerup=n.onpointercancel=()=>{const d=slide;slide=null;if(d?.moved){remember();e.audioTracks.find(a=>a.id===d.id).at=d.to;after()}};
   n.onkeydown=ev=>{if(ev.key==='Enter'){picked=s.id;program.seek(s.at);panel()}};l.append(n);
  }
 }
 filmstrip(strips);
 $('summary').textContent=total.toFixed(2)+' s   ·   '+e.clips.length+(e.clips.length===1?' shot':' shots')+'   ·   '+current.sounds.length+(current.sounds.length===1?' sound':' sounds');
 $('hint').textContent='Press Space to play. Drag a sound to move it.';markShot();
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
 show(state.listening?'Sent to your agent.':'Sent. Your agent gets it the next time it checks. Write “check Lume” in the chat to speed it up.');
}
let asking='';
function filmPanel(side,actions){
 const ask=el('textarea');ask.rows=3;ask.maxLength=2000;ask.dir='auto';ask.value=asking;ask.placeholder='Ask for a change at this moment…';ask.setAttribute('aria-label','Ask your agent for a change');ask.oninput=()=>asking=ask.value;
 const sendIt=button('Send to agent',async()=>{if(!ask.value.trim())return ask.focus();sendIt.disabled=true;try{await tellAgent(ask.value);asking=ask.value=''}catch(err){show(err.message)}finally{sendIt.disabled=false}});
 side.append(el('p','Every change lands here, in this same project. Play it as often as you like. A video file is only made when you export.','guide'),ask,sendIt);ask.className='ask';
 const sound=(e.audioTracks||[]).find(a=>a.id===picked),c=e.clips[index];
 const box=el('div',null,'picked');side.append(box);
 if(sound){
  const change=(k,x)=>{sound[k]=x;after()},gain=field('Volume (dB)',sound.gainDb||0,'number',x=>change('gainDb',Math.max(-30,Math.min(12,+x||0)))),at=field('Starts at (s)',sound.at,'number',x=>change('at',sec(Math.max(0,+x||0))));
  const why=field('What on screen makes it',sound.cue||'','text',x=>{if(x.trim())sound.cue=x.trim();else delete sound.cue;after()});why.lastChild.maxLength=200;why.lastChild.placeholder='The knife on the board…';
  const wrong=button('Doesn’t fit the picture',async()=>{wrong.disabled=true;try{await tellAgent('The sound “'+sound.id+'” (it starts at '+sec(sound.at)+' s) does not fit the picture. Look at the frame there, then find or make a sound that belongs to what is on screen, show what makes it, or remove it.')}catch(err){show(err.message)}finally{wrong.disabled=false}},'wide');
  Object.assign(gain.lastChild,{min:-30,max:12,step:.5});Object.assign(at.lastChild,{min:0,step:.01});
  box.append(el('h3','Sound · '+sound.asset.replace(/\.[^.]+$/,'')),row(at,gain),row(why),row(wrong,button('Remove sound',()=>dropSound(sound.id)),button('Done',()=>{picked=null;markShot();panel()})));
 }else if(c){
  const d=e.designs[c.id]||{},put=(k,x)=>{e.designs[c.id]={...e.designs[c.id],[k]:x};after()};
  box.append(el('h3','Shot '+(index+1)+(line(c)?' · '+line(c).slice(0,80):'')),row(field('Title',d.title||'','text',x=>put('title',x))));
  if(index){const len=field('Join length (s)',d.transitionDuration||.35,'number',x=>put('transitionDuration',Math.max(.1,Math.min(1.5,+x||.35))));Object.assign(len.lastChild,{min:.1,max:1.5,step:.05});box.append(row(field('Join with the shot before',d.transition||'none',data.transitions,x=>put('transition',x)),len))}
 }
 side.append(el('p','Titles and captions move when the video is exported. Here they show their text, place and time.','guide'));
 actions.append(button(data.gates.render&&!dirty?'Open exported video':'Export video',()=>data.gates.render&&!dirty?go('review'):exportFilm(),'white'));
}
async function exportFilm(){
 if(!confirm('Approve this version and make the video file?'))return;
 if(!data.gates.board||dirty)if(!await operate('approve',{stage:'all',quiet:true}))return;
 await operate('render',{engine:'hyperframes',master:false},'Making the video file…');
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
 const c=e.clips[index],t=sec(v.currentTime);if(t-c.start<.08||c.end-t<.08)return show('Pick a point inside the shot.');
 remember();const id=fresh();e.clips.splice(index+1,0,{start:t,end:c.end,id,...(c.repeat?{repeat:true}:{})});c.end=t;
 inherit(c.id,id,t-c.start,t);
 index++;after();
}
function remove(){
 if(e.clips.length===1)return show('Keep at least one shot.');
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
  if(end-start<.04)return show('Adjust the shot boundary to restore this word.');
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
 if(!clips.length)return show('Keep at least one shot.');
 remember();e.clips=clips;follow();after();jump(w.start);
}
function field(key,value,type,change){
 const label=el('label',key),select=Array.isArray(type),f=el(select?'select':'input');
 f.setAttribute('aria-label',key);
 if(select)for(const x of type)f.append(new Option(x||'Original',x));
 else f.type=type;
 if(type==='checkbox')f.checked=value;else f.value=value;
 f.onchange=()=>{remember();change(type==='checkbox'?f.checked:f.value);mark()};label.append(f);return label;
}
let lastDelivery=null,network='instagram-reels',shotIndex=0;
function socialPanel(side){
 const box=el('div',null,'social');
 box.append(el('h3','Compor para redes'),el('p','Adapta cada plano ao ecrã de destino. A linha dourada delimita a área para o texto e o logótipo.','guide'));
 const select=(name,list,value)=>{
  const s=el('select');s.setAttribute('aria-label',name);
  for(const [id,label] of list)s.append(new Option(label,id));
  s.value=value;return s;
 };
 const dest=select('Destino',data.profiles.map(p=>[p.id,p.name]),network);
 shotIndex=Math.min(shotIndex,data.beats.length-1);
 const num=select('Plano',data.beats.map((b,i)=>[i,'Plano '+(i+1)]),shotIndex);
 const selectors=el('div',null,'social-choice');selectors.append(dest,num);
 const form=el('div',null,'creative');box.append(selectors,form);
 let modified=false;
 function compose(){
  modified=false;form.replaceChildren();
  const p=data.profiles.find(p=>p.id===network),b=data.beats[shotIndex];
  const d={focus:b.focus,placement:b.placement,...data.plan.layouts[p.shape]?.[b.id],...data.plan.targets[p.id]?.[b.id]};
  const asset=select('Imagem ou vídeo',[['','Gravação original'],...data.assets.map(n=>[n,n])],d.asset??b.asset);
  const pos=select('Título no ecrã',[['top','No topo'],['left','À esquerda'],['center','Ao centro'],['right','À direita']],d.placement||(p.height>p.width?'top':'left'));
  const title=el('input');title.value=d.title??b.title;title.placeholder='Título';title.maxLength=68;
  const label=el('input');label.value=d.label??b.label;label.placeholder='Rótulo';label.maxLength=40;
  const control=(name,node)=>{node.setAttribute('aria-label',name);const t=el('label',name);t.append(node);return t};
  const slider=(n,value)=>{
   const f=el('input');f.type='range';f.min=0;f.max=100;f.value=Math.round(value*100);
   const l=control(n+' · '+f.value+'%',f);f.oninput=()=>l.firstChild.nodeValue=n+' · '+f.value+'%';return l;
  };
  const focus=String(d.focus??'0.5,0.5').split(',');
  const x=slider('Foco X',+focus[0]),y=slider('Foco Y',+focus[1]);
  const img=el('img',null,'native');img.alt='Composição de '+p.name+' com margens';img.hidden=true;
  const status=el('p','','guide'),preview=async()=>{
   if(locked)return;
   status.textContent='A preparar o enquadramento…';form.inert=true;
   try{
    const r=await api('frame',{revision:e.revision,target:p.id,beat:b.id});
    img.src=r.filename+'?v='+Date.now();img.hidden=false;
    status.className=r.review||r.issues.length?'warn':'guide';
    status.textContent=r.issues.length?'Revê a área de '+r.issues.join(', '):r.review?'O recorte retira muita imagem. Escolhe outro plano ou confirma o foco.':'Enquadramento estático com a primeira legenda. Confirma o movimento no vídeo.';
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
  form.oninput=()=>{modified=true;img.hidden=true;status.textContent='Guarda o plano para atualizar a prévia.'};
  form.append(el('p',p.width+' × '+p.height+'  ·  '+p.top+'% acima e '+p.bottom+'% abaixo','guide'),el('p',b.line||b.id,'spoken'),
   row(control('Imagem ou vídeo',asset),control('Posição',pos)),row(control('Título',title),control('Rótulo',label)),row(x,y),
   row(button('Ver guias',()=>modified?show('Guarda primeiro o plano.'):preview()),button('Repor',()=>persist(true),'time')),
   button('Guardar plano e pré-visualizar',()=>persist(false),'white'),status,img);
 }
 function choose(){
  if(modified&&!confirm('Descartar as alterações a este plano?')){dest.value=network;num.value=shotIndex;return}
  network=dest.value;shotIndex=Number(num.value);compose();
 }
 dest.onchange=num.onchange=choose;compose();
 box.append(el('h3','Exportar versões'),el('p','Cada versão inclui o vídeo, as legendas, uma capa e uma imagem com guias.','guide'));
 const checks=[];
 const all=button('Selecionar todos',()=>{const yes=checks.some(c=>!c.checked);checks.forEach(c=>c.checked=yes);all.textContent=yes?'Limpar seleção':'Selecionar todos'},'time');
 box.append(all);
 for(const target of data.profiles){
  const item=el('label',null,'social-target'),field=el('input');field.type='checkbox';field.value=target.id;
  field.checked=['instagram-reels','instagram-stories'].includes(target.id);
  const blocked=target.limit&&edited()>target.limit+.001;
  if(blocked){field.disabled=true;field.checked=false;item.title='Este perfil pede uma montagem mais curta.'}else checks.push(field);
  item.append(field,el('span',target.name),el('small',blocked?'Limite '+target.limit+' s':target.width+' × '+target.height));
  box.append(item);
 }
 const go=button('Exportar para redes',()=>{
  const targets=checks.filter(c=>c.checked).map(c=>c.value).join(',');
  if(!targets)return show('Seleciona pelo menos um destino.');
  if(modified)return show('Guarda o plano antes de exportar.');
  operate('social',{targets,base:data.base},'A adaptar os planos aos formatos selecionados…');
 },'white');box.append(go);
 if(lastDelivery){
  const p=el('p',lastDelivery.ready+' versões em '+lastDelivery.dir,'guide');box.append(p);
  for(const result of lastDelivery.results)if(result.status!=='ready')box.append(el('p',result.name+' · '+result.reason,'warn'));
 }
 side.append(box);
}
function panel(){
 const side=$('side'),actions=$('actions'),scroll=side.scrollTop;
 side.replaceChildren();actions.replaceChildren();
 $('heading').textContent=({play:'This film',cut:'Transcript',board:'Visual direction',review:'Review & notes'})[tab];
 $('count').textContent=tab==='play'?'v'+e.revision:tab==='cut'?data.words.length+' words':tab==='board'?e.clips.length+' shots':e.notes.length+' notes';
 for(const id of ['split','remove','moveLeft','moveRight'])$(id).disabled=tab!=='cut';
 if(tab==='play')return filmPanel(side,actions);
 if(tab==='cut'){
  side.append(el('p','Click a word to remove or restore it. Timestamps on the left jump to the original recording.','guide'));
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
  details.append(el('summary',issues.length+' item(s) to check'));
  for(const item of issues)details.append(button(clock(item.at)+'   '+item.label,()=>jump(item.at,true),'issue'));
  side.append(details,button('Reset initial suggestion',()=>{remember();e.clips=clone(data.suggest.clips);after()}));
  actions.append(
   button(data.gates.cut&&!dirty?'Open storyboard':'Approve cut',()=>data.gates.cut&&!dirty?go('board'):approveStage('cut'),'white'),
   ...(!data.gates.board?[button('Approve cut & board',()=>approveStage('all'))]:[])
  );
 }else if(tab==='board'){
  if(data.cfg.reference){const ref=el('img',null,'reference');ref.src='reference';side.append(el('p','Referência','guide'),ref)}
  const st=e.style;
  if(data.typography.review)side.append(el('p','Confirma caracteres e fontes na prévia · '+[...data.typography.missing,...data.typography.unavailable].join(' '),'warn'));
  if(data.audience){
   const a=data.audience,detail=el('details',null,'studio');
   detail.append(el('summary','Direção · '+a.name));
   for(const line of [a.direction,a.sound,a.verify])detail.append(el('p',line,'guide'));
   side.append(detail);
  }
  if(!dirty&&data.copy?.findings.length){
   for(const f of data.copy.findings)side.append(el('p',f.where+' · '+(f.excerpt||'')+' '+f.advice,'warn'));
  }
  const mix=el('details',null,'studio');mix.append(el('summary','Voz e volume final'));
  const setMix=(k,v)=>{e.mix={...e.mix,[k]:v}};
  const voice=field('Tratamento',e.mix?.voice||'original',['original','clean','dialogue','speech','neural'],x=>setMix('voice',x));
  ['Original','Limpeza leve','Diálogo','Voz com ruído','Neural (RNNoise)'].forEach((x,i)=>voice.lastChild.options[i].text=x);
  const levels=['Original',...Array.from({length:13},(_,i)=>String(i-24))];
  if(e.mix?.lufs!=null&&!levels.includes(String(e.mix.lufs)))levels.push(String(e.mix.lufs));
  const level=field('Volume em LUFS',e.mix?.lufs??'Original',levels,x=>setMix('lufs',x==='Original'?null:+x));
  mix.append(row(voice,level),el('p','Compara a voz em auscultadores. A normalização mede o programa inteiro.','guide'));side.append(mix);
  side.append(row(...['ink','accent','paper'].map((k,i)=>field(['Texto','Destaque','Fundo'][i],st[k],'color',x=>st[k]=x))));
  side.append(row(field('Título',st.titleFont,data.fonts,x=>st.titleFont=x),field('Legenda',st.captionFont,data.fonts,x=>st.captionFont=x),field('Legendar',st.captions,'checkbox',x=>st.captions=x)));
  if(e.brand)side.append(el('p','Identidade aplicada'+(e.brand.font?' · fonte incorporada':'')+(e.brand.logo?' · logótipo':'')+'.','guide'));
  side.append(el('p','Guarda para atualizar as imagens. Os efeitos e legendas entram na renderização.','guide'));
  for(const [i,b] of beats().entries()){
   const d=e.designs[b.id]||{},saved=data.beats.find(y=>y.id===b.id),wrap=el('div',null,'shot');
   wrap.dataset.beat=b.id;wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Direção de '+b.id);
   const set=(k,x)=>{e.designs[b.id]={...e.designs[b.id],[k]:x}};
   wrap.append(button(clock(b.at)+'   /   '+b.id,()=>jump(b.start,false,i),'time'),el('div',line(b)||'Sem fala','spoken'));
   const thumb=button('',()=>jump(b.start,false,i),'thumb');
   thumb.setAttribute('aria-label','Ver '+b.id);thumb.style.aspectRatio=data.cfg.width+'/'+data.cfg.height;
   if(data.cfg.height>data.cfg.width)thumb.classList.add('portrait');
   if(saved){const img=el('img');img.src=saved.still;img.alt='Plano '+(i+1);thumb.append(img)}
   if(e.brand?.logo){const logo=el('img',null,'mark');logo.src='logo';thumb.append(logo)}
   const t=el('span',d.title||'');t.style.color=st.ink;t.dir='auto';t.lang=data.typography.locale;t.style.fontFamily='"'+(e.brand?.font?'Marca':st.titleFont)+'",'+data.stack;thumb.append(t);wrap.append(thumb);
   if(saved?.missing)wrap.append(el('p','Falta o ficheiro '+saved.asset,'warn'));
   wrap.append(row(field('Título',d.title||'','text',x=>{set('title',x);t.textContent=x}),field('Rótulo',d.label||'','text',x=>set('label',x))),
    row(field('Visual',d.visual||saved?.visual||'','text',x=>set('visual',x))),
    row(field('B-roll',d.asset||'',['',...new Set([...data.assets,...(d.asset?[d.asset]:[])])],x=>set('asset',x)),field('Effect',d.effect||'natural',['natural','zoom-in','zoom-out','mono','contrast'],x=>set('effect',x))),
    row(field('Motion',d.motion||st.motion,data.motions,x=>set('motion',x)),field('Accent',d.tint||st.accent,'color',x=>set('tint',x)),field('Captions',d.captions??st.captions,'checkbox',x=>set('captions',x))));
   const finish=el('details',null,'studio');finish.append(el('summary','Cor, nitidez e ganho'));
   const grade=field('Cor',d.grade||'original',['original','natural','soft','warm','cool','silver'],x=>set('grade',x));
   ['Original','Natural','Suave','Quente','Fria','Prata'].forEach((x,i)=>grade.lastChild.options[i].text=x);
   const number=(key,title,start,min,max,step=.01)=>{
    const c=field(title,d[key]??start,'number',v=>set(key,v===''?start:Number(v)));Object.assign(c.lastChild,{min,max,step});return c;
   };
   finish.append(row(grade,number('gainDb','Ganho de voz (dB)',0,-30,12,.5)),row(number('brightness','Brilho',0,-.2,.2),number('contrast','Contraste',1,.65,1.4),number('gamma','Gama',1,.7,1.4)),row(number('saturation','Saturação',1,0,1.7),number('sharpen','Nitidez',0,0,1)));wrap.append(finish);
   if(data.cfg.target){
    const proof=button('Ver composição com guias',async()=>{
     if(dirty)return show('Guarda o storyboard para atualizar as guias.');
     proof.disabled=true;
     try{
      const shot=await api('frame',{revision:e.revision,target:data.cfg.target,beat:b.id,primary:true});
      const img=el('img');img.src=shot.filename+'?t='+Date.now();img.alt='Guias de '+b.id;thumb.replaceChildren(img);
      if(shot.review||shot.issues.length)show(shot.review?'Confirma o foco ou escolhe outro plano.':'Revê '+shot.issues.join(', '));
     }catch(err){show(err.message)}finally{proof.disabled=false}
    },'time');wrap.append(proof);
    let focus=d.focus||[.5,.5];
    const axis=(at,key)=>field(key,focus[at],'number',v=>{focus=[...focus];focus[at]=Number(v);set('focus',focus)});
    const points=row(axis(0,'Foco X'),axis(1,'Foco Y'),field('Posição',d.placement||(data.cfg.width<data.cfg.height?'top':'left'),['top','left','center','right'],v=>set('placement',v)));
    for(const input of points.querySelectorAll('input')){input.min=0;input.max=1;input.step=.05}
    wrap.append(points,button('Confirmar foco neste plano',()=>{remember();set('focus',focus);mark();show('Foco escolhido. Guarda o storyboard.')},'time'));
   }
   side.append(wrap);
  }
  const btn=button(data.gates.board&&!dirty?'Abrir revisão':'Aprovar storyboard',()=>data.gates.board&&!dirty?go('review'):approveStage('board'),'white');
  btn.disabled=!data.gates.cut;if(btn.disabled)side.append(el('p','Aprova o corte para continuar.','warn'));actions.append(btn);
 }else{
  side.append(el('p',data.gates.render?'Vê a versão renderizada e regista as alterações pelo tempo.':'A pré-visualização mostra o corte. Aprova o storyboard para renderizar os efeitos.','guide'));
  for(const [bi,b] of beats().entries()){const jumpBtn=button(clock(b.at)+'   '+(line(b)||b.id),()=>jump(b.start,false,bi),'issue');jumpBtn.dataset.beat=b.id;side.append(jumpBtn)}
  const note=el('input');note.setAttribute('aria-label','Nota neste ponto');note.placeholder='Nota neste ponto…';note.maxLength=1200;
  const add=()=>{if(!note.value.trim())return;remember();e.notes.push({source:sec(Math.min(data.cfg.duration,toSource(v.currentTime))),beat:e.clips[index].id,text:note.value.trim()});after()};
  note.onkeydown=ev=>{if(ev.key==='Enter')add()};side.append(row(note,button('Adicionar',add)));
  for(const [i,n] of e.notes.entries()){
   const t=toTimeline(n.source),box=el('div',null,'note');
   box.append(button(t===null?'Fora do corte':clock(t),()=>jump(n.source),'time'),el('span',n.text),button('×',()=>{remember();e.notes.splice(i,1);after()},'time'));side.append(box);
  }
  if(!data.gates.render){
   const choice=el('select');choice.append(new Option('HyperFrames','hyperframes'),new Option('Remotion','remotion'));
   const master=el('input');master.type='checkbox';const toggleMaster=el('label','Include ProRes 422 HQ master (large file) ');toggleMaster.append(master);side.append(row(toggleMaster));
   const btn=button('Render',()=>operate('render',{engine:choice.value,master:master.checked},'Rendering shots…'),'white');btn.disabled=!data.gates.board;actions.append(choice,btn);
  }else if(!data.gates.final||dirty)actions.append(button('Approve final video',()=>approveStage('final'),'white'));
  else {socialPanel(side);actions.append(button(e.render?.master?'Export MP4 + MOV + SRT':'Export MP4 + SRT',()=>operate('export',{}),'white'))}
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
async function load(){
 data=await api('state');
 // A new take has the same address, so the players must let go of the old one.
 if(take&&take!==data.cfg.sha){v.removeAttribute('src');program.forget()}take=data.cfg.sha;e=clone(data.edit);dirty=false;document.body.dataset.revision=e.revision;
 $('project').textContent=data.cfg.name;$('format').textContent=data.cfg.width+' × '+data.cfg.height+'  ·  '+data.cfg.fps+' fps';
 $('saved').textContent='Saved  ·  v'+e.revision;$('save').disabled=true;
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 if(e.brand?.font){const f=new FontFace('Marca','url(font)');f.load().then(x=>document.fonts.add(x))}
 go(tab);paint();
}
async function save(){if(dirty){await api('save',e);await load()}}
async function operate(op,opts,text){
 if(locked)return;locked=true;v.pause();document.querySelector('main').inert=true;document.querySelector('header').inert=true;
 try{
  await save();
  if(op==='save')return show('Changes saved.');
  if(text)show(text,true);
  const r=await api(op,{...opts,revision:e.revision});
  if(op==='social')lastDelivery=r;
  await load();
  if(op==='approve'&&!opts.quiet)go(opts.stage==='cut'?'board':'review');
  if(op==='render')go('review');
  if(op==='social')$('side').scrollTop=$('side').scrollHeight;
  show(op==='social'?r.ready+' format(s) exported.':op==='export'?'Exported · '+r.file:op==='approve'?'Approval saved.':'Render complete.');
 return true;
 }catch(err){show(err.message);return false}finally{locked=false;document.querySelector('main').inert=false;document.querySelector('header').inert=false}
}
function approveStage(stage){if(confirm('Confirm approval for '+({cut:'the cut',board:'the storyboard',final:'the final version',all:'cut & storyboard'})[stage]+'?'))operate('approve',{stage})}
$('save').onclick=()=>operate('save');$('play').onclick=play;v.onclick=$('program').onclick=play;v.onplay=()=>{$('play').textContent='Ⅱ';startTick()};v.onpause=()=>{$('play').textContent='▶';renderFrame()};v.onseeked=renderFrame;v.ontimeupdate=renderFrame;
$('prev').onclick=()=>{if(inPlay())return stepShot(-1);const t=Math.max(0,index-1);jump(e.clips[t].start,false,t)};$('next').onclick=()=>{if(inPlay())return stepShot(1);const t=Math.min(index+1,e.clips.length-1);jump(e.clips[t].start,false,t)};
$('full').onclick=()=>(inPlay()?document.querySelector('.screen'):v).requestFullscreen();$('split').onclick=split;$('remove').onclick=remove;
$('moveLeft').onclick=()=>moveShot(-1);$('moveRight').onclick=()=>moveShot(1);
$('undo').onclick=()=>travel(undo,redo);$('redo').onclick=()=>travel(redo,undo);
$('switch').onclick=()=>{source=!source;jump(v.currentTime,source);highlight();renderFrame()};
$('wysiwyg').onclick=()=>{wysiwygOn=!wysiwygOn;$('wysiwyg').setAttribute('aria-pressed',String(wysiwygOn));$('wysiwyg').textContent='WYSIWYG: '+(wysiwygOn?'On':'Off');renderFrame()};
$('guides').onclick=()=>{guidesOn=!guidesOn;$('guides').setAttribute('aria-pressed',String(guidesOn));renderFrame()};
$('zoom').oninput=()=>{paint();if(inPlay())paintFilm()};window.onresize=()=>{if(e){paint();if(inPlay()){program.size(data.cfg.width,data.cfg.height);paintFilm();filmFrame(program.time,index)}}};
document.querySelectorAll('nav button').forEach(n=>n.onclick=()=>go(n.dataset.tab));
function trimToPlayhead(edge){
 if(tab!=='cut'||!e)return;
 const c=e.clips[index],t=sec(toSource(v.currentTime));
 if(t<c.start-5&&edge==='out'||t>c.end+5&&edge==='in')return show('Move playhead closer to the active shot before trimming.');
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
  else if(k==='l'){ev.preventDefault();if(v.paused){v.playbackRate=1;play()}else{v.playbackRate=v.playbackRate>=2?1:v.playbackRate>=1.5?2:1.5;show('Speed '+v.playbackRate+'x')}}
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
 $('tlFormatHelp').textContent=format==='resolve'?'Um ficheiro com a montagem e o material usado. No Resolve usa File › Import › Timeline.':format==='all'?'Inclui as quatro sequências e uma segunda cópia dos ficheiros no OTIOZ.':'Leva a pasta inteira. Se mudares de computador, volta a ligar os ficheiros na pasta media.';
 $('tlHandleWarning').hidden=+$('tlHandles').value===0;
 $('tlCreate').textContent=dirty?'Guardar e criar projeto editável':'Criar projeto editável';
}
$('tlFormat').onchange=$('tlHandles').onchange=tlExplain;
$('tlClose').onclick=()=>tlDialog.close();
tlDialog.oncancel=event=>{if(locked)event.preventDefault()};
$('tlOpen').onclick=()=>{
 if(!data||locked)return;
 v.pause();
 $('tlSpec').textContent=data.cfg.width+' × '+data.cfg.height+' · '+data.cfg.fps+' fps · '+e.clips.length+(e.clips.length===1?' plano':' planos')+' · '+clock(edited());
 $('tlNotes').checked=$('tlGraphics').checked=false;
 $('tlHandles').value='0';$('tlNotes').disabled=!e.notes.length;
 $('tlGraphics').disabled=!data.gates.board||dirty;
 $('tlGraphicHelp').textContent=$('tlGraphics').disabled?'Disponível depois de guardar e aprovar o corte e o storyboard. Os títulos seguem como marcadores.':'Podes mover a camada com títulos, logótipo e legendas. O texto da camada fica renderizado.';
 $('tlResult').hidden=true;$('tlForm').hidden=false;$('tlStatus').textContent='';
 tlExplain();tlDialog.showModal();
};
$('tlCreate').onclick=async()=>{
 if(locked)return;
 const options={format:$('tlFormat').value,handles:+$('tlHandles').value,notes:$('tlNotes').checked,graphics:$('tlGraphics').checked};
 locked=true;
 $('tlForm').inert=true;$('tlClose').disabled=true;$('tlStatus').textContent='A preparar a montagem e a verificar cada pista…';
 try{
  await save();
  const result=await api('timeline',{revision:e.revision,...options});
  const folder=el('input');folder.readOnly=true;folder.value=result.folder;folder.setAttribute('aria-label','Pasta de exportação');folder.onclick=()=>folder.select();
  const reveal=button('Abrir pasta',async()=>{
   try{await api('open-timeline',{id:result.id,revision:e.revision})}
   catch(err){$('tlStatus').textContent=err.message}
  },'white');
  const copy=button('Copiar caminho',async()=>{
   try{await navigator.clipboard.writeText(result.folder);copy.textContent='Copiado'}catch{folder.select()}
  });
  const more=button('Criar outra versão',()=>{$('tlForm').hidden=false;$('tlResult').hidden=true;$('tlStatus').textContent='';tlExplain()});
  $('tlForm').hidden=true;
  $('tlResult').replaceChildren(el('h3','Editable project created'),el('p',result.files.join(' · ')),...result.tracks.map(tr=>el('div',tr.name+' · '+tr.clips)),folder,row(reveal,copy),el('p','Read README.txt to open the timeline and verify audio, cuts, and captions.'),more);
  $('tlResult').hidden=false;$('tlStatus').textContent='';tlDialog.scrollTop=0;reveal.focus();
 }catch(err){$('tlStatus').textContent=err.message}
 finally{locked=false;$('tlForm').inert=false;$('tlClose').disabled=false}
};
// The agent working on this computer gets the note, the revision and the selected shot.
$('tellClose').onclick=()=>$('tellDialog').close();
$('tell').onclick=()=>{
 if(locked||!e)return;
 $('tellInfo').textContent='Your edits are saved first. '+(e.clips[index]?'The agent also sees that shot '+(index+1)+' is selected.':'');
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
const steps={listen:'Transcribing speech',apply:'Editing the shots',reframe:'Following faces',index:'Looking through the images',audit:'Checking picture and sound',rough:'Rendering the rough cut',render:'Rendering the video',social:'Preparing the formats',export:'Exporting',timeline:'Preparing the timeline',music:'Adding music',align:'Aligning to the music',assemble:'Assembling the cut'};
async function pollLive(){
 if(document.hidden)return;
 try{
  const {listening,activity:a}=await api('live'),text=a&&(a.text||steps[a.cmd]&&steps[a.cmd]+(a.state==='done'?' · done':a.state==='failed'?' · failed':'…'));
  $('tell').classList.toggle('linked',listening);$('tell').title=listening?'Your agent is connected':'No agent is listening. It gets the message the next time it checks.';
  $('live').hidden=!text;$('live').dataset.state=a?.state||'working';if(text&&$('liveStatus').textContent!==text)$('liveStatus').textContent=text;
 }catch{}
}
function connectEvents(){
 pollLive();setInterval(pollLive,1500);
 if(typeof EventSource==='undefined')return;
 const es=new EventSource('events');
 es.addEventListener('revision',ev=>{
  if(locked||!e)return;
  try{
   const {revision}=JSON.parse(ev.data);
   if(revision===e.revision)return;
   if(!dirty){const was=clone(e);load().then(()=>{renderFrame();const n=flashChanges(was);show('Same film, version '+revision+(n?' · '+n+(n===1?' change':' changes'):''))}).catch(()=>{})}
   else{show('Project updated externally (rev '+revision+'). Save or reload to sync.',true)}
  }catch{}
 });
}
program=lumeProgram({stage:$('program'),onFrame:filmFrame,onState:filmState});
load().then(()=>{renderFrame();connectEvents()}).catch(err=>show(err.message,true));
