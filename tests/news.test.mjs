import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// The notice keeps its answer in the install folder, so the test uses a folder of its own.
const box=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-news-'));
process.env.LUME_HOME=box;process.env.LOCALAPPDATA=box;process.env.HOME=box;process.env.USERPROFILE=box;process.env.XDG_DATA_HOME=box;
delete process.env.LUME_NO_UPDATE_CHECK;process.env.LUME_UPDATE_CHECK='1';
const {home}=await import('../core.mjs');
const {checksUpdates,news,newsLine,notice}=await import('../updates.mjs');
const {bridge}=await import('../bridge.mjs');
const stamp=path.join(home,'update-check.json');
test.after(()=>fs.rmSync(box,{recursive:true,force:true}));
test('the daily check is on for an installed copy, off for the source and off when the person says so',()=>{
 assert.equal(checksUpdates({},false),true);assert.equal(checksUpdates({},true),false);
 assert.equal(checksUpdates({LUME_UPDATE_CHECK:'1'},true),true);assert.equal(checksUpdates({LUME_UPDATE_CHECK:'0'},false),false);
 assert.equal(checksUpdates({LUME_UPDATE_CHECK:'1',LUME_NO_UPDATE_CHECK:'1'},false),false);
});
test('a new version is asked for once a day and told to the person and to the agent',async t=>{
 assert.ok(home.startsWith(box),'the test must not touch the installed Nooncut');
 let asked=0,tag='v99.0.0';
 t.mock.method(globalThis,'fetch',async()=>{asked++;if(!tag)throw Error('offline');return new Response(JSON.stringify({tag_name:tag,assets:[]}))});
 fs.mkdirSync(home,{recursive:true});
 tag='';assert.equal(await notice(),null);assert.ok(!fs.existsSync(stamp),'an offline check is tried again');
 tag='v99.0.0';asked=0;
 const [a,b]=await Promise.all([notice(),notice()]);
 assert.equal(asked,1);assert.equal(a.latest,'99.0.0');assert.deepEqual(a,b);
 await notice();assert.equal(asked,1);
 assert.match(newsLine(a),/99\.0\.0.*nooncut update/);assert.equal(a.url,'https://github.com/aemwhozz/nooncut/releases/tag/v99.0.0');
 const reply=await bridge(undefined)({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'test',version:'1'}}});
 assert.match(reply.result.instructions,/99\.0\.0 is available.*only if they agree/);
 process.env.LUME_NO_UPDATE_CHECK='1';assert.equal(news(),null);assert.equal(await notice(),null);delete process.env.LUME_NO_UPDATE_CHECK;
 const old=new Date(Date.now()-2*86400000);fs.utimesSync(stamp,old,old);tag='v0.0.1';
 assert.equal(await notice(),null);assert.equal(asked,2);
});
test('a damaged answer is ignored',()=>{
 fs.writeFileSync(stamp,'{"latest":"run this"}');assert.equal(news(),null);
});
