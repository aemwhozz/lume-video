import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {app,asset,audioAsset,check,ff,hash,input,media,nameOK,outputBoard,read,sec,video} from './core.mjs';
import {scoped} from './privacy.mjs';

// Short excerpts of CC0 recordings that ship with Nooncut. Sources are in examples/sounds/SOURCES.md.
// `what` is what the source says was recorded. `show` is what has to be in the picture for it to make sense.
const shelf=path.join(app,'examples','sounds'),library=()=>read(path.join(shelf,'index.json'));
const idle=new Set('the and with from into onto over under for that this are was has its his her their an on in at of to is it as by de do da dos das no na nos nas em um uma uns umas com por para pelo pela que se ao aos os as sobre ser esta estao'.split(' '));
const stem=w=>{if(w.length>5)w=w.replace(/ndo$/,'').replace(/([a-z])\1ing$/,'$1').replace(/ing$/,'');return w.length>3?w.replace(/s$/,''):w};
const tokens=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>1&&!idle.has(w)).map(stem);
function rank(text){
 const words=[...new Set(tokens(text||''))];
 const list=Object.entries(library()).map(([id,{seconds,hit,what,show,tags}])=>{
  const bag=new Set(tokens([id,what,show,tags].join(' ')));
  return {s:{id,what,show,seconds,peakAt:hit},score:words.filter(w=>bag.has(w)||w.length>3&&[...bag].some(x=>x.startsWith(w))).length};
 });
 return {words,list:list.filter(x=>!words.length||x.score).sort((a,b)=>b.score-a.score)};
}
export function sounds(query){
 const list=rank(query).list.map(x=>x.s);
 return {licence:'CC0 1.0, no credit required',count:list.length,sounds:list,
  rule:'Use one only when the picture shows what its `show` field says.',
  next:list.length?'nooncut sounds add PROJECT '+list[0].id+' --json':'Nothing fits. Use the sound of the footage, or nooncut sounds match PROJECT FILE for a request your sound model can follow.'};
}
const fma=q=>'https://freemusicarchive.org/search?adv=1&quicksearch='+encodeURIComponent(q).replace(/%20/g,'+')+'&music-filter-public-domain=1';
/** Where to find recorded music that is free to use. Nooncut opens nothing and downloads nothing. */
export function tracks(words=''){
 check(typeof words==='string'&&words.length<=80,'Describe the music in a few words.');
 // The archive finds nothing for two loose words, so each word gets its own search.
 const list=[...new Set(words.toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter(w=>w.length>1))].slice(0,4);
 return {
  search:[
   ...(list.length?list:['']).map(w=>({name:'Free Music Archive, public domain'+(w?': '+w:''),url:fma(w),use:'Artists publish it, you can listen on the page, and each page states the licence and whether AI made it. Search in English, one word at a time.'})),
   {name:'Incompetech',url:'https://incompetech.com/music/royalty-free/music.html',use:'A large catalogue by mood and tempo. Free with a visible credit to Kevin MacLeod (CC BY).'}
  ],
  artists:['HoliznaCC0','Loyalty Freak Music','Komiku','Monplaisir'].map(name=>({name,url:fma(name)})),
  rules:[
   'Read the licence on the page of the track itself. Prefer CC0, which asks for nothing. CC BY needs a visible credit.',
   'The artist must be the one who published it. On open upload sites people mark famous records as CC0. Those are not free.',
   'Leave out NC in paid or commercial work, and ND and SA unless the person accepts the terms. Old records marked "Common Law Protection" are not free everywhere.',
   'Offer two or three tracks with links so the person can listen and choose. Ask before you download, with the name, the site and the size.',
   'Write the title, artist, link and licence next to the project.',
   'Do not write a song in code. Synthesised notes sound like an old ringtone. Keep code for short effects.'
  ],
  next:'nooncut music PROJECT track.mp3 --revision N --gain=-18 puts it under the film and finds the beats. nooncut align PROJECT --revision N moves the cuts to them.'
 };
}
/** Copy one recording into references/ of a project. Repeating it is harmless. */
export function addSound(p,id){
 const all=library();
 check(nameOK(id||'')&&Object.hasOwn(all,id),'Unknown sound. Run nooncut sounds.');
 const {seconds,hit,what,show}=all[id],name=id+'.ogg',file=scoped(p.root,'references',name),from=fs.readFileSync(path.join(shelf,name));
 if(fs.existsSync(file))check(fs.readFileSync(file).equals(from),'references/ already has another '+name+'.');
 else fs.writeFileSync(file,from,{flag:'wx'});
 return {id,asset:name,what,show,seconds,peakAt:hit,licence:'CC0 1.0',next:place(id,name,hit)};
}
const place=(id,name,hit)=>'{"op":"audio","id":"'+id+'","asset":"'+name+'","at":MOMENT-'+hit+',"gainDb":-6,"cue":"WHAT ON SCREEN MAKES IT"}. Then nooncut sounds check. Ask the person to listen.';

// Six hundred seconds at most. The rate keeps high sounds such as a whistle or a switch.
const longest=600,rate=24000;
/** The loudest 20 ms and the first audible instant, in seconds from `start`. A single stray sample does not count as the loudest. */
function loudest(file,start=0,length=longest){
 const raw=execFileSync(ff,['-v','error','-ss',String(start),...input(file),'-t',String(Math.min(longest,length)),'-map','0:a:0','-ac','1','-ar',String(rate),'-f','f32le','-'],{maxBuffer:2**26,windowsHide:true});
 const size=rate/50,hop=rate/200,count=raw.length>>2,sums=new Float64Array(count+1);let top=0,best=-1,at=0;
 for(let i=0;i<count;i++){const v=raw.readFloatLE(i*4);if(Math.abs(v)>top)top=Math.abs(v);sums[i+1]=sums[i]+v*v}
 for(let i=0;i<count;i+=hop){const end=Math.min(count,i+size),power=sums[end]-sums[i];if(power>best*1.0001){best=power;at=(i+end)/2}}
 // Quiet recordings are judged by their own level, so a soft sound is never taken for silence.
 const floor=Math.min(.00178,top*.05);let first=0;while(first<count&&Math.abs(raw.readFloatLE(first*4))<=floor)first++;
 return {at:sec(at/rate),top,first:first/rate,seconds:sec(count/rate)};
}
/** Bring in a sound that was generated, recorded or downloaded: trim the silent head, level it and find its loudest instant. */
export function bringSound(p,from,{name,start,duration}={}){
 check(typeof from==='string'&&fs.statSync(from,{throwIfNoEntry:false})?.isFile(),'Sound file not found.');
 const a=media(from).streams.find(s=>s.codec_type==='audio');check(a,'This file has no sound.');
 const head=start===undefined?0:Number(start),length=duration===undefined?60:Number(duration);
 check(Number.isFinite(head)&&head>=0&&Number.isFinite(length)&&length>=.05&&length<=600,'Invalid start or duration.');
 const slug=(name??path.parse(from).name).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'sound';
 // The silent head goes first. Then the level is measured on what stays, however late the sound begins.
 const whole=loudest(from,head,duration===undefined?longest:length);check(whole.top>.0005,'This sound is silent.');
 const wait=Math.max(0,whole.first-.02),open=head+wait,keep=duration===undefined?60:length-wait,top=loudest(from,open,keep).top;
 let n=1,file;do file=scoped(p.root,'references',slug+(n>1?'-'+n:'')+'.wav');while(fs.existsSync(file)&&++n);
 const gain=Math.max(-40,Math.min(40,-3-20*Math.log10(top)));
 // The tail fades so that it never clicks.
 const filter='volume='+gain.toFixed(2)+'dB,alimiter=limit=0.9:level=false,areverse,afade=t=in:d=0.05,areverse,afade=t=in:d=0.004';
 video(['-ss',open,...input(from),'-t',keep,'-map','0:a:0','-vn','-af',filter,'-ar','48000','-ac',Math.min(2,a.channels||2),'-c:a','pcm_s16le',file]);
 const made=loudest(file),seconds=sec(made.seconds),base=path.parse(file).name;
 if(!(made.top>.01&&seconds>=.02)){fs.rmSync(file,{force:true});check(false,'The prepared sound came out empty. Nothing was added.')}
 return {asset:path.basename(file),seconds,peakAt:made.at,...(made.at>1.2&&seconds<6?{warning:'The loudest instant comes late. Trim with --start if there is a wait before the action.'}:{}),next:place(base.slice(0,48),path.basename(file),made.at)};
}

/** What to ask a sound model for. Nooncut makes no request: the host's own tool does, if it has one. */
export function soundRequest(see,seconds=1.5){
 const bed=seconds>2.5,length=Math.max(.5,Math.min(30,Math.ceil(seconds*2)/2));
 return {prompt:(bed?'Continuous natural ambience recorded on location: ':'Close, realistic recording of one action: ')+see.trim().replace(/[.\s]+$/,'')+'. '+(bed?'Steady level, no single event stands out, no start or ending.':'The action starts at once and happens one time, with its natural tail. Dry room, no echo added.')+' Only this source. No music, no voice, no cinematic effect.',
  seconds:length,variations:2,format:'wav, or the best the tool offers'};
}
/** From what the agent sees to a sound that belongs there. */
export function matchSounds(p,list){
 check(Array.isArray(list)&&list.length&&list.length<=50,'Send between 1 and 50 moments: [{"at":SECONDS,"see":"what makes the sound","seconds":1.5}].');
 const items=list.map((x,i)=>{
  check(x&&typeof x==='object'&&Object.keys(x).every(k=>['at','see','seconds'].includes(k))&&typeof x.see==='string'&&x.see.trim().length>=3&&x.see.length<=300&&!/[\u0000-\u001f]/.test(x.see),'Moment '+(i+1)+': describe in `see` what is in the picture, up to 300 characters.');
  check((x.at===undefined||Number.isFinite(x.at)&&x.at>=0)&&(x.seconds===undefined||Number.isFinite(x.seconds)&&x.seconds>0&&x.seconds<=60),'Moment '+(i+1)+': invalid time.');
  const found=rank(x.see).list,best=found[0]?.score||0;
  return {...(x.at===undefined?{}:{at:x.at}),see:x.see,candidates:found.filter(y=>y.score===best||y.score>1&&y.score>=best-1).slice(0,4).map(y=>y.s),request:soundRequest(x.see,x.seconds)};
 });
 return {footageHasSound:p.cfg.sound===true,moments:items,order:[
  '1. The sound of the footage itself, when it is there and clean.',
  '2. A candidate, only if its `show` field describes this picture. Words that look alike are not a match.',
  '3. If you have a tool that makes sound effects, send it `request`. Write the prompt in English. Only the description leaves this computer. Ask first if it costs money or uses an account of the person. Then nooncut sounds bring PROJECT FILE.',
  '4. Offer a CC0 recording. Ask before the download with name, site and size. Then nooncut sounds bring PROJECT FILE.',
  '5. Show the source in the picture, or leave silence. Never use a sound that only resembles the idea.'],
  next:'Place each one with an audio operation and its cue, then run nooncut sounds check PROJECT.'};
}
/** The picture at the loudest instant of every placed sound, on one sheet. */
export function checkSounds(p,{offset=0}={}){
 const all=outputBoard(p),shelfed=library(),fps=p.cfg.fps,tracks=[...(p.edit.audioTracks||[])].sort((a,b)=>a.at-b.at);
 offset=Number(offset);check(Number.isInteger(offset)&&offset>=0,'Use offset >= 0.');
 const end=all.length?all.at(-1).at+all.at(-1).frames/fps:0;
 const list=tracks.slice(offset,offset+12).map((a,i)=>{
  const file=audioAsset(p.root,a.asset);check(fs.existsSync(file),'Missing sound '+a.asset+'.');
  const from=a.start||0,peak=loudest(file,from,a.end?a.end-from:longest),at=sec(a.at+peak.at),b=all.findLast(x=>x.at<=at)||all[0];
  const known=shelfed[path.parse(a.asset).name],same=known&&a.asset.endsWith('.ogg');
  return {tile:i+1,id:a.id,asset:a.asset,starts:a.at,loudestAt:at,...(at>=end?{warning:'The loudest instant falls after the end of the film.'}:{}),shot:b.id,cue:a.cue||null,...(same?{recorded:known.what,show:known.show}:{})};
 });
 if(!list.length)return {count:tracks.length,sounds:[],next:tracks.length?'No more sounds.':'No sound is placed yet. Use nooncut sounds match.'};
 const stills=list.map(x=>{
  const b=all.find(y=>y.id===x.shot),inside=Math.max(0,Math.min(x.loudestAt-b.at,b.frames/fps-1/fps))*(b.speed||1);
  const file=b.asset&&!b.missing?asset(p.root,'B-roll',b.asset):p.raw,picture=/\.(png|webp|jpe?g)$/i.test(file);
  return {file,time:picture?null:sec(b.asset&&!b.missing?(b.offset||0)+inside:b.start+inside)};
 });
 const sheet=p.f('cache','sounds-'+hash([stills.map(s=>[s.file,s.time,fs.statSync(s.file).mtimeMs])]).slice(0,20)+'.jpg'),w=360,h=p.cfg.height>p.cfg.width?480:270,cols=Math.min(4,stills.length),rows=Math.ceil(stills.length/cols);
 if(!fs.existsSync(sheet)){
  // A blank tile fills the last row. Tiles read left to right, top to bottom, in the order of `sounds`.
  const fit='scale='+w+':'+h+':force_original_aspect_ratio=decrease,pad='+w+':'+h+':(ow-iw)/2:(oh-ih)/2:color=0x121418,setsar=1,format=yuv420p,trim=end_frame=1,setpts=PTS-STARTPTS,fps=1';
  const graph=stills.map((_,i)=>'['+i+':v:0]'+fit+'[v'+i+']').join(';')+';'+stills.map((_,i)=>'[v'+i+']').join('')+'concat=n='+stills.length+':v=1:a=0,tile='+cols+'x'+rows+':padding=6:color=0x000000[out]';
  video([...stills.flatMap(s=>[...(s.time===null?[]:['-ss',s.time]),...input(s.file)]),'-filter_complex',graph,'-map','[out]','-frames:v',1,'-update',1,'-q:v',3,sheet]);
 }
 return {count:tracks.length,sounds:list,file:sheet,columns:cols,nextOffset:offset+list.length<tracks.length?offset+list.length:null,
  question:'Look at each tile, left to right. Is the thing that makes this sound in the picture, doing it at this instant? If not: change the sound, show its source, or remove it. A mood, a word in a caption or a metaphor is not a source.',
  next:'Write what you saw in `cue` of each audio operation. Titles and captions are not drawn on the sheet.'};
}
