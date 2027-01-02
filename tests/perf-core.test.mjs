import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ff,probe,rt,video,fastDigest,digest,mapPool,runAsync} from '../core.mjs';
import {detectEncoder,videoCodecArgs} from '../hwaccel.mjs';
import {excerpt} from '../excerpt.mjs';

test('mapPool preserves order and bounds concurrency',async()=>{
 let active=0,maxActive=0;
 const out=await mapPool([1,2,3,4,5,6],2,async(n)=>{
  active++;maxActive=Math.max(maxActive,active);
  await new Promise(r=>setTimeout(r,15));
  active--;
  return n*10;
 });
 assert.deepEqual(out,[10,20,30,40,50,60]);
 assert.ok(maxActive<=2,'concurrency exceeded limit: '+maxActive);
 assert.equal(maxActive,2,'should actually run concurrently');
});

test('fastDigest matches digest and invalidates when file changes',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-digest-'));
 const file=path.join(dir,'sample.bin');
 try{
  fs.writeFileSync(file,'hello-v1');
  const h1=fastDigest(file);
  assert.equal(h1,digest(file));
  assert.equal(fastDigest(file),h1);
  fs.writeFileSync(file,'hello-v2-longer');
  const h2=fastDigest(file);
  assert.notEqual(h2,h1);
  assert.equal(h2,digest(file));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('runAsync executes commands without blocking',async()=>{
 const out=await runAsync(process.execPath,['-e','console.log("ok-async")']);
 assert.equal(out.trim(),'ok-async');
});

test('detectEncoder probes and returns a verified H.264 encoder with codec args',{skip:!fs.existsSync(ff)||!fs.existsSync(probe)},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-hw-'));
 try{
  const info=detectEncoder(ff,probe,dir);
  assert.ok(['h264_nvenc','h264_amf','h264_mf','h264_videotoolbox','libx264'].includes(info.encoder),'unexpected encoder: '+info.encoder);
  const args=videoCodecArgs('rough',{encoder:info.encoder});
  assert.ok(args.includes('-c:v'));
  assert.ok(fs.existsSync(path.join(dir,'hwaccel.json')),'should cache probe result');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('excerpt --fast performs rapid stream-copy cut',{skip:!fs.existsSync(ff)||!fs.existsSync(probe)},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-fastclip-'));
 const src=path.join(dir,'in.mp4'),out=path.join(dir,'out.mp4');
 try{
  video(['-f','lavfi','-i','testsrc2=s=320x180:d=3:r=30','-f','lavfi','-i','sine=f=440:r=48000:d=3','-c:v','libx264','-g','15','-pix_fmt','yuv420p','-c:a','aac',src]);
  const res=excerpt(src,{start:0.5,end:2.0,output:out,fast:true});
  assert.ok(fs.existsSync(out));
  assert.ok(res.frames>0&&res.seconds>0.5);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
