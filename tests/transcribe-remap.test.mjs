import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,py,write} from '../core.mjs';
import {remapTranscript} from '../inbox.mjs';

test('remapTranscript slices and shifts cached word timings across multi-clip assembly',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-remap-'));
 try{
  fs.mkdirSync(path.join(root,'cache'),{recursive:true});
  write(path.join(root,'cache','m111111111111.words.json'),{
   language:'en',
   words:[
    {text:'Before',start:0.2,end:0.6,probability:0.95},
    {text:'Hello',start:1.1,end:1.5,probability:0.98},
    {text:'world',start:1.6,end:2.2,probability:0.97},
    {text:'after',start:3.5,end:4.0,probability:0.96}
   ]
  });
  write(path.join(root,'cache','m222222222222.words.json'),{
   language:'en',
   words:[
    {text:'Second',start:0.1,end:0.5,probability:0.99},
    {text:'clip',start:0.6,end:1.1,probability:0.94}
   ]
  });
  const steps=[
   {id:'s0001',source:'m111111111111',start:1.0,frames:60,audio:'m111111111111',audioStart:1.0}, // 2.0s at out 0.0..2.0
   {id:'s0002',source:'m111111111111',start:0.0,frames:30,audio:null,audioStart:0.0},             // 1.0s muted at out 2.0..3.0
   {id:'s0003',source:'m222222222222',start:0.0,frames:45,audio:'m222222222222',audioStart:0.0}  // 1.5s at out 3.0..4.5
  ];
  const res=remapTranscript(steps,root,30);
  assert.ok(res,'should remap when all spoken shots have cached transcripts');
  assert.equal(res.language,'en');
  assert.deepEqual(res.words.map(w=>w.text),['Hello','world','Second','clip']);
  assert.equal(res.words[0].start,0.1);
  assert.equal(res.words[0].end,0.5);
  assert.equal(res.words[2].start,3.1);
  assert.equal(res.words[2].end,3.5);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});

test('remapTranscript returns null when any spoken shot lacks a cached transcript',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-remap-miss-'));
 try{
  fs.mkdirSync(path.join(root,'cache'),{recursive:true});
  const steps=[{id:'s0001',source:'m111111111111',start:0,frames:60,audio:'m111111111111',audioStart:0}];
  assert.equal(remapTranscript(steps,root,30),null);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});

test('transcribe.py exposes fast defaults (beam=1, vad=True, auto device, dynamic threads)',{skip:!fs.existsSync(py)},()=>{
 const r=spawnSync(py,[path.join(app,'transcribe.py'),'--print-config'],{encoding:'utf8',windowsHide:true});
 assert.equal(r.status,0,r.stderr);
 const cfg=JSON.parse(r.stdout);
 assert.equal(cfg.beam_size,1);
 assert.equal(cfg.vad_filter,true);
 assert.ok(cfg.cpu_threads>=4&&cfg.cpu_threads<=8,'cpu_threads should scale with host cores');
 assert.ok(['cpu','cuda'].includes(cfg.device));
});
