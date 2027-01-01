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
 // Two more players carry the sound that runs past a cut, before the next picture or after the last one.
 const spill=[0,1].map(()=>{const m=make('audio','',frame);m.preload='auto';return {m,shot:null}});
 let film={shots:[],seconds:0,overlays:[],sounds:[],score:null,speech:[]},now=0,playing=false,origin=0,timer=0,audio=null,live=[],covers=new Map(),turn=0,onAudio=false,desk=null;
 const buffers=new Map();

 const context=()=>{
  if(audio)return audio;
  audio=new AudioContext({latencyHint:'interactive'});
  // A slow device, such as wireless headphones, may start or stop after the film has. The moment on screen stays and the clock changes.
  audio.addEventListener('statechange',()=>{if(playing&&onAudio!==(audio.state==='running')){now=clamp(wall()-origin,0,film.seconds);start()}});
  const gain=to=>{const g=audio.createGain();g.connect(to);return g},end=audio.createDynamicsCompressor(),out=gain(audio.destination);
  for(const [k,v] of Object.entries({threshold:-1,knee:0,ratio:20,attack:.001,release:.05}))end[k].value=v;
  out.gain.value=10**(-.57/20);end.connect(out);
  // The footage and the music each have a level that steps back under sounds marked as duck.
  desk={end,footage:gain(end),music:gain(end),chain:[],meters:new Map()};treat();
  return audio;
 };
 /** The same voice treatment as the render, except noise removal, which only the export does. */
 function treat(){
  if(!desk)return;
  for(const n of desk.chain)n.disconnect();desk.chain=[];
  const add=(node,set)=>{for(const [k,v] of Object.entries(set))if(typeof v==='string')node[k]=v;else node[k].value=v;desk.chain.push(node);return node};
  const low={clean:72,dialogue:75,speech:78,neural:75}[film.voice],squeeze={dialogue:[.125,2.3,.018,.17,1.35],speech:[.112,2.5,.015,.17,1.4],neural:[.12,2.2,.016,.16,1.3]}[film.voice];
  if(low)add(audio.createBiquadFilter(),{type:'highpass',frequency:low,Q:0});
  if(film.voice==='dialogue')add(audio.createBiquadFilter(),{type:'peaking',frequency:260,Q:1.2,gain:-1.6});
  if(squeeze){
   const [level,ratio,attack,release,up]=squeeze,db=20*Math.log10(level);
   add(audio.createDynamicsCompressor(),{threshold:db,ratio,attack,release,knee:6});
   // Browsers add their own make-up gain, which is taken back before adding the one of the render.
   add(audio.createGain(),{gain:up*10**(db*(1-1/ratio)*.6/20)});
  }
  const path=[...desk.chain,desk.footage];for(let i=1;i<path.length;i++)path[i-1].connect(path[i]);
  desk.in=path[0];for(const g of desk.meters.values()){g.disconnect();g.connect(desk.in)}
 }
 // Sent through the mixer a recording can be louder than it was filmed. An element alone stops at its own level.
 function level(m,gain){
  if(!desk){m.volume=clamp(gain);return}
  let g=desk.meters.get(m);
  if(!g){g=audio.createGain();audio.createMediaElementSource(m).connect(g);g.connect(desk.in);desk.meters.set(m,g);m.volume=1}
  g.gain.value=gain;
 }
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
  const put=(s,gain,length,to,fade)=>{
   const buffer=load(s.url).buffer;if(!buffer)return;
   const at=s.at||0,skip=Math.max(0,now-at),left=Math.min(length,buffer.duration-(s.start||0))-skip;if(left<=.01)return;
   const src=ctx.createBufferSource(),level=ctx.createGain();src.buffer=buffer;level.gain.value=gain;src.connect(level).connect(to);
   fade?.(level.gain,base);src.start(Math.max(ctx.currentTime,base+at),(s.start||0)+skip,left);live.push(src);
  };
  for(const s of film.sounds)put(s,10**((s.gainDb||0)/20),length(s),desk.end);
  const m=film.score;if(m)put({url:m.url,at:0,start:m.offset},10**((m.gain||0)/20),film.seconds,desk.music,(g,base)=>{
   const full=10**((m.gain||0)/20),from=ctx.currentTime;
   // Music steps back while someone speaks and leaves at the end, as it does in the finished video.
   for(const [a,b] of film.speech){if(base+b<from)continue;g.setTargetAtTime(full*.4,Math.max(from,base+a),.03);g.setTargetAtTime(full,Math.max(from,base+b),.18)}
   g.setTargetAtTime(0,Math.max(from,base+film.seconds-.55),.16);
  });
 }

 // The address carries the version of the file, so a new take is never mistaken for the one in the browser's memory.
 /** Footage steps back while a sound marked as duck is heard, as the sidechain of the render does. */
 function duck(run){
  if(!desk)return;
  let power=0;
  if(run)for(const s of film.sounds){
   if(!s.duck)continue;
   const peaks=load(s.url).peaks,inside=now-(s.at||0);if(!peaks||inside<0||inside>=length(s))continue;
   const at=Math.round(((s.start||0)+inside)*100),part=peaks.subarray(Math.max(0,at-2),at+3);let sum=0;for(const p of part)sum+=p*p;
   if(part.length)power+=sum/part.length/2*10**((s.gainDb||0)/10);
  }
  const loud=Math.sqrt(power),set=(g,from)=>{const to=loud>from?(loud/from)**-.8:1;g.gain.setTargetAtTime(to,audio.currentTime,to<g.gain.value?.015:.13)};
  set(desk.footage,.025);set(desk.music,.03);
 }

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
  const s=layer.shot,inside=clamp(time-s.at,0,s.length),picture=(s.asset?s.offset||0:s.start)+inside*s.speed;
  const gain=loud*10**((s.gainDb||0)/20);
  if(layer.still.hidden){follow(layer.video,picture,s.speed,run);layer.video.muted=!!s.asset||!film.voiced;if(!s.asset)level(layer.video,gain)}
  if(s.asset&&film.voiced){follow(layer.voice,s.start+inside*s.speed,s.speed,run);level(layer.voice,gain)}
 }
 /** Sound that crosses a cut: the next shot heard early, or the last one heard late. */
 function across(run){
  const shots=film.shots,soon=.8;
  // The one being heard comes first, then the one about to start, which waits on its first instant.
  const find=(from,to)=>film.voiced?shots.filter(s=>from(s)<to(s)-.001&&now<to(s)&&now>=from(s)-soon).sort((a,b)=>from(a)-from(b))[0]:null;
  const parts=[[s=>s.at-s.lead/s.speed,s=>s.at,s=>s.start],[s=>s.at+s.length,s=>s.at+s.length+s.trail/s.speed,s=>s.start+s.length*s.speed]];
  parts.forEach(([from,to,source0],i)=>{
   const p=spill[i],s=find(from,to);p.shot=s||null;if(!s){if(!p.m.paused)p.m.pause();return}
   source(p.m,main());const on=now>=from(s),anchor=i?from(s):to(s);
   follow(p.m,source0(s)+((on?now:from(s))-anchor)*s.speed,s.speed,run&&on);level(p.m,on?10**((s.gainDb||0)/20):0);
  });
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
  across(run);duck(run);onFrame?.(now,i);
 }
 // One clock for as long as it lasts. It is only chosen again here, together with the moment it counts from.
 const wall=()=>onAudio?audio.currentTime:performance.now()/1000;
 const start=()=>{onAudio=audio?.state==='running';schedule();origin=wall()-now};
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
  playing=true;start();onState?.('play');tick();
 }
 function pause(){
  turn++;const was=playing;playing=false;cancelAnimationFrame(timer);silence();
  for(const l of layers){l.video.pause();l.voice.pause()}for(const p of spill)p.m.pause();for(const n of covers.values())n.pause?.();
  if(film.shots.length)paint(false);if(was)onState?.('pause');
 }
 function seek(t){
  now=clamp(t,0,film.seconds);
  if(playing){for(const l of layers){l.video.pause();l.voice.pause()}for(const p of spill)p.m.pause();start();paint(true)}else paint(false);
 }
 /** Swaps in a newer edit and carries on from the same moment. */
 function update(next){
  const resume=playing;if(resume)pause();
  film=next;now=clamp(now,0,film.seconds);treat();
  for(const l of layers){l.shot=null}
  for(const n of covers.values())n.remove();covers.clear();
  for(const s of film.sounds)load(s.url);if(film.score)load(film.score.url);
  if(film.shots.length)paint(false);if(resume)play();
 }
 function size(w,h){const W=stage.clientWidth,H=stage.clientHeight,k=Math.min(W/w,H/h);Object.assign(frame.style,{width:w*k+'px',height:h*k+'px',left:(W-w*k)/2+'px',top:(H-h*k)/2+'px'})}
 const forget=()=>{for(const l of layers){for(const m of [l.video,l.voice]){m.removeAttribute('src');m.load()}l.shot=null}for(const p of spill){p.m.removeAttribute('src');p.m.load()}};
 return {play,pause,seek,update,forget,size,length,peaks:s=>load(s.url).peaks,error:s=>load(s.url).error,get time(){return now},get playing(){return playing},get seconds(){return film.seconds}};
};
