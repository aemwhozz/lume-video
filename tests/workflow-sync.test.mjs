import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {ff,probe,init,video,approve,gates,update,write} from '../core.mjs';
import {render} from '../render.mjs';
import {serve} from '../server.mjs';

function makeProject(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-wf-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const raw=path.join(dir,'clip.mp4'),wordsFile=path.join(dir,'words.json');
 video(['-f','lavfi','-i','testsrc2=s=640x360:d=3:r=30','-f','lavfi','-i','sine=f=440:r=48000:d=3','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',raw]);
 write(wordsFile,{language:'en',words:[
  {text:'Hello',start:0.2,end:0.6,confidence:0.99},
  {text:'world',start:0.7,end:1.1,confidence:0.99},
  {text:'today.',start:1.2,end:1.7,confidence:0.99}
 ]});
 return init(path.join(dir,'proj'),raw,{words:wordsFile,fps:30,size:'640x360'});
}

test('approve("all") approves cut and board in one step and renders captions via native ASS without browser',{skip:!fs.existsSync(ff)||!fs.existsSync(probe)},async t=>{
 let p=makeProject(t);
 // Set a title that triggers cliché warning — should NOT block approve unless strictCopy is true
 const beatId=p.edit.clips[0].id;
 p=update(p,{revision:p.edit.revision,designs:{[beatId]:{title:'This is a game changer'}}});
 assert.throws(()=>approve(p,'all',p.edit.revision,{strictCopy:true}));
 p=approve(p,'all',p.edit.revision);
 assert.equal(gates(p).cut,true);
 assert.equal(gates(p).board,true);

 // Clear title so beat is caption-only -> renders cleanly via native libass in FFmpeg
 p=update(p,{revision:p.edit.revision,designs:{[beatId]:{title:''}}});
 p=approve(p,'all',p.edit.revision);
 const qa=await render(p,'hyperframes');
 assert.ok(fs.existsSync(qa.file));
 assert.equal(qa.frames,p.edit.clips.reduce((s,c)=>s+Math.round((c.end-c.start)*30),0));
});

test('server exposes /events SSE stream notifying clients when revision updates',{skip:!fs.existsSync(ff)||!fs.existsSync(probe)},async t=>{
 const p=makeProject(t);
 const srv=serve(p,{quiet:true});
 t.after(()=>{srv.close();srv.closeAllConnections?.()});
 await once(srv,'listening');
 const controller=new AbortController();
 const res=await fetch(srv.localURL+'events',{signal:controller.signal});
 assert.equal(res.status,200);
 assert.match(res.headers.get('content-type')||'',/text\/event-stream/);
 const reader=res.body.getReader();
 const decoder=new TextDecoder();
 const first=await reader.read();
 assert.match(decoder.decode(first.value),/revision/);
 controller.abort();
});
