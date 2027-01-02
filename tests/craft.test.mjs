import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,defaults,ff,fingerprints,init,media,open,sharpenPreview,video,transitions} from '../core.mjs';
import {craft,guide,inspect,apply,contract} from '../agent.mjs';
import {projectReply,toolsFor} from '../bridge.mjs';
import {directionPrompt} from '../creative.mjs';
import {tracks,sounds,addSound,bringSound,matchSounds,checkSounds,soundRequest} from '../sounds.mjs';
import {interview} from '../brief.mjs';

const shots=(n,more={})=>Array.from({length:n},(_,i)=>({id:'s'+i,start:i*3,end:i*3+3,...more}));
const film=(edit={},more={})=>({words:[],cfg:{width:1080,height:1920},...more,edit:{style:defaults,...edit}});
const codes=(p,all)=>craft(p,all).map(x=>x.code);

test('craft prompts name what was measured and stay quiet on a considered film',()=>{
 const track={audioTracks:[{id:'a',cue:'The cup lands'}]};
 assert.deepEqual(codes(film(track),shots(4)),[]);
 assert.deepEqual(codes(film(),shots(4)),['NO_DESIGNED_SOUND']);
 assert.deepEqual(codes(film({audioTracks:[{id:'a'},{id:'song',duck:true}]}),shots(4)),['SOUND_WITHOUT_CAUSE']);
 assert.ok(codes(film(track),shots(3,{title:'T',placement:'left',motion:'rise'})).includes('SIDE_BY_SIDE'));
 assert.ok(codes(film(track),shots(3,{title:'T',placement:'center',motion:'rise'})).includes('SAME_LAYOUT'));
 assert.ok(codes(film(track),shots(4,{transition:'fade'})).includes('SAME_JOIN'));
 const spoken=film({style:{...defaults,captions:false}},{words:[{}]});
 assert.deepEqual(codes(spoken,shots(1)),['VOICE_NOT_MIXED','NO_CAPTIONS']);
});

test('every way into Nooncut points to the craft guide, and the guide names real things',()=>{
 const text=guide('craft'),skill=fs.readFileSync(path.join(app,'nooncut','SKILL.md'),'utf8');
 assert.match(skill,/nooncut guide craft/);
 assert.ok(interview({subject:'a bakery',goal:'sell',material:'footage',place:'vertical',type:'auto',look:'auto',sound:'auto',concept:'auto'},'en').guides.includes('craft'));
 assert.match(text,new RegExp((transitions.length-1)+' transitions'));
 assert.match(text,new RegExp(sounds().count+' CC0 recordings'));
 for(const [,name] of text.matchAll(/`nooncut ([a-z]+)/g))assert.ok(name==='guide'||contract.commands[name],'unknown command '+name);
 for(const line of text.split('\n').filter(l=>/^\| .* \|$/.test(l)).slice(1))for(const [,topic] of line.split('|').at(-2).matchAll(/`([^`]+)`/g))assert.ok(guide(topic).length>500,topic);
});

test('the recordings can be found in two languages and every file exists',()=>{
 const all=sounds().sounds;
 for(const s of all){assert.ok(s.what&&s.show&&s.peakAt<s.seconds,s.id);assert.ok(fs.statSync(path.join(app,'examples','sounds',s.id+'.ogg')).size>500)}
 const ids=q=>sounds(q).sounds.map(s=>s.id);
 assert.ok(ids('sea waves').includes('sea-dawn')&&ids('pôr do sol na praia')[0]==='sea-sunset'&&ids('pássaros').includes('birds-day'));
 assert.equal(sounds('helicopter').count,0);
 const files=JSON.parse(fs.readFileSync(path.join(app,'release.json'),'utf8')).files;
 assert.ok(files.includes('examples')&&files.includes('sounds.mjs'),'installed copies have the recordings');
});

test('music points to recorded tracks with a free licence, never to a song made in code',()=>{
 const run=spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),'tracks','happy','funk & soul','--json'],{encoding:'utf8',windowsHide:true});
 assert.equal(run.status,0,run.stderr);const r=JSON.parse(run.stdout).data;
 const asked=r.search.slice(0,-1).map(x=>new URL(x.url).searchParams);assert.deepEqual(asked.map(x=>x.get('quicksearch')),['happy','funk','soul']);assert.ok(asked.every(x=>x.get('music-filter-public-domain')==='1'));
 for(const x of [...r.search,...r.artists])assert.equal(new URL(x.url).protocol,'https:');
 assert.throws(()=>tracks('x'.repeat(81)));assert.equal(tracks().search.length,2);
 assert.ok(toolsFor(false).some(x=>x.name==='nooncut_tracks'));
 assert.match(directionPrompt({sound:'original'}),/nooncut tracks/);
 for(const topic of ['direction','sound','soundscape','creative','craft'])assert.match(guide(topic),/nooncut tracks/,topic);
});

test('a recording goes from search to timeline, and private sessions keep the prompts',{skip:!fs.existsSync(ff)},t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-craft-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const src=path.join(dir,'in.mp4'),root=path.join(dir,'film');
 video(['-f','lavfi','-i','color=red:s=640x360:r=30:d=7','-pix_fmt','yuv420p',src]);init(root,src,{fps:30,size:'640x360'});
 assert.deepEqual(inspect(open(root)).craft.map(x=>x.code),['NO_DESIGNED_SOUND']);
 const run=spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),'sounds','add',root,'bell','--json'],{encoding:'utf8',windowsHide:true});
 assert.equal(run.status,0,run.stderr);
 const made=addSound(open(root),'bell');assert.equal(made.asset,'bell.ogg');
 assert.throws(()=>addSound(open(root),'../bell'));assert.throws(()=>addSound(open(root),'constructor'));
 apply(open(root),{revision:open(root).edit.revision,operations:[{op:'audio',id:'bell',asset:made.asset,at:2-made.peakAt,cue:'The bell swings'}]},false);
 const now=inspect(open(root));assert.deepEqual(now.craft,[]);
 assert.deepEqual(projectReply('nooncut_inspect',now,false).craft,[]);
 const names=w=>toolsFor(w).map(x=>x.name);
 assert.ok(names(false).includes('nooncut_sounds')&&!names(false).includes('nooncut_sound_add')&&names(true).includes('nooncut_sound_add'));
});

test('a sound is matched to what is seen, and a request never borrows a near word',()=>{
 const p={cfg:{sound:false}},m=matchSounds(p,[{at:1,see:'A knife cuts a lemon on a wooden board',seconds:.4},{see:'a helicopter lands on a roof',seconds:4},{see:'Uma coruja pousada num ramo à noite'}]);
 assert.equal(m.footageHasSound,false);assert.match(m.moments[0].candidates[0].id,/^knife-/);assert.equal(m.moments[0].at,1);
 assert.deepEqual(m.moments[1].candidates,[]);assert.match(m.moments[1].request.prompt,/helicopter lands on a roof.*No music, no voice/);
 assert.equal(m.moments[2].candidates[0].id,'owl');
 assert.match(soundRequest('rain on a window',6).prompt,/^Continuous/);assert.equal(soundRequest('a click',.1).seconds,.5);
 for(const bad of [[],[{see:'x'}],[{see:'a bell',path:'C:/x'}],[{at:-1,see:'a bell'}],'bell'])assert.throws(()=>matchSounds(p,bad));
});

test('a generated sound is trimmed, levelled and shown beside its picture',{skip:!fs.existsSync(ff)},t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-sound-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const src=path.join(dir,'in.mp4'),root=path.join(dir,'film'),made=path.join(dir,'Made by a Model.wav'),quiet=path.join(dir,'quiet.wav');
 video(['-f','lavfi','-i','testsrc2=s=640x360:r=30:d=4','-pix_fmt','yuv420p',src]);init(root,src,{fps:30,size:'640x360'});
 // Half a second of silence, then a quiet hit that decays.
 video(['-f','lavfi','-i','aevalsrc=if(gte(t\\,0.5)\\,0.05*sin(2*PI*700*t)*exp(-12*(t-0.5))\\,0):s=48000:d=1.5',made]);video(['-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t',1,quiet]);
 const b=bringSound(open(root),made);assert.equal(b.asset,'made-by-a-model.wav');assert.ok(b.peakAt<.06&&b.seconds>.8&&b.seconds<1.1,JSON.stringify(b));
 assert.equal(bringSound(open(root),made,{name:'../Limão'}).asset,'limao.wav');assert.equal(bringSound(open(root),made,{name:'limão'}).asset,'limao-2.wav');
 assert.throws(()=>bringSound(open(root),quiet),/silent/);assert.throws(()=>bringSound(open(root),src),/no sound/);assert.throws(()=>bringSound(open(root),path.join(dir,'none.wav')));
 const put=o=>apply(open(root),{revision:open(root).edit.revision,operations:[{op:'audio',id:'hit',...o}]},false),board=()=>fingerprints(open(root)).board;
 put({asset:b.asset,at:2-b.peakAt});const before=board();
 assert.deepEqual(inspect(open(root)).craft.map(x=>x.code),['SOUND_WITHOUT_CAUSE']);
 put({cue:'The square lands'});assert.equal(open(root).edit.audioTracks[0].cue,'The square lands');assert.equal(board(),before,'a cue does not undo an approval');
 assert.throws(()=>put({cue:'x'.repeat(201)}));
 const seen=checkSounds(open(root));assert.equal(seen.count,1);assert.ok(Math.abs(seen.sounds[0].loudestAt-2)<.01);assert.equal(seen.sounds[0].cue,'The square lands');assert.ok(fs.statSync(seen.file).size>1000);
 const shared=projectReply('nooncut_sound_check',seen,false);assert.equal(shared.file,undefined);assert.equal(shared.sounds[0].cue,undefined);
 put({cue:''});assert.equal(open(root).edit.audioTracks[0].cue,undefined);
 const names=(...a)=>toolsFor(...a).map(x=>x.name);assert.ok(names(false).includes('nooncut_sound_match')&&names(false,{shareMedia:true}).includes('nooncut_sound_check')&&!names(false,{shareText:true}).includes('nooncut_sound_check'));
});

test('a blocky editor copy from an older version is redrawn once',{skip:!fs.existsSync(ff)},t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-copy-'));t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const raw=path.join(folder,'raw.mp4'),dir=path.join(folder,'film');video(['-f','lavfi','-i','testsrc2=s=640x360:r=30:d=1','-pix_fmt','yuv420p',raw]);init(dir,raw,{fps:30,silent:true});
 const copy=path.join(dir,'cache','preview.mp4'),old=path.join(folder,'old.mp4'),made=()=>media(copy).streams[0].tags?.encoder||'';
 assert.equal(sharpenPreview(open(dir)),false,'a fresh copy is left alone');
 video(['-i',copy,'-c','copy','-metadata:s:v','encoder=Lavc h264_mf',old]);fs.copyFileSync(old,copy);assert.match(made(),/h264_mf/);
 assert.equal(sharpenPreview(open(dir)),true);assert.doesNotMatch(made(),/h264_mf/);
 assert.deepEqual(fs.readdirSync(path.join(dir,'cache')).filter(f=>/^preview-/.test(f)),[]);
});
