import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,write,digest} from '../core.mjs';
import {assistants,discovery,plannerText} from '../assistants.mjs';
import {bridge} from '../bridge.mjs';
import {inventory,createCollection,include,handoff} from '../inbox.mjs';

async function start(root,allow=false){
 const send=bridge(root,allow);
 const request=(method,params)=>send({jsonrpc:'2.0',id:1,method,params});
 const {result}=await request('initialize');
 assert.ok(result.instructions.includes('Human'));
 await send({jsonrpc:'2.0',method:'notifications/initialized'});
 const tools=(await request('tools/list')).result.tools;
 const call=async(name,args={},fails=false)=>{
  const {result:r}=await request('tools/call',{name,arguments:args});
  assert.equal(!!r.isError,fails,r.content[0].text.slice(0,120));
  return JSON.parse(r.content[0].text);
 };
 return {tools,call};
}
function fixture(t){
 const parent=fs.mkdtempSync(path.join(os.tmpdir(),'agent-video-'));
 t.after(()=>fs.rmSync(parent,{force:true,recursive:true}));
 const root=createCollection(parent,'Private 工作');
 const id='m123456781234',file=path.join(root,'media',id+'.mp4');
 write(file,'Synthetic fixture');
 write(path.join(root,'index',id+'.json'),{id,added:'01',name:'PRIVATE.mp4',kind:'video',ext:'mp4',duration:3,hasAudio:true,width:1920,height:1080,sha:digest(file)});
 write(path.join(root,'cache',id+'.words.json'),{language:'pt',words:[{text:'Confidencial.',start:0,end:1}]});
 const inv=inventory(root);
 const plan={project:inv.id,revision:inv.revision,target:'instagram-reels',shots:[{source:id,seconds:2}]};
 return {root,id,plan};
}
const privateInfo=/agent-video-|private|confidencial|\.mp4|工作/i;
test('discovery can be configured and read without access to a project',async()=>{
 const {tools,call}=await start();
 assert.deepEqual(tools.map(t=>t.name),['nooncut_video_editor','nooncut_guide','nooncut_formats','nooncut_assistant','nooncut_brief','nooncut_direct']);
 assert(tools.every(t=>t.annotations.readOnlyHint));
 const profile=await call('nooncut_video_editor');
 assert.equal(profile.scope,'catalog');
 assert.equal(profile.repository,discovery().repository);
 assert(!JSON.stringify(profile).includes(os.homedir()));
 assert.equal((await call('nooncut_assistant',{agent:'muse'})).local,undefined);
 await call('nooncut_assistant',{agent:'made-up'},true);
 const native=await call('nooncut_direct',{direction:{subject:'object',source:'geometry'},seconds:4});
 assert.equal(native.external,false);assert.equal(native.proof.seconds,4);
 await call('nooncut_direct',{direction:{provider:'paid'}},true);
 await call('nooncut_inbox',{},true);
 const cli=(...args)=>spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),...args,'--json'],{encoding:'utf8'});
 const result=cli('connect');
 assert.equal(result.status,0,result.stderr);
 const cfg=JSON.parse(result.stdout).data.mcpServers['nooncut'];
 assert.deepEqual(cfg.args,[path.join(app,'nooncut.mjs'),'mcp']);
 assert.notEqual(cli('connect','--write').status,0);
});
test('portable chat guide includes the full plan contract without filesystem dependencies',()=>{
 const text=plannerText();
 assert.match(text,/^# Nooncut planner/);
 assert.match(text,/## Nooncut collection plan/);
 assert.match(text,/voiceStart/);
 assert.match(text,/instagram-reels/);
 assert(!text.includes(os.homedir())&&!text.includes('references/plan.md')&&!text.includes('---'));
});
test('assistant-specific requests share no paths, names or timed speech by default',t=>{
 const {root,plan}=fixture(t);
 assert.deepEqual(assistants().map(p=>p.id),['dot','duet','muse','other']);
 for(const {id,name,preference,local} of assistants()){
  assert(!preference.includes(plan.project)&&preference.includes(discovery().repository));
  const chat=handoff(root,{agent:id,mode:'chat'});
  assert(chat.includes(name)&&chat.includes(plan.project)&&chat.includes(plan.revision));
  assert.doesNotMatch(chat,privateInfo);
  assert.match(handoff(root,{mode:'chat',agent:id,speech:true}),/Confidencial/);
  if(local)assert(handoff(root,{mode:'local',agent:id}).includes(JSON.stringify(root)));
  else assert.throws(()=>handoff(root,{mode:'local',agent:id}),/Web chat/i);
 }
 const {connector}=assistants('muse');
 assert.match(connector,/GET https:\/\/api.github.com\/repos\/aemwhozz\/lume-video\/releases\/latest/);
 assert(!connector.includes(plan.project)&&!connector.includes(plan.revision));
 assert.throws(()=>handoff(root,{agent:'x'}),/Choose/i);
});
test('collection reads expose only active item metadata and preview timing',async t=>{
 const {root,plan,id}=fixture(t),{tools,call}=await start(root);
 assert(tools.every(t=>t.annotations.readOnlyHint));
 const inv=await call('nooncut_inbox');
 assert.equal(inv.items[0].id,id);
 assert.doesNotMatch(JSON.stringify(inv),privateInfo);
 const payload={plan:JSON.stringify(plan)};
 const preview=await call('nooncut_inbox_preview',payload);
 assert.equal(preview.frames,60);
 assert.equal(preview.changeToken,undefined);
 assert.doesNotMatch(JSON.stringify(preview),privateInfo);
 await call('nooncut_inbox_assemble',payload,true);
 include(root,id,false);
 assert.deepEqual((await call('nooncut_inbox')).items,[]);
 await call('nooncut_inbox_frame',{id,revision:plan.revision},true);
 await call('nooncut_inbox_preview',payload,true);
 assert.equal(inventory(root).versions.length,0);
});
test('collection assembly is bound to the latest preview, session, exact plan and revision',async t=>{
 const {root,plan,id}=fixture(t),{call}=await start(root,true);
 const payload={plan:JSON.stringify(plan)};
 const first=await call('nooncut_inbox_preview',payload),next=await call('nooncut_inbox_preview',payload);
 assert.ok(next.changeToken&&next.changeToken!==first.changeToken);
 await call('nooncut_inbox_assemble',{...payload,changeToken:first.changeToken},true);
 const other=await start(root,true);
 await other.call('nooncut_inbox_assemble',{...payload,changeToken:next.changeToken},true);
 const different={...plan,shots:[{source:id,seconds:1}]};
 await call('nooncut_inbox_assemble',{plan:JSON.stringify(different),changeToken:next.changeToken},true);
 include(root,id,false);
 await call('nooncut_inbox_assemble',{...payload,changeToken:next.changeToken},true);
 assert.deepEqual(inventory(root).versions,[]);
});
