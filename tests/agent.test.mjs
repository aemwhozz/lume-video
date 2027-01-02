import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {write,read,open,defaults,app,still,board,paths} from '../core.mjs';
import {apply,inspect,hooks,guide,topics} from '../agent.mjs';
import {bridge} from '../bridge.mjs';
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-agent-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const p=paths(root);
 for(const folder of ['raw','edit','references','history','cache','B-roll','exports'])fs.mkdirSync(p.f(folder));
 write(p.cfg,{lume:1,width:1080,height:1920,fps:30,source:'source.mp4',duration:8});
 write(p.trans,{words:[{id:'w1',start:.12,end:.42,text:'Câmara'},{id:'w2',start:1,end:1.38,text:'nova'},{id:'w3',start:5,end:5.4,text:'Câmara'}]});
 write(p.f('edit','suggestions.json'),{issues:[]});
 write(p.editPath,{revision:1,style:defaults,clips:[{id:'a',start:0,end:2},{id:'b',start:5,end:6}],designs:{},notes:[],approvals:{}});
 const project=open(root);
 for(const clip of board(project))write(p.f('cache',still(clip)),'synthetic');
 return project;
}
test('guide discovery and opening candidates use actual retained words',t=>{
 const p=fixture(t);
 const list=hooks(p);
 assert.equal(list.candidates[0].text,'Câmara nova');
 assert.equal(list.candidates[0].fromWord,'w1');
 assert.equal(list.candidates[0].start,.12);
 for(const topic of topics)assert.ok(guide(topic).length>500);
 assert.throws(()=>guide('../anything'));
});
test('inspect, reversible dry run, unique anchors, rollback on malformed batch',t=>{
 const p=fixture(t),prior=read(p.editPath);
 assert.equal(inspect(p,{query:'camara nova'}).shots[0].id,'a');
 const spec={revision:1,operations:[{op:'set',anchor:'nova',fields:{title:'Lente',grade:'warm'}},{op:'mix',fields:{voice:'clean',lufs:-16}}]};
 assert.equal(apply(p,spec).changed[0].fields.title,'Lente');
 assert.throws(()=>apply(p,{...spec,operations:[...spec.operations,{op:'remove',anchor:'Câmara'}]},false),/ambiguous/i);
 for(const fields of [{brightness:.55},{grade:'nope'},{fade:false},{asset:'../bad.mp4'}])assert.throws(()=>apply(p,{revision:1,operations:[{op:'set',id:'a',fields}]}));
 assert.deepEqual(read(p.editPath),prior);
 assert.equal(apply(p,spec,false).revision,2);
 assert.throws(()=>apply(open(p.root),spec,false),/stale revision/i);
 assert.deepEqual(read(p.f('history','00001.json')),prior);
 assert.equal(open(p.root).edit.mix.voice,'clean');
});
test('split keeps word times, correct+note scope, no approvals in edit operations',t=>{
 const p=fixture(t);
 const r=apply(p,{revision:1,operations:[{op:'split',id:'a',at:.8,newId:'tail'},{op:'correct',word:'w2',text:'leve'},{op:'note',id:'tail',at:1,text:'Conferir som'},{op:'remove',id:'b'}]});
 assert.equal(r.notes,1);assert.equal(r.removed[0].id,'b');assert.equal(r.changed[1].line,'leve');
 assert.throws(()=>apply(p,{revision:1,operations:[{op:'approve',stage:'final'}]}));
 assert.throws(()=>apply(p,{revision:1,operations:[{op:'trim',id:'a',end:5.5}]}));
});
async function connect(p,write=false){
 const dispatch=bridge(p.root,write);
 let id=0;
 const call=(method,params={})=>dispatch({id:id++,jsonrpc:'2.0',method,params});
 assert.ok((await call('initialize')).result.capabilities.tools);
 await dispatch({jsonrpc:'2.0',method:'notifications/initialized'});
 return {list:(await call('tools/list')).result.tools.map(x=>x.name),tool:async(name,args)=>(await call('tools/call',{name,arguments:args})).result};
}
test('MCP editorial tools return specific direction and leave the edit untouched',async t=>{
 const p=fixture(t),client=await connect(p);
 const ask=async (name,args)=>JSON.parse((await client.tool(name,args)).content[0].text);
 assert.ok((await ask('nooncut_fonts',{text:'שָׁלוֹם',lang:'he'})).families.includes('Noto Sans Hebrew'));
 assert.ok((await ask('nooncut_motion',{})).blends.includes('difference'));
 assert.equal((await ask('nooncut_profiles',{profile:'music'})).pairs.length,3);
 assert.equal((await ask('nooncut_copy',{text:'Cura garantida',profile:'health'})).pass,false);
 const spec={revision:1,operations:[{op:'set',id:'a',fields:{title:'A solução definitiva'}}]};
 assert.equal(apply(p,spec,true).copy.pass,false);
 assert.equal(open(p.root).edit.revision,1);
});
test('MCP session restricts writes and requires exact preview, one revision, human approval outside MCP',async t=>{
 const p=fixture(t),readonly=await connect(p);
 assert.ok(!readonly.list.includes('nooncut_apply'));assert.equal((await readonly.tool('nooncut_apply',{})).isError,true);
 const rw=await connect(p,true);
 assert.ok(!rw.list.includes('nooncut_approve'));
 const spec={revision:1,operations:[{op:'set',id:'a',fields:{title:'Ótica'}}]};
 const result=await rw.tool('nooncut_preview',spec),{changeToken}=JSON.parse(result.content[0].text);
 assert.ok(changeToken);
 const diff=structuredClone(spec);diff.operations[0].fields.title='Outra';
 assert.ok((await rw.tool('nooncut_apply',{...diff,changeToken})).isError);
 assert.equal(open(p.root).edit.revision,1);
 assert.equal((await rw.tool('nooncut_apply',{...spec,changeToken})).isError,undefined);
 assert.ok((await rw.tool('nooncut_apply',{...spec,changeToken})).isError);
 assert.equal(open(p.root).edit.designs.a.title,'Ótica');
});
test('CLI stdin and JSON errors, blocked dry-run approval and stdio transport',t=>{
 const p=fixture(t);
 const cli=(args,input='')=>spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),...args],{encoding:'utf8',input,windowsHide:true});
 const spec={revision:1,operations:[{op:'set',id:'b',fields:{effect:'mono'}}]};
 assert.equal(JSON.parse(cli(['apply',p.root,'-','--dry-run','--json'],JSON.stringify(spec)).stdout).data.changed[0].id,'b');
 assert.equal(JSON.parse(cli(['approve',p.root,'cut','--revision','1','--dry-run','--json']).stdout).ok,false);
 assert.equal(open(p.root).edit.revision,1);
 const config=JSON.parse(cli(['connect',p.root]).stdout).mcpServers['nooncut'];
 assert.equal(config.command,process.execPath);
 assert.deepEqual(config.args.slice(1),['mcp',p.root]);
 const stream=[{id:1,method:'initialize'},{method:'notifications/initialized'},{id:2,method:'tools/list'},{id:3,method:'tools/call',params:{name:'nooncut_inspect',arguments:{}}}].map(r=>JSON.stringify({jsonrpc:'2.0',...r})).join('\n')+'\n';
 const r=cli(['mcp',p.root],stream);
 const lines=r.stdout.trim().split('\n').map(s=>JSON.parse(s));
 assert.equal(lines.length,3);assert.equal(JSON.parse(lines[2].result.content[0].text).revision,1);
});
