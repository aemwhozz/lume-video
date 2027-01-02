import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,write,read,digest,py,ff} from '../core.mjs';
import {treatment,setDirection,directionState,template,templates,creativePlan,editStyle,startPrompt} from '../creative.mjs';
import {createCollection,inventory,handoff,saveRequest,prepareAssembly} from '../inbox.mjs';
import {providerPlan,quote,quoteArgs} from '../provider.mjs';
import {scene,cues} from '../scene.mjs';

const d={subject:'object',source:'geometry',light:'strip',camera:'macro',rhythm:'beat',sound:'original',grade:'cool',captions:'off',titleFont:'Yrsa',ink:'#FFF0F3'};
function fixture(t){
 const parent=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-creative-'));
 t.after(()=>fs.rmSync(parent,{recursive:true,force:true}));
 const root=createCollection(parent,'Private client'),other=createCollection(parent,'Another');
 return {parent,root,other,store:path.join(parent,'store')};
}
test('direction is optional, questions are bounded and a proof grants no approval',()=>{
 const missing=creativePlan();
 assert.equal(missing.questions.length,3);
 const ready=creativePlan({direction:d,brief:'Product for tomorrow',target:'instagram-reels',seconds:5,subjectKnown:true});
 assert.deepEqual(ready.questions,[]);assert.equal(ready.proof.seconds,5);assert.equal(ready.external,false);
 assert.match(ready.picture,/geometry/);
 assert.match(creativePlan({direction:{subject:'screen'}}).intent,/working flow/);
 assert.match(creativePlan({direction:{sound:'silent'}}).sound,/silent/);
 assert.match(startPrompt({direction:d,provider:'other'}),/does not authorize/i);
 assert.match(startPrompt({direction:d}),/No external paid services/i);
 assert.throws(()=>startPrompt({provider:'something'}));
 assert.equal(editStyle(d).captions,false);assert.equal(editStyle(d).titleFont,'Yrsa');
 for(const item of [{camera:'random'},{accent:'red'},{subject:'constructor'},{sound:'abc'},{prompt:'text'},{provider:'other'},{titleFont:'Not a font'},null,[]])assert.throws(()=>treatment(item));
});
test('brand recall is explicit, scoped and independent of project data and paid providers',t=>{
 const {root,other,store}=fixture(t);
 saveRequest(root,{brief:'Private words'});
 const first=directionState(root);
 assert.throws(()=>template(root,'save','project','A',first,store));
 const second=setDirection(root,d,first.revision);
 assert.throws(()=>setDirection(root,{},first.revision));
 assert.throws(()=>template(root,'save','brand','A',first,store));
 for(const name of ['..','/root','bad/name','COM1','x.'.padStart(70,'A')])assert.throws(()=>template(root,'save','brand',name,second,store));
 for(const scope of ['brand','project'])template(root,'save',scope,'Roda',second,store);
 assert.throws(()=>template(root,'save','brand','Roda',second,store));
 assert.equal(templates(root,store).length,2);assert.deepEqual(templates(other,store),[{name:'Roda',scope:'brand'}]);
 assert.throws(()=>template(other,'load','project','Roda',{},store));
 assert.deepEqual(directionState(other).direction,{});
 assert.deepEqual(template(other,'load','brand','Roda',{},store),d);
 const file=path.join(store,'brand-directions','Roda.json');
 assert.deepEqual(read(file),{version:1,direction:d});
 write(file,{version:1,direction:{...d,account:'Private'}});
 assert.throws(()=>template(other,'load','brand','Roda',{},store));
});
test('ideas and active material both carry direction, edits revoke stale plans and preserve shot exceptions',t=>{
 const {root}=fixture(t),id='maaaaaaaaaaaa';
 assert.match(handoff(root,{brief:'案',provider:'higgsfield'}),/Higgsfield/);
 const file=path.join(root,'media',id+'.jpg');write(file,'still');
 write(path.join(root,'index',id+'.json'),{id,kind:'image',ext:'jpg',duration:null,sha:digest(file),name:'private.jpg',added:'1',hasAudio:false,width:1080,height:1920});
 const before=inventory(root);
 const plan={project:before.id,target:'instagram-reels',revision:before.revision,shots:[{source:id,seconds:2},{source:id,seconds:2,grade:'warm'}]};
 const state=setDirection(root,d,before.directionRevision);
 assert.throws(()=>prepareAssembly(root,plan));
 const current=inventory(root);plan.revision=current.revision;
 const spec=prepareAssembly(root,plan);
 assert.equal(spec.designs.s0001.grade,'cool');assert.equal(spec.designs.s0002.grade,'warm');
 const text=handoff(root,{provider:'higgsfield'});
 assert.match(text,/3D scene/);assert.match(text,/Higgsfield/);assert.doesNotMatch(text,/private.jpg/);
 setDirection(root,{},state.revision);
 assert.equal(inventory(root).revision,before.revision);
 setDirection(root,{sound:'silent'},before.directionRevision);
 plan.revision=inventory(root).revision;
 assert.equal(prepareAssembly(root,plan).steps[0].audio,null);
 assert.throws(()=>prepareAssembly(root,{...plan,voice:id}),/silêncio/);
});
test('offline planning, signed-in text quote only after consent, no submission',t=>{
 const {parent}=fixture(t);
 const cli=path.join(parent,'higgsfield.exe');write(cli,'mock');
 const spec={model:'example',prompt:'A dial turns',duration:4,resolution:'1080p'};
 let n=0;
 const stub=(bin,args,opts)=>{n++;assert.equal(bin,cli);assert.deepEqual(args.slice(0,3),['generate','cost','example']);assert.equal(opts.shell,false);return {status:0,stdout:'Mock estimate'}};
 assert.equal(providerPlan('higgsfield').contacted,false);
 for(const extra of [{},{consent:true},{'allow-web':true},{'allow-web':true,consent:true,paid:true}])assert.throws(()=>quote(spec,{cli,...extra},stub));
 for(const extra of [{provider:'x'},{model:'--option'},{duration:-2},{prompt:'https://example.com'},{file:'raw.mov'}])assert.throws(()=>quoteArgs({...spec,...extra}));
 assert.equal(n,0);
 assert.equal(quote(spec,{cli,'allow-web':true,consent:true},stub).submitted,false);
 assert.equal(n,1);
});
test('CLI can read and set a direction and apply a project template with the current revision',t=>{
 const {root}=fixture(t);
 const cli=(...args)=>{
  const r=spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),...args,'--json'],{input:JSON.stringify(d),encoding:'utf8'});
  assert.equal(r.status,0,r.stderr+r.stdout);return JSON.parse(r.stdout).data;
 };
 const init=cli('direct',root);
 const state=cli('direct',root,'-','--revision',init.revision);
 cli('template',root,'save','Teste','--scope','project','--revision',state.revision);
 const clear=setDirection(root,{},state.revision);
 const result=cli('template',root,'load','Teste','--scope','project','--revision',clear.revision);
 assert.deepEqual(result.direction,d);
});
test('editable study is isolated, silent without a track and preserves existing work',t=>{
 const {parent}=fixture(t),dir=path.join(parent,'Study');
 const result=scene(dir);
 assert.equal(result.audio,false);assert.equal(result.fps,30);
 assert.throws(()=>scene(dir));
 assert.equal(read(path.join(dir,'levels.json')).length,300);
 for(const f of result.editable)assert(fs.existsSync(path.join(dir,f)));
 assert.throws(()=>cues('none',{duration:90}));
});
test('cue extraction has one value per band per frame, without phantom peaks in silence',{skip:!fs.existsSync(py)||(process.platform==='win32'&&!fs.existsSync(ff))},t=>{
 const {parent}=fixture(t),file=path.join(parent,'quiet.wav');
 // Mono PCM, half a second at 48 kHz.
 const wav=Buffer.alloc(48044);
 wav.write('RIFF');wav.writeUInt32LE(48036,4);wav.write('WAVEfmt ',8);
 for(const [at,n] of [[16,16],[24,48000],[28,96000],[40,48000]])wav.writeUInt32LE(n,at);
 for(const [at,n] of [[20,1],[22,1],[32,2],[34,16]])wav.writeUInt16LE(n,at);
 wav.write('data',36);fs.writeFileSync(file,wav);
 const {levels,candidates}=cues(file);
 assert.equal(levels.length,15);assert(levels.every(row=>row.length===47&&row.every(x=>x===0)));
 assert.deepEqual(candidates,[]);
 wav.writeInt16LE(32000,24044);fs.writeFileSync(file,wav);
 const impulse=cues(file,{fps:60});
 assert.equal(impulse.frames,30);assert(impulse.candidates.some(c=>Math.abs(c.seconds-.25)<.04));
});
