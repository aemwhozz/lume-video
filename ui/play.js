'use strict';
// The film as it stands now, played from the edit itself. Nothing is rendered: shots, joins, overlays,
// music and every extra sound are put together live, in the time of the finished film.
window.lumeProgram=function({stage,onFrame,onState}){
 const IMAGE=/\.(png|jpe?g|webp)$/i,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const make=(tag,cls,parent)=>{const n=document.createElement(tag);if(cls)n.className=cls;parent?.append(n);return n};
 const frame=make('div','frame',stage);
 // Two layers take turns. While one plays, the other waits on the first frame of the next shot.
 const layers=[0,1].map(()=>{
  const box=make('div','layer',frame),video=make('video','',box),still=make('img','',box),voice=make('audio','',box);
  for(const m of [video,voice]){m.preload='auto';m.playsInline=true}still.alt='';box.hidden=true;
  return {box,video,still,voice,shot:null};
 });
 const grid=make('canvas','grid',frame),dip=make('div','dip',frame),over=make('div','over',frame);
 let film={shots:[],seconds:0,overlays:[],sounds:[],score:null,speech:[]},now=0,playing=false,origin=0,timer=0,audio=null,live=[],covers=new Map(),turn=0;
 const buffers=new Map();

 const context=()=>audio??=new AudioContext({latencyHint:'interactive'});
 // A decoder that never plays needs no click from the person, so waveforms appear at once.
 const decoder=new OfflineAudioContext(2,1,48000);
 function load(url){
  if(!buffers.has(url)){
   const entry={buffer:null,peaks:null,error:null};buffers.set(url,entry);
   entry.ready=fetch(url).then(r=>{if(!r.ok)throw Error('Missing sound');return r.arrayBuffer()}).then(b=>decoder.decodeAudioData(b)).then(b=>{
    const step=Math.round(b.sampleRate/100),data=b.getChannelData(0),peaks=new Float32Array(Math.ceil(b.length/step));
    for(let i=0;i<b.length;i++){const k=i/step|0,v=Math.abs(data[i]);if(v>peaks[k])peaks[k]=v}
    entry.buffer=b;entry.peaks=peaks;onState?.('sound');
   }).catch(err=>{entry.error=err.message;onState?.('sound')});
  }
  return buffers.get(url);
 }
 const length=s=>Math.max(0,(s.end??load(s.url).buffer?.duration??s.start??0)-(s.start||0));

 function silence(){for(const n of live)try{n.stop()}catch{}live=[]}
 function schedule(){
  silence();const ctx=context(),base=ctx.currentTime-now;
  const put=(s,gain,length,fade)=>{
   const buffer=load(s.url).buffer;if(!buffer)return;
   const at=s.at||0,skip=Math.max(0,now-at),left=Math.min(length,buffer.duration-(s.start||0))-skip;if(left<=.01)return;
   const src=ctx.createBufferSource(),level=ctx.createGain();src.buffer=buffer;level.gain.value=gain;src.connect(level).connect(ctx.destination);
   fade?.(level.gain,base);src.start(Math.max(ctx.currentTime,base+at),(s.start||0)+skip,left);live.push(src);
  };
  for(const s of film.sounds)put(s,10**((s.gainDb||0)/20),length(s));
  const m=film.score;if(m)put({url:m.url,at:0,start:m.offset},10**((m.gain||0)/20),film.seconds,(g,base)=>{
   const full=10**((m.gain||0)/20),from=ctx.currentTime;
   // Music steps back while someone speaks and leaves at the end, as it does in the finished video.
   for(const [a,b] of film.speech){if(base+b<from)continue;g.setTargetAtTime(full*.4,Math.max(from,base+a),.03);g.setTargetAtTime(full,Math.max(from,base+b),.18)}
   g.setTargetAtTime(0,Math.max(from,base+film.seconds-.55),.16);
  });
 }

 // The address carries the version of the file, so a new take is never mistaken for the one in the browser's memory.
 const main=()=>'preview?'+(film.take||''),extra=name=>'broll/'+encodeURIComponent(name)+'?'+(film.stamps?.[name]||'');
 const url=s=>s.asset?extra(s.asset):main();
 const source=(m,src)=>{if(m.getAttribute('src')!==src){m.src=src;m.load()}};
 function fill(layer,shot){
  if(layer.shot===shot)return;layer.shot=shot;
  const image=shot.asset&&IMAGE.test(shot.asset);layer.video.hidden=image;layer.still.hidden=!image;
  if(image){layer.video.pause();layer.still.src=url(shot)}else source(layer.video,url(shot));
  if(shot.asset&&film.voiced)source(layer.voice,main());else layer.voice.pause();
  const fit=shot.focus||shot.asset?'cover':'contain',place=shot.focus?shot.focus.map(n=>n*100+'%').join(' '):'50% 50%';
  for(const n of [layer.video,layer.still]){n.style.objectFit=fit;n.style.objectPosition=place;n.style.filter=shot.filter||''}
 }
 function follow(m,want,rate,run){
  if(!Number.isFinite(m.duration)&&m.readyState<1)return;
  want=clamp(want,0,Math.max(0,(m.duration||1e9)-.02));
  if(m.playbackRate!==rate)m.playbackRate=rate;
  const off=Math.abs(m.currentTime-want);
  if(run){if(m.paused){if(off>.02)m.currentTime=want;m.play().catch(()=>{})}else if(off>.16&&!m.seeking)m.currentTime=want}
  else{if(!m.paused)m.pause();if(off>.008)m.currentTime=want}
 }
 function set(layer,time,run,loud){
  const s=layer.shot,inside=clamp(time-s.at,0,s.length),picture=s.asset?(s.offset||0)+inside:s.start+inside*s.speed;
  const gain=clamp(loud*10**((s.gainDb||0)/20));
  if(layer.still.hidden){follow(layer.video,picture,s.asset?1:s.speed,run);layer.video.muted=!!s.asset||!film.voiced;layer.video.volume=gain}
  if(s.asset&&film.voiced){follow(layer.voice,s.start+inside*s.speed,s.speed,run);layer.voice.volume=gain}
 }
 const plain=layer=>{const s=layer.box.style;s.clipPath=s.transform=s.filter=s.maskImage='';s.opacity=1;s.zIndex=1};
 const inset=(t,r,b,l)=>'inset('+[t,r,b,l].map(n=>n*100+'%').join(' ')+')';
 // The browser version of each join. The rendered one comes from FFmpeg and may differ by a few pixels.
 function join(kind,a,b,q){
  const A=a.box.style,B=b.box.style,r=1-q;B.zIndex=2;
  const soft=to=>{const edge=q*140-40;B.maskImage='linear-gradient(to '+to+',#000 '+edge+'%,transparent '+(edge+40)+'%)'};
  const jobs={
   fade(){B.opacity=q},dissolve(){B.opacity=q},
   fadeblack(){dip.style.background='#000';dip.style.opacity=1-Math.abs(q*2-1);B.opacity=q<.5?0:1},
   fadewhite(){dip.style.background='#fff';dip.style.opacity=1-Math.abs(q*2-1);B.opacity=q<.5?0:1},
   wipeleft(){B.clipPath=inset(0,0,0,r)},wiperight(){B.clipPath=inset(0,r,0,0)},wipeup(){B.clipPath=inset(r,0,0,0)},wipedown(){B.clipPath=inset(0,0,r,0)},
   slideleft(){A.transform='translateX('+-q*100+'%)';B.transform='translateX('+r*100+'%)'},slideright(){A.transform='translateX('+q*100+'%)';B.transform='translateX('+-r*100+'%)'},
   slideup(){A.transform='translateY('+-q*100+'%)';B.transform='translateY('+r*100+'%)'},slidedown(){A.transform='translateY('+q*100+'%)';B.transform='translateY('+-r*100+'%)'},
   smoothleft(){soft('left')},smoothright(){soft('right')},smoothup(){soft('top')},smoothdown(){soft('bottom')},
   circleopen(){B.clipPath='circle('+q*72+'% at 50% 50%)'},circleclose(){A.zIndex=3;A.clipPath='circle('+r*72+'% at 50% 50%)'},
   radial(){B.maskImage='conic-gradient(#000 '+q*360+'deg,transparent '+(q*360+4)+'deg)'},
   zoomin(){A.zIndex=3;A.transform='scale('+(1+q*q*5)+')';A.opacity=1-clamp(q*2-1)},
   hblur(){const px=(1-Math.abs(q*2-1))*26;A.filter=B.filter='blur('+px+'px)';B.opacity=q},
   pixelize(){const top=q<.5?a:b,cells=Math.max(10,Math.round(160*Math.abs(q*2-1)**1.5)),ctx=grid.getContext('2d');B.opacity=q<.5?0:1;
    grid.width=cells;grid.height=Math.max(1,Math.round(cells*frame.clientHeight/Math.max(1,frame.clientWidth)));const from=top.still.hidden?top.video:top.still;
    try{ctx.drawImage(from,0,0,grid.width,grid.height);grid.hidden=false}catch{}}
  };
  (jobs[kind]||jobs.fade)();
 }
 function paint(run){
  const shots=film.shots;grid.hidden=true;dip.style.opacity=0;
  let i=shots.findLastIndex(s=>s.at<=now+1e-6);if(i<0)i=0;
  const shot=shots[i];if(!shot)return;
  const cur=layers[i%2],other=layers[(i+1)%2],before=shots[i-1],mixing=before&&shot.overlap>0&&now<shot.at+shot.overlap-1e-6;
  plain(cur);plain(other);fill(cur,shot);cur.box.hidden=false;
  if(mixing){
   const q=clamp((now-shot.at)/shot.overlap);fill(other,before);other.box.hidden=false;
   set(other,now,run,1-q);set(cur,now,run,q);join(shot.transition,other,cur,q);
  }else{
   set(cur,now,run,1);other.box.hidden=true;
   const next=shots[i+1];
   if(next){fill(other,next);set(other,next.at,false,0)}else if(other.shot){other.video.pause();other.voice.pause()}
  }
  for(const o of film.overlays){
   let n=covers.get(o.id);const on=now>=o.start&&now<o.end;
   if(!n){n=make(IMAGE.test(o.asset)?'img':'video','',over);n.muted=true;n.playsInline=true;n.src=extra(o.asset);covers.set(o.id,n)}
   const b=o.box,s=n.style;s.left=b.x*100+'%';s.top=b.y*100+'%';s.width=b.width*100+'%';s.height=b.height*100+'%';s.opacity=o.opacity??1;n.hidden=!on;
   if(n.tagName==='VIDEO')follow(n,(o.offset||0)+(on?now-o.start:0),1,run&&on);
  }
  onFrame?.(now,i);
 }
 const wall=()=>audio?.state==='running'?audio.currentTime:performance.now()/1000;
 function tick(){
  if(!playing)return;
  now=wall()-origin;
  if(now>=film.seconds){now=film.seconds;return pause()}
  paint(true);timer=requestAnimationFrame(tick);
 }
 async function play(){
  if(playing||!film.shots.length)return;
  const mine=++turn;if(now>=film.seconds-.02)now=0;
  const ctx=context();await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,400))]);
  await Promise.race([Promise.all([...film.sounds,...(film.score?[film.score]:[])].map(s=>load(s.url).ready)),new Promise(r=>setTimeout(r,8000))]);
  if(mine!==turn)return;
  playing=true;schedule();origin=wall()-now;onState?.('play');tick();
 }
 function pause(){
  turn++;const was=playing;playing=false;cancelAnimationFrame(timer);silence();
  for(const l of layers){l.video.pause();l.voice.pause()}for(const n of covers.values())n.pause?.();
  if(film.shots.length)paint(false);if(was)onState?.('pause');
 }
 function seek(t){
  now=clamp(t,0,film.seconds);
  if(playing){for(const l of layers){l.video.pause();l.voice.pause()}schedule();origin=wall()-now;paint(true)}else paint(false);
 }
 /** Swaps in a newer edit and carries on from the same moment. */
 function update(next){
  const resume=playing;if(resume)pause();
  film=next;now=clamp(now,0,film.seconds);
  for(const l of layers){l.shot=null}
  for(const n of covers.values())n.remove();covers.clear();
  for(const s of film.sounds)load(s.url);if(film.score)load(film.score.url);
  if(film.shots.length)paint(false);if(resume)play();
 }
 function size(w,h){const W=stage.clientWidth,H=stage.clientHeight,k=Math.min(W/w,H/h);Object.assign(frame.style,{width:w*k+'px',height:h*k+'px',left:(W-w*k)/2+'px',top:(H-h*k)/2+'px'})}
 const forget=()=>{for(const l of layers){for(const m of [l.video,l.voice]){m.removeAttribute('src');m.load()}l.shot=null}};
 return {play,pause,seek,update,forget,size,length,peaks:s=>load(s.url).peaks,error:s=>load(s.url).error,get time(){return now},get playing(){return playing},get seconds(){return film.seconds}};
};
