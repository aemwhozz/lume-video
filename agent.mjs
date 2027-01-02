import {lang} from './language.mjs';
import {typography} from './type.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {app,read,board,outputBoard,outputTimes,check,gates,prepare,commit,hash,sec,selected,asset,audioAsset,nameOK,media,still,defaults,fonts,motions,effects,captionStyles,transitions,overlayModes,findFillers} from './core.mjs';
import {design,profiles} from './layouts.mjs';
import {grades,numeric,voices} from './finish.mjs';

import {boardCopy} from './copy.mjs';
import {audiences} from './audiences.mjs';
export const topics=['craft','live','brief','concept','look','transitions','effects','soundscape','moments','creative','assistants','timeline','inbox','languages','movement','audiences','editing','hooks','styles','picture','sound','trends','delivery','operations','showcase','watch','direction','direction-film'];
export function guide(topic){
 if(!topic)return {topics,usage:'nooncut guide hooks'};
 check(topics.includes(topic),'Unknown topic. Run nooncut guide.');
 const dir=fs.existsSync(path.join(app,'nooncut','SKILL.md'))?path.join(app,'nooncut'):path.resolve(app,'../..');
 return fs.readFileSync(path.join(dir,'references',topic+'.md'),'utf8');
}
const actions={
 set:['id','anchor','fields'],trim:['id','anchor','start','end'],split:['id','anchor','at','newId'],
 remove:['id','anchor'],insert:['id','start','end','index','repeat'],reorder:['order'],
 overlay:['id','asset','start','end','offset','mode','x','y','width','height','opacity','remove'],
 audio:['id','asset','at','start','end','gainDb','duck','cue','remove'],
 correct:['word','text'],note:['id','anchor','at','text'],
 style:['fields'],mix:['fields']
};
export const contract={
 version:1,transport:'UTF-8 JSON · nooncut apply PROJECT FILE or stdin (-)',clock:'seconds in source, end exclusive. inspect.at is output time.',
 revision:'Use the current revision from inspect. Dry-run first. Reload after any edit or approval.',
 actions,selectors:'Use exactly one of id (stable) or anchor (unique text or word ID). Operations run in order.',
 shotFields:{title:'0..68',label:'0..40',visual:'intent, 0..350',asset:'basename from B-roll, empty for raw',offset:'seconds in B-roll',motion:motions,effect:effects,placement:['top','left','center','right'],tint:'#RRGGBB',captions:'boolean',captionStyle:captionStyles,focus:'[x,y] in 0..1',grade:Object.keys(grades),lut:'basename .cube in references/',speed:'0.25..4',transition:transitions,transitionDuration:'0.1..1.5',audioLead:'0..2 (J-cut seconds)',audioTrail:'0..2 (L-cut seconds)',...numeric},
 overlayModes,
 style:{...defaults,captionStyles,fonts},mix:{voice:Object.keys(voices),lufs:'-24..-12 or null to disable normalisation'},
 example:{revision:1,operations:[{op:'set',id:'b00001',fields:{title:'Eclipse',grade:'natural',placement:'top'}},{op:'mix',fields:{voice:'dialogue',lufs:-16}}]},
 commands:{
  brief:'[ANSWERS.json|-] [--brief SUBJECT --target TARGET --duration SECONDS --lang TAG] --json · guided start for people without a direction',sfx:'[whoosh|riser|reverse|impact|sub|pop|click|tick|shimmer|swell] [--duration SECONDS --seed N --output FILE.wav] --json',sounds:'[WORDS] --json · real CC0 recordings that ship with Nooncut, in English or Portuguese, add PROJECT ID puts one in references/ · match PROJECT FILE|- [{at,see,seconds}] finds or describes the right sound · bring PROJECT FILE [--title NAME --start S --duration S] prepares a generated or recorded one · check PROJECT [--offset N] shows the picture at each sound',
  moments:'VIDEO_OR_COLLECTION [--asset ID] [--duration 4 --limit 3 | --query PHRASE] --json',clip:'VIDEO [--start SECONDS --end SECONDS | --from-frame FIRST --to-frame EXCLUSIVE] [--output FILE.mp4] --json',gif:'VIDEO [--start SECONDS --duration SECONDS] [--width 540 --fps 20 --output FILE.gif] --json',
  direct:'[COLLECTION|PROJECT [FILE.json|-] --revision HASH] [--brief TEXT --target TARGET --duration SECONDS --subject-known] --json',template:'COLLECTION|PROJECT list|save|load [NAME] --scope project|brand --revision HASH --json',privacy:'--json',assistants:'[dot|duet|muse|other] --json',discovery:'--json',
  timeline:'PROJECT_OR_SHOWCASE_REVIEW [--format resolve|premiere|finalcut|otio|all] [--handles 0..2] [--graphics] [--notes] [--dry-run] --json',relink:'TIMELINE_FOLDER --json',
  start:'[PARENT] [--open] · keep it running in the background',wait:'[FOLDER] [--timeout SECONDS] --json · returns when the person sends or approves something in the app',say:'FOLDER TEXT · show what you are doing in the app', inbox:'COLLECTION --json', listen:'COLLECTION MEDIA_ID [--lang TAG]', handoff:'COLLECTION [local|chat] [--agent dot|duet|muse|other] [--provider native|higgsfield|other] [--brief TEXT] [--speech]', assemble:'COLLECTION PLAN.json|- [--dry-run] --json',
  motion:'[DIRECTORY VIDEO --title TEXT --brand NAME [--music FILE --offset SEC --target DESTINATION]]',
  provider:'[native|higgsfield|other] [quote FILE --cli ABSOLUTE-PATH --allow-web --consent] --json',cues:'FILE [--fps 30 --duration 10 --start 0] --json',scene:'NEW-DIRECTORY [--music FILE --title TEXT]',studio:'DIRECTORY [--lang TAG --title TEXT --profile ID --variation 1|2|3 --target DESTINATION --treatment auto|iris|fold|blinds|calm|poster]',fonts:'[--title TEXT --lang BCP47 | --list-support]',profiles:'[ID]',copy:'FILE|- [--profile ID]',
  compare:'PROJECT FIRST.mp4 SECOND.mp4 [--brief TEXT]',showcase:'PROJECT --scan --url URL --brief TEXT [--reference STYLE.json] or PROJECT PLAN.json [--dry-run | --capture [--allow-web] [--allow-writes] | --preview | --render --approved REV] [--target PROFILE]',watch:'PROJECT FILE [--speech] [--start SEC --duration SEC] or PROJECT URL --allow-web [--limit 16 | --gemini --model NAME --paid]',
  init:'PROJECT RAW [--profile ID --variation 1|2|3] [--cut-fillers] [--diarize] [--speakers N] --brief TEXT --target instagram-reels --lang pt',inspect:'PROJECT [--query TEXT | --beat ID] [--offset N --limit N] [--include-words]',apply:'PROJECT FILE|- [--dry-run]',guide:'[TOPIC]',frame:'PROJECT --beat ID [--target PROFILE] | --stage source|rough|review --at SEC | --asset NAME [--at SEC]',audit:'PROJECT --stage source|rough|review',hooks:'PROJECT',fillers:'PROJECT',reframe:'PROJECT [--apply] [--smooth 0.75] [--fps 2] [--beat ID] [--dry-run]',index:'COLLECTION_OR_PROJECT','find-broll':'COLLECTION_OR_PROJECT --query TEXT [--limit 5]',connect:'[PROJECT_OR_COLLECTION] [--share-text] [--share-media] [--write]',mcp:'[PROJECT_OR_COLLECTION] [--share-text] [--share-media] [--write]',status:'PROJECT',
  replace:'PROJECT NEW_TAKE.mp4 (keeps the edit and history, and the old take in raw/)',rough:'PROJECT',serve:'PROJECT [--open]',edit:'PROJECT JSON [--dry-run]',plan:'PROJECT JSON [--dry-run]',approve:'PROJECT cut|board|final|all --revision N (explicit human decision only)',render:'PROJECT --engine hyperframes|remotion [--codec h264|hevc|av1] [--fast] [--master]',export:'PROJECT',formats:'','social-plan':'PROJECT [JSON]',social:'PROJECT --targets LIST [--dry-run]',restore:'PROJECT OLD_REVISION --revision CURRENT',history:'PROJECT [--limit N] --json · versions, who made them and what changed',projects:'[LIBRARY] --json · every film on this computer, its state and the space it takes',clean:'PROJECT [--dry-run] --json · frees the cache. Originals, exports and history stay',brand:'PROJECT KIT [--logo FILE --font FILE]','brand-preview':'PROJECT','apply-brand':'PROJECT --revision N',tracks:'[WORDS] --json · where to find recorded music that is free to use (CC0 first), how to check the licence and put it under the film. Use it instead of composing in code',music:'PROJECT FILE --revision N [--gain DB --offset SEC --bpm BPM]',align:'PROJECT --revision N',avatar:'PROJECT [--import FILE] · see help for opt-in remote jobs','save-style':'PROJECT NAME','use-style':'PROJECT NAME','check-update':'',update:'',doctor:'',version:'',idea:'TEXT',ideas:''
 },topics,audiences:audiences.map(a=>a.id),approvals:['cut','board','final'],network:'Local by default. Explicit web capture, reference analysis, external avatar service, provider estimates, and installation are separate. Nooncut asks GitHub once a day for the latest version number; LUME_NO_UPDATE_CHECK=1 turns it off.',profiles:profiles().map(x=>x.id)
};
export function requireFields(obj,keys){
 check(obj&&typeof obj==='object'&&!Array.isArray(obj),'Expected a JSON object.');
 for(const key of Object.keys(obj))check(keys.includes(key),'Unknown field '+key);
}
const normal=lang.search;
const match=(b,q)=>b.id===q||b.words.some(w=>w.id===q)||!!normal(q)&&normal(b.line).includes(normal(q));
function resolve(p,e,o){
 check(!!o.id!==!!o.anchor,'Provide either id or anchor.');
 const list=board(p,e).filter(b=>o.id?b.id===o.id:typeof o.anchor==='string'&&match(b,o.anchor));
 check(list.length===1,'Anchor not found or ambiguous. Use exact shot ID.');
 return [list[0],e.clips.findIndex(b=>b.id===list[0].id)];
}
const idOK=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!(id in Object.prototype);
const atOK=t=>Number.isFinite(t)&&t>=0;
const patch=(original,fields,allowed)=>{
 requireFields(fields,allowed);
 check(Object.keys(fields).length,'Specify fields to update.');
 const out={...original};
 for(const [k,v] of Object.entries(fields))if(v===null)delete out[k];else out[k]=v;
 return out;
};
function action(p,e,o){
 check(typeof o?.op==='string'&&Object.hasOwn(actions,o.op),'Unknown operation.');
 requireFields(o,['op',...actions[o.op]]);
 if(o.op==='mix'){e.mix=patch(e.mix,o.fields,['voice','lufs']);if(!Object.keys(e.mix).length)e.mix=null;return}
 if(o.op==='style'){e.style=patch(e.style,o.fields,[...Object.keys(defaults),'captionStyle']);return}
 if(o.op==='correct'){check(p.words.some(w=>w.id===o.word),'Word not found.');e.corrections??={};if(o.text===null)delete e.corrections[o.word];else e.corrections[o.word]=o.text;return}
 if(o.op==='overlay'){
  check(idOK(o.id),'Invalid overlay ID.');
  e.overlays=Array.isArray(e.overlays)?e.overlays:[];
  const idx=e.overlays.findIndex(x=>x.id===o.id);
  if(o.remove===true){if(idx>=0)e.overlays.splice(idx,1);return}
  const prev=idx>=0?e.overlays[idx]:{};
  const next={...prev,id:o.id};
  for(const k of ['asset','start','end','offset','mode','x','y','width','height','opacity'])if(o[k]!==undefined)next[k]=o[k];
  if(idx>=0)e.overlays[idx]=next;else e.overlays.push(next);
  return;
 }
 if(o.op==='audio'){
  check(idOK(o.id),'Invalid audio track ID.');
  e.audioTracks=Array.isArray(e.audioTracks)?e.audioTracks:[];
  const idx=e.audioTracks.findIndex(x=>x.id===o.id);
  if(o.remove===true){if(idx>=0)e.audioTracks.splice(idx,1);return}
  const prev=idx>=0?e.audioTracks[idx]:{};
  const next={...prev,id:o.id};
  for(const k of ['asset','at','start','end','gainDb','duck'])if(o[k]!==undefined)next[k]=o[k];
  // What on screen makes this sound. An empty text removes it.
  if(o.cue!==undefined){check(typeof o.cue==='string','Invalid audio track cue.');if(o.cue.trim())next.cue=o.cue.trim();else delete next.cue}
  if(idx>=0)e.audioTracks[idx]=next;else e.audioTracks.push(next);
  return;
 }
 if(o.op==='reorder'){
  check(Array.isArray(o.order)&&o.order.length===e.clips.length,'order must list every shot ID exactly once.');
  const byId=new Map(e.clips.map(c=>[c.id,c]));
  const seen=new Set();
  const next=[];
  for(const id of o.order){
   check(typeof id==='string'&&byId.has(id)&&!seen.has(id),'Invalid or duplicate shot ID in reorder: '+id);
   seen.add(id);next.push(byId.get(id));
  }
  e.clips=next;return;
 }
 if(o.op==='insert'){
  check(idOK(o.id)&&!e.clips.some(c=>c.id===o.id),'Invalid new shot ID.');
  const clip={id:o.id,start:o.start,end:o.end,...(o.repeat===true?{repeat:true}:{})};
  if(o.index!==undefined){
   check(Number.isInteger(o.index)&&o.index>=0&&o.index<=e.clips.length,'Invalid insert index.');
   e.clips.splice(o.index,0,clip);
  }else{
   const chronological=e.clips.every((x,idx)=>idx===0||x.start>=e.clips[idx-1].start);
   if(chronological){e.clips.push(clip);e.clips.sort((a,b)=>a.start-b.start)}
   else e.clips.push(clip);
  }
  return;
 }
 const [b,i]=resolve(p,e,o),id=b.id,c=e.clips[i],d=e.designs[id]||{};
 if(o.op==='note'){
  check(typeof o.text==='string'&&o.text.trim()&&atOK(o.at??b.start)&&(o.at??b.start)>=b.start&&(o.at??b.start)<b.end,'Invalid note or timestamp.');
  e.notes.push({source:o.at??b.start,beat:id,text:o.text});return;
 }
 if(o.op==='set'){
  const next=patch(d,o.fields,Object.keys(contract.shotFields));
  if(next.asset!==d.asset&&!Object.hasOwn(o.fields,'offset'))delete next.offset;
  e.designs[id]=next;return;
 }
 if(o.op==='trim'){
  check(o.start!==undefined||o.end!==undefined,'Specify start or end.');
  if(o.start!==undefined)c.start=o.start;
  if(o.end!==undefined)c.end=o.end;
  if(d.asset&&o.start!==undefined&&/\.(mp4|mov|webm|mkv|m4v)$/i.test(d.asset))d.offset=sec(Math.max(0,(d.offset||0)+o.start-b.start));
  return;
 }
 if(o.op==='remove'){e.clips.splice(i,1);delete e.designs[id];return}
 check(atOK(o.at)&&o.at>b.start&&o.at<b.end&&idOK(o.newId)&&!e.clips.some(c=>c.id===o.newId),'Invalid split point or new ID.');
 c.end=o.at;e.clips.splice(i+1,0,{id:o.newId,start:o.at,end:b.end,...(c.repeat?{repeat:true}:{})});
 const {transition:_tr,transitionDuration:_td,audioLead:_al,audioTrail:_at,...inherited}=d;
 const isVidAsset=b.asset&&/\.(mp4|mov|webm|mkv|m4v)$/i.test(b.asset);
 e.designs[o.newId]={...inherited,title:'',label:'',...(_at!==undefined?{audioTrail:_at}:{}),...(isVidAsset?{offset:sec(b.offset+(o.at-b.start))}:{})};
 // The L-cut tail follows the shot's end, which now belongs to the new half.
 if(_at!==undefined){e.designs[id]={...d};delete e.designs[id].audioTrail}
 for(const n of e.notes)if(n.beat===id&&n.source>=o.at)n.beat=o.newId;
}
const state=(p,e=p.edit)=>{
 const g=gates(p,e);
 return {gates:g,next:!g.cut?'review_cut':!g.board?'review_storyboard':!g.render?'render':!g.final?'review_final':'export'};
};
const short=b=>({id:b.id,at:sec(b.at),start:b.start,end:b.end,line:b.line});
function problems(p,shots,edit=p.edit){
 const issues=[],files=new Map();
 for(const b of shots){
  if(b.missing){issues.push({code:'MISSING_ASSET',id:b.id,asset:b.asset});continue}
  if(b.missingLut){issues.push({code:'MISSING_LUT',id:b.id,lut:b.lut})}
  if(b.asset&&/\.(mp4|mov|mkv|webm|m4v)$/i.test(b.asset)){
   if(!files.has(b.asset))files.set(b.asset,+media(asset(p.root,'B-roll',b.asset)).format.duration);
   if(files.get(b.asset)+1/p.cfg.fps<b.offset+(b.frames/p.cfg.fps)*(b.speed||1))issues.push({code:'SHORT_ASSET',id:b.id,asset:b.asset});
  }
  if(p.words.some(w=>[b.start,b.end].some(t=>t>w.start+.04&&t<w.end-.04)))issues.push({code:'WORD_BOUNDARY',id:b.id});
 }
 for(const o of edit.overlays||[]){
  if(!fs.existsSync(asset(p.root,'B-roll',o.asset)))issues.push({code:'MISSING_OVERLAY',id:o.id,asset:o.asset});
 }
 const {frames}=outputTimes(board(p,edit),p.cfg.fps),end=sec(frames/p.cfg.fps);
 for(const a of edit.audioTracks||[]){
  if(!fs.existsSync(audioAsset(p.root,a.asset)))issues.push({code:'MISSING_AUDIO',id:a.id,asset:a.asset});
  else if(a.at>=end)issues.push({code:'SOUND_AFTER_END',id:a.id,at:a.at,filmEnds:end});
 }
 return issues;
}
export function apply(p,spec,dryRun=true){
 requireFields(spec,['revision','operations']);
 check(spec.revision===p.edit.revision,'Stale revision. Run inspect.');
 check(Array.isArray(spec.operations)&&spec.operations.length>0&&spec.operations.length<=500,'Send between 1 and 500 operations.');
 const e=structuredClone(p.edit);
 for(const [i,o] of spec.operations.entries()){
  try{action(p,e,o)}catch(err){throw Error('Operation '+(i+1)+' · '+err.message)}
 }
 const clean=prepare(p,e);
 const before=outputBoard(p),after=outputBoard(p,clean),old=new Map(before.map(b=>[b.id,b]));
 const changed=after.filter(b=>hash(b)!==hash(old.get(b.id)??null)).map(b=>({...short(b),fields:clean.designs[b.id]}));
 const removed=before.filter(x=>!after.some(y=>x.id===y.id)).map(short);
 const issues=problems(p,after,clean);
 const noop=hash(p.edit)===hash(clean);
 const preview={dryRun,copy:boardCopy(after,p.cfg.profile),revision:p.edit.revision,noop,changed,removed,issues,notes:clean.notes.length,overlays:(clean.overlays||[]).length,audioTracks:(clean.audioTracks||[]).length,mix:clean.mix||null,style:clean.style,seconds:sec(outputTimes(after,p.cfg.fps).frames/p.cfg.fps),...state(p,clean)};
 if(!dryRun&&!noop){
  check(!issues.some(x=>['MISSING_ASSET','SHORT_ASSET','MISSING_LUT','MISSING_OVERLAY','MISSING_AUDIO'].includes(x.code)),'Fix missing or short assets/LUTs/overlays/audio reported by --dry-run.');
  preview.revision=commit(p,clean).edit.revision;
 }
 return preview;
}
// Quote only words retained by the current edit. These cues are editorial
// candidates for inspection, not predictions of engagement or a re-order.
export function hooks(p){
 const candidates=[];
 for(const b of board(p)){
  let phrase=[];
  const send=()=>{
   if(!phrase.length)return;
   const text=lang.words(phrase),a=phrase[0],z=phrase.at(-1);
   const cues=[];
   if(/[?？؟]|^(como|porqu[eê]|sabias|what|why|how|did you)\b/i.test(text))cues.push('question');
   if(/\p{N}/u.test(text))cues.push('number');
   if(/\b(antes|depois|agora|mas|afinal|before|after|but|instead|until)\b/i.test(text))cues.push('contrast');
   if(/\b(olha|mostro|repara|vê|veja|watch|look|see|show)\b/i.test(text))cues.push('demonstration');
   if(!candidates.length)cues.push('original_opening');
   if(!cues.length)cues.push('statement');
   candidates.push({id:b.id,fromWord:a.id,toWord:z.id,start:Math.max(b.start,a.start),end:Math.min(b.end,z.end),text,cues,contextRequired:phrase.some(w=>w.confidence!=null&&w.confidence<.7)||!lang.sentence(text)});
   phrase=[];
  };
  for(const w of b.words){
   if(phrase.length&&w.start-phrase.at(-1).end>.65)send();
   phrase.push(w);
   if(lang.sentence(w.text)||phrase.length>=18)send();
  }
  send();
 }
 const ranked=candidates.map((c,i)=>({c,i,priority:(i===0?10:0)+(c.cues[0]==='statement'?0:2)+(!c.contextRequired?1:0)+(c.end-c.start<=5?1:0)})).sort((a,b)=>b.priority-a.priority||a.i-b.i);
 return {revision:p.edit.revision,count:candidates.length,candidates:ranked.slice(0,10).map(o=>o.c),note:'Excerpts from the current edit. Listen in context and confirm intent before suggesting changes. Shot order was preserved.'};
}
export function fillers(p){
 const langCode=p.language||p.cfg.lang||'auto';
 const retained=[];
 for(const b of outputBoard(p)){
  for(const w of findFillers(b.words,langCode)){
   retained.push({...w,beat:b.id,at:sec(b.at+Math.max(0,w.start-b.start)/(b.speed||1))});
  }
 }
 return {revision:p.edit.revision,language:langCode,count:retained.length,fillers:retained,totalInSource:findFillers(p.words,langCode).length};
}
// Things worth a second look, measured from the edit. They are prompts to think, never errors.
export function craft(p,all=outputBoard(p)){
 const out=[],add=(code,text,guide,shots)=>out.push({code,text,guide,...(shots?{shots:shots.map(b=>b.id)}:{})}),e=p.edit;
 const seconds=all.reduce((n,b)=>n+b.end-b.start,0),joins=all.slice(1).filter(b=>b.transition&&b.transition!=='none'),titled=all.filter(b=>b.title);
 const split=(e.overlays||[]).filter(o=>/^split/.test(o.mode||'')),beside=titled.filter(b=>['left','right'].includes(b.placement));
 if(split.length+beside.length>1)add('SIDE_BY_SIDE','Several moments put text or a picture on one side. Use the whole frame unless the idea is a comparison.','look',beside);
 const same=titled.length>2&&titled.every(b=>b.placement===titled[0].placement&&b.motion===titled[0].motion);
 if(same)add('SAME_LAYOUT','Every title enters the same way in the same place. Change the scale, the place or the movement at the turn of the film.','movement',titled);
 if(joins.length>2&&joins.every(b=>b.transition===joins[0].transition))add('SAME_JOIN','Every visible join is the same transition. Keep it for the turn and try cuts elsewhere.','transitions',joins);
 else if(all.length>4&&joins.length===all.length-1)add('NO_CUTS','Every join is a visible transition. Most joins should be cuts.','transitions',joins);
 if(seconds>=6&&!p.words.length&&!(e.audioTracks||[]).length)add('NO_DESIGNED_SOUND','Nobody speaks and no sound was placed. Keep the real sound of the footage, use nooncut sounds match, or confirm that silence is the choice.','soundscape');
 const loose=(e.audioTracks||[]).filter(a=>!a.cue&&!a.duck);
 if(loose.length)add('SOUND_WITHOUT_CAUSE','Sounds that do not say what on screen makes them: '+loose.slice(0,12).map(a=>a.id).join(', ')+'. Look at each moment with nooncut sounds check. Write the cue, change the sound or remove it.','soundscape');
 if(p.words.length&&!e.mix)add('VOICE_NOT_MIXED','There is speech and no voice treatment or loudness target.','sound');
 if(p.words.length&&!e.style.captions&&p.cfg.height>p.cfg.width)add('NO_CAPTIONS','A vertical film with speech has captions off. Many people watch without sound.','styles');
 return out;
}
export function inspect(p,opt={}){
 const {query,beat}=opt,limit=Number(opt.limit??20),offset=Number(opt.offset??0);
 check(Number.isInteger(limit)&&limit>=1&&limit<=100&&Number.isInteger(offset)&&offset>=0,'Use limit 1..100 and offset >= 0.');
 const all=outputBoard(p),results=all.filter(b=>(!beat||b.id===beat)&&(!query||match(b,query)));
 const portion=results.slice(offset,offset+limit),s=state(p);
 const file=p.f('edit','request.txt');
 const allWords=opt.includeWords?p.words.filter(w=>!query||w.id===query||normal(w.text).includes(normal(query))):[];
 return {version:1,typography:typography(p.edit.style,all.flatMap(b=>[b.title,b.label,b.line]),p.language),profile:p.cfg.profile||null,copy:boardCopy(all,p.cfg.profile),project:p.root,revision:p.edit.revision,...s,brief:fs.existsSync(file)?fs.readFileSync(file,'utf8').slice(0,10000):null,
  canvas:{width:p.cfg.width,height:p.cfg.height,fps:p.cfg.fps,target:p.cfg.target||null},original:{file:p.raw,seconds:p.cfg.duration,audio:p.cfg.sound},
  seconds:sec(outputTimes(all,p.cfg.fps).frames/p.cfg.fps),beats:all.length,matches:results.length,nextOffset:offset+limit<results.length?offset+limit:null,
  shots:portion.map(b=>({...short(b),anchor:b.anchor,frames:b.frames,missing:b.missing,design:p.edit.designs[b.id]||{},still:p.f('cache',still(b)),...(opt.includeWords?{words:b.words}:{})})),
  ...(opt.includeWords?{sourceWords:allWords.slice(offset,offset+limit).map(w=>({...w,kept:all.some(b=>selected(b,w)),corrected:p.edit.corrections?.[w.id]})),wordCount:allWords.length}:{}),
  notes:p.edit.notes,assets:fs.readdirSync(p.f('B-roll')).filter(n=>nameOK(n)&&/\.(jpe?g|webp|png|mp4|mov|mkv|webm|m4v)$/i.test(n)),references:fs.readdirSync(p.f('references')).filter(nameOK),
  style:p.edit.style,brand:p.edit.brand||null,mix:p.edit.mix||null,overlays:p.edit.overlays||[],audioTracks:p.edit.audioTracks||[],score:p.edit.score?{file:p.edit.score.file,bpm:p.edit.score.bpm,gain:p.edit.score.gain,offset:p.edit.score.offset}:null,
  social:design(p),issues:problems(p,portion),craft:craft(p,all),cutWarnings:read(p.f('edit','suggestions.json')).issues,
  review:s.gates.render?p.f('exports','review-'+p.edit.render.key+'.mp4'):null};
}
export function agentError(err){
 const message=String(err.message||err);
 const match=[
  [/stale revision|revisão desatualizada|another session|outra sessão|project changed|projeto mudou/i,'STALE_REVISION','inspect'],
  [/approv|aprova|aprovação/i,'APPROVAL_REQUIRED','inspect'],
  [/anchor|exact shot id|âncora|ID exato/i,'AMBIGUOUS_SELECTION','inspect'],
  [/missing.*(asset|media|b-roll)|short asset|asset.*too short|too short for|plano.*(curto|falta)|falta material/i,'MEDIA_REQUIRED','inspect'],
  [/ENOENT|not found|não encontrad/i,'NOT_FOUND','inspect']
 ].find(([r])=>r.test(message));
 return {code:match?.[1]||'INVALID_REQUEST',message,hint:match?.[2]||'capabilities'};
}
