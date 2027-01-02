import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {write,digest} from '../core.mjs';
import {desk} from '../desk.mjs';
import {inventory,createCollection,include,saveRequest,handoff,original,parsePlan,prepareAssembly,assemble,listen,sampleTimes,locate} from '../inbox.mjs';

function fixture(t){
 const parent=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-inbox-'));
 t.after(()=>fs.rmSync(parent,{recursive:true,force:true}));
 const root=createCollection(parent,'Ensaio 明日');
 const add=(n,kind,ext,duration)=>{
  const id='m'+String(n).repeat(12),file=path.join(root,'media',id+'.'+ext);
  write(file,'fixture'+n);
  write(path.join(root,'index',id+'.json'),{id,kind,ext,duration,sha:digest(file),name:'material-pessoal-'+n+'.'+ext,added:'000'+n,hasAudio:kind!=='image',...(kind==='audio'?{}:{width:1920,height:1080})});
  return id;
 };
 const vid=add(1,'video','mp4',9),img=add(2,'image','jpg',null),vox=add(3,'audio','wav',8),music=add(4,'audio','wav',3);
 const {revision,id:project}=inventory(root);
 const plan={project,revision,target:'instagram-reels',shots:[{source:vid,start:.1,seconds:1.5,focus:[.25,.2]},{source:img,seconds:2,title:'قمر',captions:true}],voice:vox,voiceStart:1,transcribe:true,music};
 return {parent,root,vid,img,vox,music,plan};
}
test('chat handoff omits local paths, names and unchecked speech, accepts timed cues and non-Latin text',t=>{
 const {root,vox,plan}=fixture(t);
 write(path.join(root,'cache',vox+'.words.json'),{language:'ja',words:[{start:1,end:2,text:'月'},{start:2,end:3,text:'です。'}]});
 const reply=listen(root,vox);
 assert.equal(reply.timings[1].end,3);
 const local=handoff(root,{mode:'local'}),web=handoff(root,{mode:'chat',brief:'東京',speech:true});
 assert.ok(local.includes(JSON.stringify(root))&&local.includes('material-pessoal-')&&local.includes('nooncut assemble'));
 assert.ok(web.includes('東京')&&web.includes(plan.revision)&&web.includes('"start":1,"end":3,"text":"月です。"'));
 assert.doesNotMatch(web,/material-pessoal|nooncut-inbox-|nooncut assemble|Ensaio/);
 assert.doesNotMatch(handoff(root,{mode:'chat',speech:false}),/月です/);
 assert.doesNotMatch(handoff(root),/月です|material-pessoal|nooncut-inbox-|nooncut assemble/);
});
test('only the creative request and destination survive reopening, scoped to the current collection',t=>{
 const {parent,root,plan}=fixture(t);
 const request={brief:'Abre na lua.',target:'instagram-reels'};
 saveRequest(root,{...request,speech:true,mode:'local'});
 assert.deepEqual(inventory(root,false).request,request);
 assert.equal(inventory(root).revision,plan.revision);
 assert.equal(inventory(createCollection(parent,'Outro')).request,undefined);
 assert.match(handoff(root),/\n\n/);
});
test('preview has the real frame and audio map, no outputs or approval',t=>{
 const {root,plan,vox}=fixture(t);
 const draft=assemble(root,parsePlan('```json\n'+JSON.stringify(plan)+'\n```'),true);
 assert.equal(draft.frames,105);
 assert.deepEqual(draft.steps.map(x=>[x.audio,x.audioStart]),[[vox,1],[vox,2.5]]);
 assert.equal(draft.designs.s0002.title,'قمر');
 assert.equal(draft.musicGain,-16);
 assert.equal(draft.warnings.length,2);
 assert.deepEqual(fs.readdirSync(path.join(root,'versions')),[]);
 assert.deepEqual(sampleTimes({kind:'video',duration:10}),[1.2,5,8.8]);
});
test('an old selection or a different collection cannot be silently substituted',t=>{
 const {parent,root,plan,img}=fixture(t);
 assert.equal(locate(parent,plan.project),root);
 const other=createCollection(parent,'Outro');
 assert.throws(()=>prepareAssembly(other,plan),/another collection/i);
 include(root,img,false);
 assert.throws(()=>original(root,img),/excluded/i);
 assert.doesNotMatch(handoff(root),new RegExp(img));
 assert.throws(()=>prepareAssembly(root,plan),/selection changed/i);
 assert.throws(()=>prepareAssembly(root,{...plan,revision:inventory(root).revision}),/desativado/);
 include(root,img,true);
 assert.equal(prepareAssembly(root,plan).frames,105);
});
test('invalid source times, unsupported options and inconsistent audio are rejected before rendering',t=>{
 const {root,plan,vid,img,vox}=fixture(t);
 for(const patch of [
  {url:'file'}, {approve:true}, {target:'other'}, {voiceStart:6}, {lang:'?'},
  {shots:[]},{music:vid},{music:vox},{musicGain:1},{transcribe:'yes'},
  ...[{source:vid,start:8},{source:img,start:1},{source:'clip.mp4'},{source:img,audio:vox},{source:vid,focus:[0,2]},
  {source:vid,title:'x'.repeat(100)},{source:vid,seconds:-1},{source:vid,asset:'photo.jpg'}].map(s=>({shots:[{seconds:2,...s}]}))
 ])assert.throws(()=>prepareAssembly(root,{...plan,...patch}));
 assert.throws(()=>parsePlan('An edit goes here.'));
});
test('a per-shot voice can accompany an image, a video can be muted and audio can lead',t=>{
 const {root,plan,vid,img,vox}=fixture(t);
 const {project,revision,target}=plan;
 const spec=prepareAssembly(root,{project,revision,target,shots:[{source:img,audio:vox,audioStart:2,seconds:1},{source:vid,mute:true,seconds:1},{source:vox,start:1,seconds:1}]});
 assert.deepEqual(spec.steps.map(s=>s.audio),[vox,null,vox]);
 assert.equal(spec.steps[0].audioStart,2);
});
test('the browser uses local state and a read-only validation step',async t=>{
 const {parent,plan}=fixture(t),server=desk(parent);
 await once(server,'listening');
 t.after(()=>server.close());
 const url=server.localURL,origin=new URL(url).origin;
 const state=await (await fetch(url+'state/'+plan.project)).json();
 assert.equal(state.revision,plan.revision);
 assert.equal(state.items[0].file,undefined);
 const post=async headers=>fetch(url+'validate/'+plan.project,{method:'POST',headers,body:JSON.stringify({text:JSON.stringify(plan)})});
 assert.equal((await post({origin})).status,409);
 const preview=await post({origin,'X-Lume':'studio','Content-Type':'application/json'});
 assert.equal((await preview.json()).frames,105);
 assert.equal((await (await fetch(url+'state/'+plan.project)).json()).versions.length,0);
});
