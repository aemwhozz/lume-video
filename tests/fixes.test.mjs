import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {app,video,init,open,update} from '../core.mjs';
import {apply,inspect} from '../agent.mjs';
import {bringSound} from '../sounds.mjs';
import {post,take,lineState} from '../live.mjs';
import {checkCopy} from '../copy.mjs';
import {audiences} from '../audiences.mjs';
import {choices,colors} from '../creative.mjs';
import {assistants} from '../assistants.mjs';

const folder=t=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-fixes-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir};
const ui=name=>fs.readFileSync(path.join(app,'ui',name),'utf8');
function film(t,seconds=4){
 const root=folder(t),raw=path.join(root,'raw.mp4'),words=path.join(root,'words.json'),dir=path.join(root,'film');
 video(['-f','lavfi','-i','color=red:s=320x240:r=30:d='+seconds,'-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t',seconds,'-shortest','-pix_fmt','yuv420p','-c:v','libx264','-c:a','aac',raw]);
 fs.writeFileSync(words,JSON.stringify({language:'en',words:[]}));init(dir,raw,{fps:30,size:'320x240',words});return dir;
}
/** Runs the browser dictionary without a browser. */
function words(language){
 const window={},document={title:'Nooncut · Project Editor',documentElement:{},createTreeWalker:()=>({nextNode:()=>false}),querySelectorAll:()=>[]};
 const scope={window,document,navigator:{language},NodeFilter:{}};Object.defineProperty(scope,'T',{get:()=>window.T});
 vm.runInNewContext(ui('words.js'),scope);return {T:window.T,document};
}

test('joining two edits keeps both, and says where they touched the same thing',()=>{
 const window={};vm.runInNewContext(ui('merge.js'),{window,structuredClone});
 const merge=(...a)=>JSON.parse(JSON.stringify(window.lumeMerge(...a)));
 const base={revision:3,clips:[{id:'a',start:0,end:2},{id:'b',start:2,end:4}],designs:{a:{title:'Old'}},style:{ink:'#fff'},notes:[],audioTracks:[{id:'bell',at:1,gainDb:0}]};
 const change=f=>{const x=structuredClone(base);f(x);return x};
 const mine=change(x=>{x.designs.a.title='Mine';x.audioTracks[0].at=2}),agent=change(x=>{x.revision=4;x.designs.b={title:'Agent'};x.audioTracks[0].gainDb=-6;x.audioTracks.push({id:'door',at:3})});
 let out=merge(base,mine,agent);
 assert.deepEqual(out.clashes,[]);assert.equal(out.changed,true);assert.equal(out.edit.revision,4);
 assert.deepEqual(out.edit.designs,{a:{title:'Mine'},b:{title:'Agent'}});
 assert.deepEqual(out.edit.audioTracks,[{id:'bell',at:2,gainDb:-6},{id:'door',at:3}]);
 const other=change(x=>x.designs.a.title='Theirs');
 out=merge(base,mine,other);assert.equal(out.edit.designs.a.title,'Mine');assert.deepEqual(out.clashes,['designs.a.title']);
 assert.equal(merge(base,mine,other,'theirs').edit.designs.a.title,'Theirs');
 // Borders moved by both sides never produce overlapping shots.
 out=merge(base,change(x=>{x.clips[0].end=1;x.clips[1].start=1}),change(x=>{x.clips[0].end=1.5;x.clips.splice(1,0,{id:'c',start:1.5,end:2})}));
 const sorted=out.edit.clips.toSorted((a,b)=>a.start-b.start);assert.ok(sorted.every((c,i)=>!i||c.start>=sorted[i-1].end));assert.ok(out.clashes.includes('clips'));
 // A shot removed by one side stays removed, and nothing changed is nothing to save.
 assert.deepEqual(merge(base,change(x=>x.clips.pop()),base).edit.clips.map(c=>c.id),['a']);
 assert.equal(merge(base,base,agent).changed,false);
});

test('a quiet sound and one that starts late are brought in, and silence never becomes a file',t=>{
 const dir=film(t),from=path.join(dir,'..');
 const make=(name,filter,seconds)=>{const f=path.join(from,name);video(['-f','lavfi','-i','sine=f=6000:d=1:r=48000','-af',filter,'-t',seconds,f]);return f};
 const level=f=>{const b=fs.readFileSync(f);let top=0;for(let i=44;i+1<b.length;i+=2)top=Math.max(top,Math.abs(b.readInt16LE(i)));return top/32768};
 for(const [file,opt] of [[make('quiet.wav','volume=-40dB',1),{}],[make('late.wav','adelay=70000:all=1',71),{}],[make('later.wav','adelay=70000:all=1',71),{duration:90}]]){
  const made=bringSound(open(dir),file,opt),out=path.join(dir,'references',path.basename(made.asset||made.file));
  assert.ok(fs.statSync(out).size>20000,path.basename(file)+' has sound');assert.ok(level(out)>.1,path.basename(file)+' can be heard, '+level(out));
 }
 const before=fs.readdirSync(path.join(dir,'references'));
 const empty=path.join(from,'empty.wav');video(['-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t',2,empty]);
 assert.throws(()=>bringSound(open(dir),empty,{}),/silent/);assert.deepEqual(fs.readdirSync(path.join(dir,'references')),before);
});

test('a sound placed after the end of the film is reported',t=>{
 const dir=film(t);video(['-f','lavfi','-i','sine=f=440:d=1',path.join(dir,'references','bell.wav')]);
 const p=open(dir);apply(p,{revision:p.edit.revision,operations:[{op:'audio',id:'in',asset:'bell.wav',at:1},{op:'audio',id:'out',asset:'bell.wav',at:500}]},false);
 const late=inspect(open(dir)).issues.filter(i=>i.code==='SOUND_AFTER_END');
 assert.deepEqual(late.map(i=>[i.id,i.at]),[['out',500]]);assert.ok(Math.abs(late[0].filmEnds-4)<.05);
});

test('unread messages are all delivered, in order, and a full box says so',t=>{
 const dir=folder(t);
 for(let i=0;i<200;i++)post(dir,{kind:'note',text:String(i)});
 assert.throws(()=>post(dir,{kind:'note',text:'one too many'}),/200 unread messages/);
 assert.deepEqual(post(dir,{kind:'approval'}),{id:null});assert.equal(lineState(dir).pending,200);
 const got=[];for(let m;m=take(dir);)got.push(m.text);
 assert.deepEqual(got,Array.from({length:200},(_,i)=>String(i)));
});

test('serve prints its address and nothing else, and its pages allow the empty icon',async t=>{
 const dir=film(t,2),child=spawn(process.execPath,[path.join(app,'nooncut.mjs'),'serve',dir],{stdio:['ignore','pipe','inherit']});t.after(()=>child.kill());
 let out='';child.stdout.on('data',d=>out+=d);
 for(let i=0;i<150&&!/http\S+\n/.test(out);i++)await new Promise(r=>setTimeout(r,100));
 await new Promise(r=>setTimeout(r,500));
 assert.match(out.trim(),/^\S*http:\/\/127\.0\.0\.1:\d+\/\S*$/,'printed '+out.slice(0,200));
 const page=await fetch(out.trim());assert.match(page.headers.get('content-security-policy'),/img-src[^;]* data:/);
 assert.equal((await fetch(new URL('words.js',out.trim()))).status,200);assert.equal((await fetch(new URL('merge.js',out.trim()))).status,200);
 child.kill();await once(child,'close');
});

test('the app speaks one language at a time',()=>{
 const {T,document}=words('en-GB'),pt=words('pt-PT');
 assert.equal(document.documentElement.lang,'en');assert.equal(pt.document.documentElement.lang,'pt-PT');
 const seen=new Map();
 for(const [en,p] of T.pairs){assert.ok(!seen.has(en)||seen.get(en)===p,'two translations of '+en);seen.set(en,p);assert.equal(en.split('{}').length,p.split('{}').length,en)}
 // Every sentence in the source has a translation.
 for(const file of ['ui.js','desk.js'])for(const [,raw] of ui(file).matchAll(/\bT\('((?:\\.|[^'\\])*)'\)/g)){
  const text=raw.replaceAll("\\'","'");assert.equal(T(text),text,'English source: '+text);
  if(!T.pairs.some(([en,p])=>en===p&&text.includes(en)))assert.notEqual(pt.T(text),text,'missing in Portuguese: '+text);
 }
 // And no sentence was left outside, in either language.
 for(const file of ['ui.js','desk.js'])for(const line of ui(file).split('\n')){
  if(line.startsWith('const steps='))continue;
  for(const m of line.matchAll(/'((?:\\.|[^'\\])*)'/g))if(/[à-öø-ÿ]/i.test(m[1])&&!/say\((?:'[^']*',)?$/.test(line.slice(0,m.index))&&m[1]!=='Português')assert.fail(file+' has Portuguese outside the dictionary: '+m[1]);
 }
 for(const file of ['index.html','desk.html']){
  const html=ui(file).replace(/<(svg|style|script)[^]*?<\/\1>/g,'').replaceAll('&nbsp;','\u00a0').replaceAll('&amp;','&');
  for(const [,text] of html.replace(/^[^]*?<body>/,'').matchAll(/>([^<>]+)</g))if(/\p{L}{3}/u.test(text)&&!/^(Nooncut|Timeline|Resolve)$/.test(text.trim())&&!/^(DaVinci|Adobe|Final Cut|OpenTimelineIO)/.test(text)&&!/Storyboard|Zoom/.test(text))assert.notEqual(pt.T(text),text,file+': '+text);
  for(const [,text] of html.matchAll(/(?:title|aria-label|placeholder)="([^"]+)"/g))assert.notEqual(pt.T(text),text,file+': '+text);
 }
 // What the server says: choices, advice and the sentences with a value inside.
 for(const [title,options] of Object.entries(choices).filter(([k])=>!/Font/.test(k)).map(([,v])=>v))for(const text of [title,...Object.values(options)])assert.ok(T.pairs.some(([en])=>en===text),text);
 for(const text of Object.values(colors))assert.ok(T.pairs.some(([en])=>en===text),text);
 for(const a of audiences)for(const text of [a.name,a.direction,a.sound,a.verify])assert.ok(T.pairs.some(([,p])=>p===text),text);
 for(const a of assistants())if(a.help)assert.notEqual(pt.T(a.help),a.help);
 for(const [,advice] of fs.readFileSync(path.join(app,'copy.mjs'),'utf8').matchAll(/,'([A-Z][^']{20,})'(?:,'review')?\]/g))assert.ok(T.pairs.some(([,p])=>p===advice),advice);
 assert.ok(checkCopy({title:'Game changer'}).findings.every(f=>T(f.advice)!==f.advice));
 assert.equal(T('O projeto mudou. Recarrega a página.'),'The project changed. Reload the page.');
 assert.equal(pt.T('Filler word «um» detected.'),'Palavra de enchimento «um» encontrada.');
 assert.equal(pt.T('  ·  A name nobody translated'),'  ·  A name nobody translated');
 // Errors written in Portuguese by the server all have an English version.
 const missing=[];
 for(const file of ['server','desk','inbox','creative','preview','layouts','excerpt'])for(const line of fs.readFileSync(path.join(app,file+'.mjs'),'utf8').split('\n').filter(l=>!/console\.(log|error)/.test(l)))for(const m of line.matchAll(/(?:,|\|\||Error\(|error:)'((?:\\.|[^'\\])*[à-öø-ÿ](?:\\.|[^'\\])*\.?)'\)/gi))if(!T.pairs.some(([,p])=>p===m[1]||p.includes('{}')&&p.startsWith(m[1].trim())))missing.push(file+'.mjs: '+m[1]);
 assert.deepEqual(missing,[]);
});
