import test from 'node:test';
import assert from 'node:assert/strict';
import {assColor,assTime,escapeAss,buildAss,assFilter} from '../ass.mjs';
import {needsBrowserOverlay} from '../motion.mjs';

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
