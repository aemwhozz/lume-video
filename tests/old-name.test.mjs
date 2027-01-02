// The editor was called Lume. What people already had must keep working.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,py} from '../core.mjs';
import {bridge} from '../bridge.mjs';
import {libraryFolder} from '../live.mjs';
import {retire} from '../retire.mjs';
import {updateRelease} from '../updates.mjs';

const folder=t=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-old-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir};
const put=(file,text)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,text)};

test('an old agent connection still starts and answers the same',()=>{
 const run=file=>{const r=spawnSync(process.execPath,[path.join(app,file),'capabilities','--json'],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout};
 assert.equal(run('lume.mjs'),run('nooncut.mjs'));
});
test('old tool names and addresses are answered, and only the new ones are listed',async()=>{
 const dispatch=bridge();
 await dispatch({jsonrpc:'2.0',id:1,method:'initialize',params:{}});
 await dispatch({jsonrpc:'2.0',method:'notifications/initialized'});
 const ask=async(method,params)=>(await dispatch({jsonrpc:'2.0',id:2,method,params})).result;
 const names=(await ask('tools/list')).tools.map(t=>t.name);
 assert.ok(names.length&&names.every(n=>n.startsWith('nooncut_')));
 const call=name=>ask('tools/call',{name,arguments:{topic:'craft'}});
 const old=await call('lume_guide');
 assert.ok(!old.isError);
 assert.deepEqual(old,await call('nooncut_guide'));
 const read=async uri=>(await ask('resources/read',{uri})).contents[0];
 const before=await read('lume://formats'),now=await read('nooncut://formats');
 assert.equal(before.uri,'lume://formats');
 assert.equal(before.text,now.text);
});
test('the collections folder from before is still the one that opens',t=>{
 const user=folder(t);t.mock.method(os,'homedir',()=>user);
 assert.equal(libraryFolder(),path.join(user,'Videos','Nooncut'));
 fs.mkdirSync(path.join(user,'Videos','Lume'),{recursive:true});
 assert.equal(libraryFolder(),path.join(user,'Videos','Lume'));
 assert.equal(libraryFolder(user),user);
});
test('the old skill is moved only when nobody changed it',t=>{
 const dir=folder(t),original=path.join(dir,'app'),old=path.join(dir,'skills','lume-video'),aside=path.join(dir,'retired','lume-video');
 for(const root of [original,old]){put(path.join(root,'SKILL.md'),'skill');put(path.join(root,'references','craft.md'),'craft')}
 put(path.join(old,'notes.md'),'mine');
 assert.equal(retire(old,original,aside),'kept');
 fs.rmSync(path.join(old,'notes.md'));put(path.join(old,'SKILL.md'),'changed');
 assert.equal(retire(old,original,aside),'kept');
 assert.equal(fs.readFileSync(path.join(old,'SKILL.md'),'utf8'),'changed');
 put(path.join(old,'SKILL.md'),'skill');
 assert.equal(retire(old,path.join(dir,'nothing'),aside),'kept');
 assert.equal(retire(old,original,aside),'moved');
 assert.equal(fs.readFileSync(path.join(aside,'references','craft.md'),'utf8'),'craft');
 assert.equal(retire(old,original,aside),'none');
});
test('updates are found at the old and at the new address',async t=>{
 const asked=[];let moved=false;
 t.mock.method(globalThis,'fetch',async url=>{
  url=String(url);asked.push(url.match(/repos\/(.+)\/releases/)[1]);
  return url.includes('/nooncut/')&&!moved?new Response('',{status:404}):new Response(JSON.stringify({tag_name:'v99.0.0',assets:[]}));
 });
 const before=await updateRelease();
 assert.deepEqual(asked,['aemwhozz/nooncut','aemwhozz/lume-video']);
 assert.ok(before.available&&before.url.includes('/lume-video/'));
 moved=true;asked.length=0;
 const after=await updateRelease();
 assert.deepEqual(asked,['aemwhozz/nooncut']);
 assert.ok(after.available&&after.url.includes('/nooncut/'));
});
test('an update package opens under either name and no other',{skip:!fs.existsSync(py)},t=>{
 const dir=folder(t);
 for(const [name,status] of [['nooncut',0],['lume-video',0],['other',1]]){
  const zip=path.join(dir,name+'.zip');
  spawnSync(py,['-I','-c','import sys,zipfile\nwith zipfile.ZipFile(sys.argv[1],"w") as z: z.writestr(sys.argv[2]+"/SKILL.md","x")',zip,name]);
  assert.equal(spawnSync(py,['-I',path.join(app,'unpack_update.py'),zip,path.join(dir,'out-'+name)]).status,status,name);
 }
});
test('the package for versions called Lume keeps their command',t=>{
 const dir=folder(t),bins={};
 for(const name of ['nooncut','lume-video']){
  const dest=path.join(dir,name),r=spawnSync(process.execPath,[path.join(app,'tools','package-skill.mjs'),dest],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
  bins[name]=Object.keys(JSON.parse(fs.readFileSync(path.join(dest,'package.json'),'utf8')).bin);
  assert.equal(fs.existsSync(path.join(dest,'lume.cmd')),name==='lume-video');
  for(const f of ['lume.mjs','retire.mjs','bin/nooncut.cmd'])assert.ok(fs.existsSync(path.join(dest,'scripts','engine',f)),f);
 }
 assert.deepEqual(bins,{nooncut:['nooncut'],'lume-video':['nooncut','lume']});
});
