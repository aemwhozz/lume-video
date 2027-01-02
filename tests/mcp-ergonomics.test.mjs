import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {bridge} from '../bridge.mjs';
import {createCollection,inventory} from '../inbox.mjs';
import {write,defaults} from '../core.mjs';

async function initBridge(dispatch){
 await dispatch({jsonrpc:'2.0',id:1,method:'initialize',params:{}});
 await dispatch({jsonrpc:'2.0',method:'notifications/initialized'});
}

test('collection MCP accepts native JSON object plan and supports multiple concurrent preview tokens',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-mcp-erg-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const root=createCollection(dir,'Demo');
 const id='m111111111111';
 fs.writeFileSync(path.join(root,'media',id+'.png'),Buffer.from([0x89,0x50,0x4e,0x47]));
 write(path.join(root,'index',id+'.json'),{id,kind:'image',name:'slide.png',ext:'png',sha:'0'.repeat(64),bytes:4,added:new Date().toISOString(),duration:null,hasAudio:false,width:1080,height:1920});
 const inv=inventory(root);
 const dispatch=bridge(root,true,{shareText:true});
 await initBridge(dispatch);
 const toolsRes=await dispatch({jsonrpc:'2.0',id:2,method:'tools/list'});
 const names=toolsRes.result.tools.map(x=>x.name);
 assert.ok(names.includes('nooncut_listen'));
 assert.ok(names.includes('nooncut_clip'));

 const planA={project:inv.id,revision:inv.revision,target:'instagram-reels',shots:[{source:id,seconds:2}]};
 const planB={project:inv.id,revision:inv.revision,target:'instagram-reels',shots:[{source:id,seconds:3}]};
 const p1=await dispatch({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'nooncut_inbox_preview',arguments:{plan:planA}}});
 const p2=await dispatch({jsonrpc:'2.0',id:4,method:'tools/call',params:{name:'nooncut_inbox_preview',arguments:{plan:planB}}});
 assert.equal(p1.result.isError,undefined);
 assert.equal(p2.result.isError,undefined);
 const d1=JSON.parse(p1.result.content[0].text);
 const d2=JSON.parse(p2.result.content[0].text);
 assert.ok(d1.changeToken&&d2.changeToken&&d1.changeToken!==d2.changeToken);
});

test('project MCP exposes nooncut_formats, nooncut_moments, and nooncut_clip',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-mcp-proj-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 for(const sub of ['raw','edit','references','B-roll','cache','exports','history'])fs.mkdirSync(path.join(dir,sub),{recursive:true});
 fs.writeFileSync(path.join(dir,'raw','source.mp4'),'fake');
 write(path.join(dir,'project.json'),{lume:1,name:'Test',source:'source.mp4',sha:'0'.repeat(64),duration:10,sound:true,width:1080,height:1920,fps:30,lang:'en',model:'base'});
 write(path.join(dir,'edit','transcript.json'),{language:'en',method:'import',words:[]});
 write(path.join(dir,'edit','suggestions.json'),{clips:[],issues:[]});
 write(path.join(dir,'edit','cuts.json'),{revision:1,clips:[{id:'b00001',start:0,end:5}],designs:{},style:defaults,notes:[],approvals:{}});
 const dispatch=bridge(dir,true,{shareText:true});
 await initBridge(dispatch);
 const toolsRes=await dispatch({jsonrpc:'2.0',id:2,method:'tools/list'});
 const names=toolsRes.result.tools.map(x=>x.name);
 assert.ok(names.includes('nooncut_formats'));
 assert.ok(names.includes('nooncut_moments'));
 assert.ok(names.includes('nooncut_clip'));
 const fmtRes=await dispatch({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'nooncut_formats',arguments:{}}});
 assert.equal(fmtRes.result.isError,undefined);
 assert.ok(JSON.parse(fmtRes.result.content[0].text).some(f=>f.id==='instagram-reels'));
});
