import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {scoped,childEnv,checkUploadSize,maxUpload,publicError,verifyRegistry,privacyInfo} from '../privacy.mjs';
import {write,read,app,paths,open,defaults,run} from '../core.mjs';
import {bridge,projectReply} from '../bridge.mjs';
import {createCollection} from '../inbox.mjs';
import {desk} from '../desk.mjs';

function temp(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-private-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 return root;
}
function project(t){
 const p=paths(temp(t));
 for(const dir of ['edit','raw','cache','history','references','B-roll','exports'])fs.mkdirSync(p.f(dir));
 write(p.cfg,{lume:1,width:1080,height:1920,fps:30,source:'source.mp4',duration:4});
 write(p.trans,{words:[{id:'w1',text:'Ensaio reservado',start:.2,end:1}]});
 write(p.f('edit','request.txt'),'Pedido reservado');
 write(p.f('edit','suggestions.json'),{issues:[]});
 write(p.editPath,{revision:7,style:defaults,clips:[{id:'shotA',start:0,end:2}],designs:{},notes:[],approvals:{}});
 return open(p.root);
}
async function client(root,write,grants){
 const dispatch=bridge(root,write,grants);
 const ask=async(method,params={})=>(await dispatch({jsonrpc:'2.0',id:1,method,params})).result;
 await ask('initialize');
 await dispatch({jsonrpc:'2.0',method:'notifications/initialized'});
 const list=(await ask('tools/list')).tools.map(t=>t.name);
 const get=async (name,args={})=>{
  const result=await ask('tools/call',{name,arguments:args});
  assert(!result.isError,result.content[0].text);
  return JSON.parse(result.content[0].text);
 };
 return {list,get};
}
test('project discovery stays on timing and IDs even with write permission',async t=>{
 const p=project(t);
 for(const write of [false,true]){
  const {list,get}=await client(p.root,write);
  for(const name of ['nooncut_frame','nooncut_watch','nooncut_hooks','nooncut_approve'])assert(!list.includes(name));
  const state=await get('nooncut_inspect');
  assert.equal(state.revision,7);
  assert.equal(state.shots[0].id,'shotA');
  assert.equal(state.textShared,false);
  const preview=await get('nooncut_preview',{revision:7,operations:[{op:'set',id:'shotA',fields:{title:'Teste'}}]});
  assert.equal(!!preview.changeToken,write);
  assert.doesNotMatch(JSON.stringify([state,preview]),/reservado|nooncut-private-|source\.mp4|request\.txt/i);
 }
});
test('MCP text access and media previews require individual choices',async t=>{
 const p=project(t);
 const withText=await client(p.root,false,{shareText:true});
 assert(withText.list.includes('nooncut_hooks')&&!withText.list.includes('nooncut_frame'));
 const detail=await withText.get('nooncut_inspect',{includeWords:true});
 assert.equal(detail.brief,'Pedido reservado');
 assert.equal(detail.sourceWords[0].text,'Ensaio reservado');
 assert(!JSON.stringify(detail).includes('nooncut-private-'));
 const media=await client(p.root,false,{shareMedia:true});
 assert(media.list.includes('nooncut_frame')&&!media.list.includes('nooncut_hooks'));
 assert.equal((await media.get('nooncut_inspect')).textShared,false);
 const root=createCollection(temp(t),'Exemplo de teste');
 assert(!(await client(root,true)).list.includes('nooncut_inbox_frame'));
 assert((await client(root,false,{shareMedia:true})).list.includes('nooncut_inbox_frame'));
});
test('child process environment only contains required OS, runtime and offline controls',()=>{
 const small=childEnv({SystemRoot:'system',Path:'apps',LUME_RUNTIME:'runtime',TEST_ONLY_SETTING:'irrelevant'});
 assert.equal(small.PATH,'apps');assert.equal(small.LUME_RUNTIME,undefined);
 assert.equal(small.TEST_ONLY_SETTING,undefined);
 assert.equal(childEnv({LUME_RUNTIME:'runtime'},{engine:true}).LUME_RUNTIME,'runtime');
 process.env.LUME_SYNTHETIC_TEST_VALUE='fixture';
 try{
  const result=JSON.parse(run(process.execPath,['-e','console.log(JSON.stringify({offline:process.env.HF_HUB_OFFLINE,test:process.env.LUME_SYNTHETIC_TEST_VALUE}))']));
  assert.deepEqual(result,{offline:'1'});
 }finally{delete process.env.LUME_SYNTHETIC_TEST_VALUE}
});
test('technical replies keep speech, paths and project notes private',()=>{
 const audit={opening:'reserved',warnings:[{time:1,code:'FAST_CAPTION',detail:{text:'reserved'}}]};
 assert.deepEqual(projectReply('nooncut_audit',audit,false).warnings,[{time:1,code:'FAST_CAPTION'}]);
 assert.equal(projectReply('nooncut_audit',audit,false).opening,undefined);
 for(const name of ['nooncut_rough','nooncut_render']){
  const qa=projectReply(name,{file:'reserved',joins:[{at:0,possibleTruncation:['reserved']}]},false);
  assert.equal(qa.joins[0].wordsToCheck,1);
  assert(!JSON.stringify(qa).includes('reserved'));
 }
 assert.throws(()=>projectReply('nooncut_future',{text:'reserved'},false));
});
test('private paths, public errors and upload constraints',t=>{
 const root=temp(t);
 assert.equal(scoped(root,'media','take.mp4'),path.join(root,'media','take.mp4'));
 assert.throws(()=>scoped(root,''));
 assert.throws(()=>scoped(root,'two/folders'));
 assert.throws(()=>scoped(root,'..'));
 checkUploadSize(maxUpload);
 assert.throws(()=>checkUploadSize(maxUpload+1));
 assert.equal(publicError(Error('Plano inválido.')),'Plano inválido.');
 const err=new Error('Internal info '+root);err.code='ENOENT';
 assert(!publicError(err).includes(root));
});
test('installed distribution pins public package origins and integrity',()=>{
 const lock=read(path.join(app,'package-lock.json'));
 verifyRegistry(lock);
 assert.throws(()=>verifyRegistry({lockfileVersion:3,packages:{example:{resolved:'https://example.org/fixture',integrity:'invalid'}}}));
 assert.equal(privacyInfo().mcp.default,'metadata');
 const cli=spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),'privacy','--json'],{encoding:'utf8',env:childEnv()});
 assert.equal(cli.status,0);assert.equal(JSON.parse(cli.stdout).data.updates,'manual');
});
test('local session has private browser defaults and can be closed explicitly',async t=>{
 const server=desk(temp(t));await once(server,'listening');
 t.after(()=>{if(server.listening)server.close()});
 const home=server.localURL,origin=new URL(home).origin;
 const response=await fetch(home);
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');
 assert.equal(response.headers.get('referrer-policy'),'no-referrer');
 assert.match(response.headers.get('permissions-policy'),/camera=\(\)/);
 const html=await response.text();
 assert.match(html,/value="chat" checked/);
 assert.match(html,/id="endSession"/);
 const closed=once(server,'close');
 const result=await fetch(home+'close',{method:'POST',headers:{origin,'Content-Type':'application/json','X-Lume':'studio'},body:'{}'});
 assert.equal((await result.json()).closed,true);await closed;assert(!server.listening);
});
