import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {app,video,init,open,update,approve,restore,versions,board,still,write,read} from '../core.mjs';
import {render} from '../render.mjs';
import {serve} from '../server.mjs';
import {desk} from '../desk.mjs';
import {tidy,clean,space,working,inUse} from '../tidy.mjs';
import {projects,findProject,rename,archive,duplicate,remove,remember} from '../projects.mjs';

const folder=t=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-projects-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:5}));return dir};
function film(root,name='film',seconds=4){
 const raw=path.join(root,name+'.mp4');
 video(['-f','lavfi','-i','testsrc2=s=320x240:r=30:d='+seconds,'-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t',seconds,'-shortest','-pix_fmt','yuv420p','-c:v','libx264','-c:a','aac',raw]);
 return init(path.join(root,name),raw,{fps:30,size:'320x240',silent:true});
}
const names=p=>fs.readdirSync(p.f('cache'));
const title=(p,text)=>update(p,{revision:p.edit.revision,designs:{[p.edit.clips[0].id]:{title:text}}});

test('the cache keeps what the next export needs and lets go of the rest',async t=>{
 let p=film(folder(t));
 const shots=()=>names(p).filter(n=>/^[a-f0-9]{24}$/.test(n)),old=()=>names(p).filter(n=>/^review-.*mp4$/.test(n));
 const split=p.edit.clips[0];
 p=update(p,{revision:p.edit.revision,clips:[{...split,id:'a',start:0,end:2},{...split,id:'b',start:2,end:4}]});
 const own=p.f('cache','something-of-mine.txt');fs.writeFileSync(own,'keep');
 for(const gain of [-1,-2,-3]){
  p=update(p,{revision:p.edit.revision,designs:{a:{gainDb:gain}}});p=approve(p,'all',p.edit.revision);
  const qa=await render(p);p=open(p.root);
  assert.equal(qa.reused,gain===-1?0:1,'the shot that stayed the same is not rendered again');
 }
 assert.equal(shots().length,3,'the shots of this export and of the one before');assert.equal(old().length,1);
 assert.ok(!names(p).some(n=>/^(tr|mt|mix|audio)-|\.txt$/.test(n)&&n!=='something-of-mine.txt'));
 // While another task uses the cache, nothing leaves it.
 const done=working(p);assert.ok(inUse(p));assert.equal(tidy(p,{all:true}).busy,true);assert.throws(()=>clean(p),/working on this project/);done();
 write(p.f('cache','busy-00000000-0000-4000-8000-000000000000.json'),{pid:2**30});assert.equal(inUse(p),false,'a task that died does not block');
 const review=p.f('exports','review-'+p.edit.render.key+'.mp4'),before=fs.readFileSync(review),history=fs.readdirSync(p.f('history')).length;
 const dry=clean(p,{dryRun:true});assert.ok(dry.freed>0);assert.equal(shots().length,3);
 const made=clean(p);assert.equal(made.freed,dry.freed);assert.equal(space(p).spare,0);
 assert.equal(shots().length,2);assert.equal(old().length,0);assert.ok(fs.existsSync(own));assert.deepEqual(fs.readFileSync(review),before);
 assert.equal(fs.readdirSync(p.f('history')).length,history);assert.ok(fs.existsSync(p.f('cache','preview.mp4')));
 assert.ok(board(p).every(b=>fs.existsSync(p.f('cache',still(b)))));
});

test('many shots get their pictures together, each from its own moment',t=>{
 let p=film(folder(t)),c=p.edit.clips[0];
 p=update(p,{revision:p.edit.revision,clips:Array.from({length:8},(_,i)=>({...c,id:'s'+i,start:i/2,end:(i+1)/2}))});
 const files=board(p).map(b=>fs.readFileSync(p.f('cache',still(b))).toString('base64'));
 assert.equal(new Set(files).size,8);
});

test('the history says what changed and who did it, and brings a version back',t=>{
 let p=film(folder(t));
 p=title(p,'Agent title');p=title({...p,by:'person'},'My title');
 let page=versions(p);
 assert.deepEqual(page.items.map(x=>[x.revision,x.by,x.changes[0]?.what]),[[3,'person','titles'],[2,'agent','titles'],[1,null,undefined]]);
 assert.ok(page.items[0].current&&page.items[2].first&&page.more===null&&page.items.every(x=>!Number.isNaN(Date.parse(x.at))));
 page=versions(p,{limit:2});assert.equal(page.more,2);assert.deepEqual(versions(p,{before:page.more}).items.map(x=>x.revision),[1]);
 p=restore(p,2,3);assert.equal(p.edit.revision,4);assert.equal(Object.values(p.edit.designs)[0].title,'Agent title');
 assert.equal(Object.values(read(p.f('history','00003.json')).designs)[0].title,'My title','what came after is still there');
 assert.throws(()=>restore(p,4,4),/not in the history/);assert.throws(()=>restore(p,1,3),/Stale/);
});

test('the history gives the length of the exported film, with overlapping transitions and speed',t=>{
 let p=film(folder(t));const c=p.edit.clips[0];
 p=update(p,{revision:p.edit.revision,clips:[{...c,id:'a',start:0,end:2},{...c,id:'b',start:2,end:4}]});
 p=update(p,{revision:p.edit.revision,designs:{b:{transition:'dissolve',transitionDuration:.5}}});
 p=update(p,{revision:p.edit.revision,designs:{b:{transition:'dissolve',transitionDuration:.5,speed:2}}});
 assert.deepEqual(versions(p).items.map(x=>x.seconds),[2.5,3.5,4,4]);
 assert.equal(projects(path.dirname(p.root)).find(x=>x.root===p.root).seconds,2.5,'the list of films says the same');
});

test('every project is listed, and can be renamed, copied, archived and deleted',async t=>{
 const root=folder(t),library=path.join(root,'library'),store=path.join(root,'known');fs.mkdirSync(library);
 const a=film(library,'first'),far=film(root,'far');remember(far.root,store);remember(far.root,store);
 let list=projects(library,store);
 assert.deepEqual(list.map(f=>f.name).sort(),['far','first']);assert.ok(list.every(f=>f.state==='editing'&&f.picture&&f.space.total>0&&f.seconds===4));
 const before=fs.readFileSync(a.cfg?path.join(a.root,'project.json'):'');
 rename(a.root,'  Autumn film ');assert.equal(projects(library,store).find(f=>f.root===a.root).name,'Autumn film');
 assert.deepEqual(fs.readFileSync(path.join(a.root,'project.json')),before,'a new name never asks for a new render');
 assert.throws(()=>rename(a.root,' '),/90/);
 archive(a.root,true);assert.equal(projects(library,store).find(f=>f.root===a.root).archived,true);archive(a.root,false);
 const copy=await duplicate(a.root,'Second',store);assert.equal(copy,a.root+'-2');
 title(open(copy),'Only here');assert.deepEqual(open(a.root).edit.designs,{});assert.equal(projects(library,store).length,3);
 const sent=[],bin=async dir=>{sent.push(dir);fs.rmSync(dir,{recursive:true})};
 fs.writeFileSync(path.join(copy,'taxes.pdf'),'x');await assert.rejects(remove(copy,bin),/taxes\.pdf/);assert.equal(sent.length,0);fs.rmSync(path.join(copy,'taxes.pdf'));
 await remove(copy,bin);assert.equal(sent.length,1);assert.equal(projects(library,store).length,2);
 // A project that cannot be read is shown as such and hides nobody else.
 fs.writeFileSync(path.join(a.root,'edit','cuts.json'),'{');list=projects(library,store);assert.equal(list.length,2);assert.ok(list.find(f=>f.root===a.root).broken);
 assert.throws(()=>findProject(library,'0'.repeat(24),store),/projeto/);
});

test('the app lists films and opens, renames and restores them over its local address',async t=>{
 const library=folder(t),p=film(library,'first');title(p,'Hello');
 const server=desk(library);await once(server,'listening');t.after(()=>{server.close();server.closeAllConnections()});
 const base=server.localURL,origin=new URL(base).origin,post=(url,body,headers={'X-Lume':'studio'})=>fetch(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 const list=async()=>(await (await fetch(base+'films')).json()).filter(f=>f.root.startsWith(fs.realpathSync(library))||f.root.startsWith(library));
 const [f]=await list();assert.equal(f.name,'first');
 assert.equal((await fetch(base+'film/'+f.id+'/picture')).headers.get('content-type'),'image/jpeg');
 assert.equal((await post(base+'film/'+f.id+'/rename',{name:'Harvest'})).status,200);assert.equal((await list())[0].name,'Harvest');
 assert.equal((await post(base+'film/'+f.id+'/rename',{name:'x'},{})).status,409,'other pages cannot change a project');
 assert.equal((await post(base+'film/'+f.id+'/delete',{})).status,409,'deleting needs the confirmation');
 const went=await fetch(base+'film/'+f.id+'/open',{redirect:'manual'}),url=went.headers.get('location');assert.equal(went.status,302);
 const state=await (await fetch(url+'state')).json();assert.equal(state.cfg.name,'Harvest');
 // A sound that the saved version lost is still served, so that undo is heard at once. Other files are not.
 fs.writeFileSync(p.f('references','bell.wav'),'RIFF');fs.writeFileSync(p.f('references','secret.txt'),'x');
 assert.equal((await fetch(url+'sound/bell.wav')).status,200);assert.notEqual((await fetch(url+'sound/secret.txt')).status,200);
 const past=await (await fetch(url+'history')).json();assert.deepEqual(past.items.map(x=>x.revision),[2,1]);
 const back=await fetch(url+'restore',{method:'POST',headers:{Origin:new URL(url).origin,'Content-Type':'application/json'},body:JSON.stringify({revision:2,to:1})});
 assert.equal(back.status,200);const now=open(p.root);assert.equal(now.edit.revision,3);assert.deepEqual(now.edit.designs,{});assert.equal(now.edit.saved.by,'person');
});
