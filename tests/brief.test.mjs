import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,transitions,run,ff} from '../core.mjs';
import {treatment,startPrompt} from '../creative.mjs';
import {interview,briefText,goals,materials,places,looks,types,concepts,ideas} from '../brief.mjs';
import {synth,sfx,wav,kinds} from '../sfx.mjs';
import {profiles} from '../layouts.mjs';
import {guide} from '../agent.mjs';
import {toolsFor,projectReply} from '../bridge.mjs';

const cli=(args,input)=>spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),...args],{encoding:'utf8',input});
const delegated={subject:'a bakery',goal:'sell',material:'footage',place:'vertical',type:'auto',look:'auto',sound:'auto'};
function shape(step){
 assert.ok(step.questions.length<=3);
 for(const q of step.questions){
  assert.ok(q.header.length<=12&&q.options.length>=2&&q.options.length<=4,q.id);
  for(const o of q.options)assert.ok(o.id&&o.label&&o.description);
  assert.equal(new Set(q.options.map(o=>o.label)).size,q.options.length);
 }
}
test('every route through the guided start ends in a valid film in both languages',()=>{
 const ids=profiles().map(p=>p.id);
 for(const lang of ['en','pt-PT'])for(const goal in goals)for(const material in materials)for(const place in places)for(const look in looks)for(const sound of ['auto','silent','voice']){
  const base={subject:'x',goal,material,place,look,sound,type:'auto'},step=interview(base,lang);
  assert.equal(step.stage,'choose');shape(step);assert.equal(step.ideas.length,3);
  assert.equal(new Set(step.ideas.map(i=>concepts[i.id].family)).size,3);
  const plan=interview({...step.answers,concept:'auto'},lang);
  assert.equal(plan.stage,'ready');shape(plan);assert.deepEqual(treatment(plan.direction),plan.direction);
  assert.ok(ids.includes(plan.target)&&briefText(plan,lang).length<5000);
  assert.equal(plan.beats[0].start,0);assert.equal(plan.beats.at(-1).end,plan.seconds);
  plan.beats.forEach((b,i)=>{assert.ok(b.end>b.start&&transitions.includes(b.transition));if(i)assert.equal(b.start,plan.beats[i-1].end)});
  assert.ok(plan.sfx.every(s=>s.at>=0&&s.hit<plan.seconds&&kinds[s.kind]));
  assert.ok(plan.proof.from>=0&&plan.proof.from+plan.proof.seconds<=plan.seconds);
  if(sound==='silent')assert.equal(plan.sfx.length,0);
 }
});
test('rounds skip what is known, remember what was delegated and recover from a changed answer',()=>{
 const first=interview();shape(first);
 assert.equal(first.open.id,'subject');assert.equal(first.questions.length,3);
 assert.ok(!first.questions.some(q=>q.options.some(o=>o.recommended)),'facts about the person are not recommended');
 assert.deepEqual(interview({subject:'x',target:'youtube',material:'none'}).questions.map(q=>q.id),['goal']);
 const second=interview({subject:'x',goal:'explain',material:'screen',place:'wide'});
 assert.deepEqual(second.questions.map(q=>q.id),['type','look','sound']);
 assert.ok(second.questions.every(q=>q.options[0].recommended&&q.options.filter(o=>o.recommended).length===1));
 const plan=interview({...interview(delegated).answers,concept:'detail'});
 assert.deepEqual(plan.assumed,['type','look','sound']);
 assert.deepEqual(interview(plan.answers).assumed,plan.assumed);
 assert.equal(plan.decisions.look,'human');
 const changed=interview({...delegated,type:'demo',sound:'live',concept:'rhythm',material:'none'});
 assert.ok(changed.questions.some(q=>q.id==='type')&&!changed.answers.type&&!changed.answers.sound);
 for(const bad of [[],null,{extra:1},{goal:'constructor'},{look:'nope'},{seconds:1},{target:'vhs'},{subject:'x'.repeat(301)}])assert.throws(()=>interview(bad));
 assert.throws(()=>briefText(first));
});
test('suggested palettes stay readable and every concept and film type can be reached',()=>{
 const lum=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
 const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)};
 for(const [id,{colors}] of Object.entries(looks)){assert.ok(ratio(colors.ink,colors.paper)>=7,id);assert.ok(ratio(colors.accent,colors.paper)>=3,id)}
 const seen=new Set();
 for(const goal in goals)for(const material in materials)for(const look in looks)ideas({goal,material,look}).forEach(i=>seen.add(i));
 assert.deepEqual([...seen].sort(),Object.keys(concepts).sort());
 for(const v of Object.values(types))assert.ok(Math.abs(v.beats.reduce((n,b)=>n+b.share,0)-1)<.011);
});
test('synthesised effects are deterministic, clean and land where they say',()=>{
 for(const kind in kinds){
  const a=synth(kind),b=synth(kind),c=synth(kind,{seed:2});
  assert.deepEqual(wav(a),wav(b));assert.notDeepEqual(wav(a),wav(c));
  const [l,r]=a.channels;let peak=0;
  for(const ch of [l,r])for(const v of ch){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v))}
  assert.ok(peak>.2&&peak<=.8,kind);assert.ok(Math.abs(l.at(-1))<.001,kind);
  let best=0,at=0;const w=480;
  for(let i=0;i+w<=l.length;i+=w){let e=0;for(let j=i;j<i+w;j++)e+=l[j]**2+r[j]**2;if(e>best){best=e;at=i/48000}}
  if(['whoosh','riser','reverse','impact','sub','pop','click','tick'].includes(kind))assert.ok(Math.abs(at-a.peakAt)<.08,kind+' '+at);
 }
 assert.throws(()=>synth('laser'));assert.throws(()=>synth('pop',{seconds:99}));assert.throws(()=>synth('pop',{seed:-1}));
});
test('the CLI guides, writes an effect once and never replaces a file',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-sfx-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const asked=JSON.parse(cli(['brief','-','--lang','pt','--json'],JSON.stringify({subject:'uma padaria'})).stdout).data;
 assert.equal(asked.stage,'ask');assert.match(asked.questions[0].question,/vídeo/);
 const file=path.join(dir,'hit.wav'),args=['sfx','impact','--duration','0.5','--output',file,'--json'];
 const made=JSON.parse(cli(args).stdout).data;
 assert.equal(made.seconds,.5);assert.equal(fs.statSync(file).size,44+24000*4);
 assert.equal(JSON.parse(cli(args).stdout).ok,false);
 assert.throws(()=>sfx('pop',{output:path.join(dir,'x.mp3')}));
});
test('every listed transition exists in the bundled FFmpeg',()=>{
 const help=run(ff,['-hide_banner','-h','filter=xfade']);
 for(const name of transitions.filter(x=>x!=='none'))assert.match(help,new RegExp('\\b'+name+'\\b'));
});
test('assistants without a direction are told to offer choices, and effects need write access',()=>{
 assert.match(startPrompt(),/buttons or options/);assert.ok(!/buttons or options/.test(startPrompt({direction:{subject:'screen'}})));
 assert.match(guide('brief'),/AskUserQuestion/);
 for(const name of transitions.filter(x=>!['none'].includes(x)))assert.ok(guide('transitions').includes('`'+name+'`'),name);
 const names=w=>toolsFor(w).map(x=>x.name);
 assert.ok(names(false).includes('nooncut_brief')&&!names(false).includes('nooncut_sfx')&&names(true).includes('nooncut_sfx'));
 assert.equal(projectReply('nooncut_brief',{stage:'ask'},false).stage,'ask');
});
