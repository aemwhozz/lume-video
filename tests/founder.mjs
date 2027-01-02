import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {compare} from '../compare.mjs';
import {discover} from '../discover.mjs';
import {showcase} from '../showcase.mjs';
import {watch} from '../watch.mjs';
import {write,read,video,media} from '../core.mjs';
import {bridge} from '../bridge.mjs';

// Offline integration test for an installed runtime with Chromium, FFmpeg and Pillow.
const root=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-product-'));
const clip=path.join(root,'sample.mp4');
video(['-f','lavfi','-i','testsrc2=size=640x360:rate=30:duration=3','-c:v','libx264','-movflags','+faststart',clip]);
const bytes=fs.readFileSync(clip);
let writes=0;
const server=http.createServer((req,res)=>{
 if(req.method==='POST'){writes++;return res.end()}
 if(req.url==='/sample.mp4'){
  const from=Number(req.headers.range?.match(/bytes=(\d+)/)?.[1]||0);
  res.writeHead(req.headers.range?206:200,{'content-type':'video/mp4','accept-ranges':'bytes','content-length':bytes.length-from,...(req.headers.range?{'content-range':'bytes '+from+'-'+(bytes.length-1)+'/'+bytes.length}:{})});
  return res.end(bytes.subarray(from));
 }
 res.writeHead(200,{'content-type':'text/html;charset=utf-8'});
 res.end('<!doctype html><h1>Orbit</h1><button id="add" onclick="this.textContent=\'Guardado\';this.id=\'done\';fetch(\'/\',{method:\'POST\'})">Guardar</button><div data-private>hidden fixture</div><video src="/sample.mp4" muted preload="auto"></video>');
});
server.listen(0,'127.0.0.1');await once(server,'listening');
try{
 const url='http://127.0.0.1:'+server.address().port;
 process.env.LUME_DEMO_APP=url;
 const local=await watch(root,clip);
 assert.ok(local.file&&fs.existsSync(local.file));
 const remote=await watch(root,url,{'allow-web':true,limit:4});
 assert.equal(remote.method,'visible-player');
 assert.equal(read(path.join(remote.folder,'study.json')).samples.length,4);
 const scan=await discover(root,{url,brief:'Show saving',reference:path.join(local.folder,'style.json')});
 assert.ok(scan.items.some(x=>x.selector==='#add'));
 assert.ok(scan.reference.palette.length);
 video(['-i',clip,'-frames:v',1,path.join(root,'test.png')]);
 const spec={brand:'Orbit',direction:'cinema',url:'env:LUME_DEMO_APP',scenes:[
  {id:'app',duration:1,title:'Guardar',ready:'#add',steps:[{op:'click',selector:'#add',at:.25,expect:'#done',text:'Guardado'}],expect:'#done'},
  {id:'clip',duration:1,title:'Amostra',media:'sample.mp4',offset:.5},
  {id:'still',media:'test.png',duration:1,title:'Imagem',layers:[{kind:'film',file:'sample.mp4',box:[0,0,1,1],grade:'warm'},{kind:'capture',from:'app',box:[.3,.4,.4,.3]}]},
  {id:'end',card:'close',duration:1,title:'Orbit'}
 ]};
 const file=path.join(root,'plan.json');
 write(file,spec);
 const run=opts=>showcase(root,file,opts);
 assert.equal((await run({'dry-run':true})).frames,120);
 const cap=await run({capture:true});assert.equal(cap.proof[0].verified,true);assert.equal(writes,0);
 const p=await run({preview:true});
 const original=process.env.LUME_DEMO_APP;process.env.LUME_DEMO_APP='file:///denied';
 await assert.rejects(run({capture:true}));
 process.env.LUME_DEMO_APP=original;
 assert.equal((await run({preview:true})).revision,p.revision);
 await assert.rejects(run({render:true,approved:'old'}),/approved/);
 const first=await run({render:true,approved:p.revision});
 assert.equal(first.qc.frames,120);assert.equal(first.qc.joins,3);
 assert.ok(fs.existsSync(path.join(path.dirname(first.review),first.qc.sheet)));
 assert.equal(+media(first.review).streams[0].nb_frames,120);
 spec.scenes.at(-1).title='Nova frase';write(file,spec);
 await assert.rejects(run({render:true,approved:p.revision}),/approved/);
 const second=await run({render:true,approved:(await run({preview:true})).revision});
 assert.deepEqual(second.rendered,['end']);assert.deepEqual(second.reused,['app','clip','still']);
 const session=compare(root,first.review,second.review);
 assert.ok(fs.existsSync(session.player));assert.equal(session.frames,120);
 assert.throws(()=>compare(root,clip,first.review));
 spec.scenes[0].steps[0].selector='#else';write(file,spec);
 await assert.rejects(run({preview:true}),/capture/);
 if(process.argv[2]){
  const project=path.join(root,'test-project');
  fs.cpSync(process.argv[2],project,{recursive:true});
  fs.copyFileSync(clip,path.join(project,'references','sample.mp4'));
  const dispatch=bridge(project,false,{shareMedia:true});
  await dispatch({jsonrpc:'2.0',id:1,method:'initialize'});
  await dispatch({jsonrpc:'2.0',method:'notifications/initialized'});
  const result=await dispatch({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'nooncut_watch',arguments:{asset:'sample.mp4'}}});
  assert.equal(result.result.content[1]?.type,'image');
  console.log('OK · MCP contact sheet');
 }
 console.log('OK · file and player, scan, action proof, blocked POST, media, stale approvals, partial cache, frame count');
}finally{server.closeAllConnections();server.close();fs.rmSync(root,{recursive:true,force:true})}
