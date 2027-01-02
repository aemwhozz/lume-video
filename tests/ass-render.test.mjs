import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,ff} from '../core.mjs';
import {assColor,assTime,escapeAss,buildAss,assFilter} from '../ass.mjs';
import {needsBrowserOverlay} from '../motion.mjs';

const hasAss=/ ass /.test(spawnSync(ff,['-hide_banner','-filters'],{encoding:'utf8',windowsHide:true}).stdout||'');

test('assColor converts hex and alpha to ASS &HAABBGGRR format',()=>{
 assert.equal(assColor('#f2f0eb',1),'&H00EBF0F2');
 assert.equal(assColor('#121212',0.92),'&H14121212');
 assert.equal(assColor('#ff0000',0),'&HFF0000FF');
});

test('assTime formats milliseconds as H:MM:SS.CC',()=>{
 assert.equal(assTime(0),'0:00:00.00');
 assert.equal(assTime(1250),'0:00:01.25');
 assert.equal(assTime(65430),'0:01:05.43');
});

test('escapeAss protects braces, backslashes and newlines',()=>{
 assert.equal(escapeAss('Hello {world}\\nline'),String.raw`Hello \{world\}\\nline`);
 assert.equal(escapeAss('Line 1\nLine 2'),String.raw`Line 1\NLine 2`);
});

test('buildAss produces valid ASS v4+ script respecting safe margins and captions',()=>{
 const ass=buildAss({
  w:1080,h:1920,
  s:{ink:'#f2f0eb',paper:'#121212',accent:'#b7b6b2',captionFont:'Hanken Grotesk'},
  box:{left:9,right:15,top:16,bottom:37},
  captions:[
   {text:'First spoken phrase',startMs:100,endMs:1400,size:44},
   {text:'Second {special} line',startMs:1500,endMs:2800,size:42}
  ]
 });
 assert.match(ass,/PlayResX: 1080/);
 assert.match(ass,/PlayResY: 1920/);
 assert.match(ass,/Style: Cap,Hanken Grotesk,44,&H00EBF0F2/);
 assert.match(ass,/Dialogue: 0,0:00:00\.10,0:00:01\.40,Cap,,0,0,0,,\{\\fs44\}First spoken phrase/);
 assert.match(ass,/Second \\\{special\\\} line/);
});

test('caption boxes render as one even rectangle, with no darker stripes between words or lines',{skip:!hasAss},t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-box-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const say=text=>text.split(' ').map((word,i)=>({text:word,startMs:i*200,endMs:i*200+160}));
 const texts={one:'Words light up as you speak',two:'The words light up as you speak and the box stays one calm piece over two lines'};
 for(const [w,h,size] of [[960,200,46],[540,960,40]])for(const captionStyle of ['classic','karaoke','pill'])for(const [lines,text] of Object.entries(texts)){
  const name=`${w}x${h} ${captionStyle} ${lines}`,file=path.join(dir,'cap.ass');
  fs.writeFileSync(file,buildAss({w,h,s:{ink:'#f4ead6',accent:'#ffcf3f',paper:'#121212',captionFont:'Hanken Grotesk',captionStyle},captions:[{text,words:say(text),startMs:0,endMs:9000,size}]}));
  const r=spawnSync(ff,['-v','error','-f','lavfi','-i',`color=white:s=${w}x${h}:r=25`,'-vf',assFilter(file,path.join(app,'typefaces')),'-frames:v','1','-pix_fmt','gray','-f','rawvideo','-'],{windowsHide:true,maxBuffer:1e7});
  assert.equal(r.status,0,name+': '+r.stderr);
  const at=(x,y)=>r.stdout[y*w+x],bg=at(0,0);
  let x0=w,x1=0,y0=h,y1=0,darkest=255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=at(x,y);if(bg-v<8)continue;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);darkest=Math.min(darkest,v)}
  assert.ok(x1>x0&&y1>y0,name+': no box drawn');
  const corners=[at(x0+3,y0+3),at(x1-3,y0+3),at(x0+3,y1-3),at(x1-3,y1-3)];
  for(const c of corners)assert.ok(Math.abs(c-corners[0])<=2,`${name}: not one rectangle, corners ${corners}`);
  assert.ok(corners[0]>20,name+': the box lost its translucency');
  assert.ok(corners[0]-darkest<=2,`${name}: stripe of ${darkest} inside a box of ${corners[0]}`);
 }
});

test('assFilter escapes Windows drive letters and backslashes for FFmpeg',()=>{
 const f=assFilter('C:\\Users\\test\\cap.ass','C:\\Fonts Dir');
 assert.ok(f.includes("filename='C\\:/Users/test/cap.ass'"),'got: '+f);
 assert.ok(f.includes("fontsdir='C\\:/Fonts Dir'"),'got: '+f);
});

test('needsBrowserOverlay skips browser for caption-only beats and enables for title/label/logo',()=>{
 assert.equal(needsBrowserOverlay({title:'',label:'',logo:null,captions:[{text:'Hi',startMs:0,endMs:500}]}),false);
 assert.equal(needsBrowserOverlay({title:'Intro',label:'',logo:null,captions:[]}),true);
 assert.equal(needsBrowserOverlay({title:'',label:'01',logo:null,captions:[]}),true);
 assert.equal(needsBrowserOverlay({title:'',label:'',logo:'data:image/png;base64,AA==',captions:[]}),true);
});
