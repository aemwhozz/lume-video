import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {ff,probe,media,video,input,write,digest} from '../core.mjs';
import {excerpt,time,windowOf,moments,phrases} from '../excerpt.mjs';
import {createCollection,importMedia,inventory,include} from '../inbox.mjs';
import {bridge} from '../bridge.mjs';

const skip=[ff,probe].some(bin=>spawnSync(bin,['-version'],{windowsHide:true}).status!==0);
function fixture(t,vfr=false){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-short-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'take.mp4');
 video(['-f','lavfi','-i','testsrc2=s=256x144:r=30:d=3','-f','lavfi','-i','sine=frequency=350:duration=3:sample_rate=48000',
  '-vf',vfr?"select='lt(n,30)+gte(n,30)*not(mod(n,2))'":'null','-fps_mode','vfr','-g',70,'-bf',3,'-c:v','libx264','-c:a','aac',file]);
 return {dir,file};
}
test('timecode, exclusive ranges and invalid parameters',()=>{
 assert.equal(time('01:02:03.25'),3723.25);assert.equal(time('2:03,1'),123.1);
 assert.equal(windowOf({duration:4},{start:'1',end:'2.5'}).seconds,1.5);
 for(const s of ['','00:74','bad','-1','1:61:02',NaN,Infinity])assert.throws(()=>time(s));
 for(const opt of [{start:1,end:1},{end:9},{duration:2,end:3},{start:0,'from-frame':1},{'from-frame':2,'to-frame':2}])assert.throws(()=>windowOf({duration:4},opt));
});
test('phrase boundaries are taken from consecutive timed words',()=>{
 const words=['É','a','lua.','a','lua!'].map((text,i)=>({text,start:i/2,end:i/2+.35}));
 assert.deepEqual(phrases(words,'A LUA').map(x=>[x.start,x.end]),[[.5,1.35],[1.5,2.35]]);
 assert.equal(phrases(words,'lua azul').length,0);assert.equal(phrases(words).length,2);
});
test('MP4 extracts a non-keyframe range with audio and GIF is a silent, sized loop',{skip},t=>{
 const {file,dir}=fixture(t),before=digest(file);
 const result=excerpt(file,{'from-frame':'11','to-frame':'59'});
 assert.equal(result.frames,48);assert(Math.abs(result.start-11/30)<.00001);
 const tracks=media(result.file).streams;
 assert.equal(tracks.length,2);for(const tr of tracks)assert(Math.abs(+tr.duration-1.6)<.025);
 const frame=(src,i)=>video([...input(src),'-vf','select=eq(n\\,'+i+'),scale=64:36,format=gray','-frames:v',1,'-f','rawvideo','pipe:1'],undefined,true);
 for(const i of [0,47]){
  const a=frame(file,i+11),b=frame(result.file,i);
  assert.equal(b.length,a.length);assert.equal(a.length,2304);
  assert(a.reduce((n,v,k)=>n+Math.abs(v-b[k]),0)/a.length<3);
 }
 const gif=excerpt(file,{start:1,end:2,format:'gif',width:160,fps:20,output:path.join(dir,'loop.gif')});
 assert.equal(gif.width,160);assert.equal(gif.height,90);assert.equal(gif.audio,false);assert.equal(gif.frames,20);
 assert(fs.readFileSync(gif.file).includes('NETSCAPE2.0'));
 assert.throws(()=>excerpt(file,{output:result.file}),/nome novo/);assert.throws(()=>excerpt(file,{format:'gif',width:5000}));
 assert.throws(()=>excerpt(file,{'from-frame':88,'to-frame':92}));
 assert.equal(digest(file),before);
});
test('variable rates use presentation timestamps even across a change of cadence',{skip},t=>{
 const {file}=fixture(t,true),result=excerpt(file,{'from-frame':15,'to-frame':45});
 assert.equal(result.frames,30);assert.equal(result.start,.5);assert.equal(result.end,2);
 assert(Math.abs(+media(result.file).streams[1].duration-1.5)<.02);
});
test('highlights respect active assets, transcript permissions and current selection',{skip},async t=>{
 const {file,dir}=fixture(t),root=createCollection(dir,'Test');
 const {id}=await importMedia(root,'Private.mp4',fs.createReadStream(file));
 const {revision}=inventory(root);write(path.join(root,'cache',id+'.words.json'),{words:[{text:'Private?',start:.53,end:1.45}]});
 assert.equal(moments(root,{asset:id,query:'Private'}).candidates[0].start,.53);
 assert.equal(moments(file,{duration:1,limit:2}).transcript,false);
 const send=bridge(root,false);
 const call=(method,params)=>send({jsonrpc:'2.0',id:1,method,params});
 await call('initialize');await send({jsonrpc:'2.0',method:'notifications/initialized'});
 const request=args=>call('tools/call',{name:'nooncut_moments',arguments:{id,revision,...args}});
 const ok=await request({});
 assert(!ok.result.isError);assert.doesNotMatch(JSON.stringify(ok),/Private|\.mp4|nooncut-short-/);
 assert((await request({query:'Private'})).result.isError);
 include(root,id,false);
 assert((await request({})).result.isError);
 assert.throws(()=>excerpt(root,{asset:id,revision}));
});
