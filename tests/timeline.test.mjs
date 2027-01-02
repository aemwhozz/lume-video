import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {write,digest} from '../core.mjs';
import {handles,subtitles,relink} from '../timeline.mjs';
import {validateTimeline,otio,fcpxml,premiere} from '../interchange.mjs';
import {toolsFor} from '../bridge.mjs';

function fixture(){
 const clip=(id,at,frames,ext='mov')=>({name:'Cena & ação',id,file:id+'.'+ext,at,frames,length:frames+20,inPoint:10});
 return {schema:'lume.timeline.1',format:'all',name:'Vídeo "um" & dois',width:1080,height:1920,fps:25,frames:50,
  tracks:[
   {kind:'Video',name:'V1',lane:0,clips:[clip('intro',0,25),clip('end',25,25)]},
   {kind:'Video',name:'V2',lane:1,clips:[clip('cutaway',25,15)]},
   {kind:'Audio',name:'A1',lane:-1,clips:[clip('speech',0,50,'wav')]},
   {kind:'Audio',name:'A2',lane:-2,clips:[clip('music',0,50,'wav')]}
  ],markers:[{frame:31,text:'<Câmara> & cor'}]};
}
test('portable OTIO uses relative paths and gaps, linked copies use escaped URLs',()=>{
 const t=fixture();validateTimeline(t);
 const doc=otio(t,null);
 const [gap,shot,tail]=doc.tracks.children[1].children;
 assert.equal(gap.source_range.duration.value,25);
 assert.equal(tail.source_range.duration.value,10);
 assert.equal(shot.source_range.start_time.value,10);
 assert.equal(shot.media_references.DEFAULT_MEDIA.target_url,'media/cutaway.mov');
 assert.equal(doc.tracks.markers[0].marked_range.start_time.value,31);
 assert.match(JSON.stringify(otio(t,path.resolve('Luz & som'))),/file:.*Luz%20/);
});
test('XML imports keep separate tracks, clip-local offsets, handles, markers and Unicode',()=>{
 const t=fixture(),folder=path.resolve('filme');
 const f=fcpxml(t,folder),p=premiere(t,folder);
 assert.equal((p.match(/<clipitem /g)||[]).length,5);
 assert.equal((f.match(/<asset-clip /g)||[]).length,5);
 assert.match(p,/<start>25<\/start><end>40<\/end><in>10<\/in><out>25<\/out>/);
 assert.match(f,/lane="1"[^>]*offset="10\/25s"/);
 assert.match(f,/<marker start="16\/25s"/);
 for(const text of [f,p]){assert.ok(text.includes('&lt;Câmara&gt; &amp; cor'));assert.ok(text.includes('Cena &amp; ação'))}
});
test('timeline rejects overlap, reference errors and invalid rates',()=>{
 for(const change of [t=>t.fps=0,t=>t.tracks[0].clips[1].at=24,t=>t.tracks[0].clips[0].file='../take.mov',t=>t.tracks[1].clips[0].inPoint=34,t=>t.markers[0].frame=50]){
  const t=fixture();change(t);assert.throws(()=>validateTimeline(t));
 }
});
test('handles are limited to available media and captions use the output clock',()=>{
 assert.deepEqual(handles(.2,25,1.4,25,25),{seek:0,inPoint:5,length:35});
 assert.deepEqual(handles(.2,25,1.4,25,0),{seek:.2,inPoint:0,length:25});
 const text=subtitles([{frame:25,frames:25,start:7,words:[{text:'Olá.',start:7.2,end:8.2}]}],25);
 assert.equal(text,'1\n00:00:01,200 --> 00:00:02,000\nOlá.\n');
});
test('relink writes new names, verifies the copied media and preserves existing files',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-transfer-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const meta=fixture();
 for(const tr of meta.tracks)for(const c of tr.clips){
  const file=path.join(root,'media',c.file);write(file,c.id);c.sha256=digest(file);
 }
 write(path.join(root,'timeline.json'),meta);write(path.join(root,'Nooncut.xml'),'previous');
 const r=relink(root);
 assert.equal(r.files.length,3);
 assert.equal(fs.readFileSync(path.join(root,'Nooncut.xml'),'utf8'),'previous');
 assert.ok(r.files.every(name=>fs.existsSync(path.join(root,name))));
 write(path.join(root,'media','intro.mov'),'changed');
 assert.throws(()=>relink(root),/alterado/);
});
test('MCP permits timeline only in the write-enabled session',()=>{
 assert.equal(toolsFor(false).some(t=>t.name==='nooncut_timeline'),false);
 const tool=toolsFor(true).find(t=>t.name==='nooncut_timeline');
 assert.deepEqual(tool.inputSchema.required,['revision','format']);
 assert.equal(tool.annotations.readOnlyHint,false);
});
