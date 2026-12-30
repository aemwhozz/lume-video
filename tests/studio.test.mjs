import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {app,digest} from '../core.mjs';
import {audiences,look} from '../audiences.mjs';
import {boardCopy,checkCopy,requireCopy} from '../copy.mjs';
import {library,typeCSS,typeFile,catalog} from '../type.mjs';
import {profiles} from '../layouts.mjs';
import {opening} from '../studio.mjs';
import {storyboard} from '../showcase.mjs';

test('distribution contains 20 licensed fonts with unchanged upstream checksums',()=>{
 assert.equal(new Set(library.map(f=>f.family)).size,20);
 for(const [i,f] of library.entries()){
  assert.equal(digest(typeFile(f.id)),f.sha256);
  assert.match(fs.readFileSync(catalog()[i].notice,'utf8'),/SIL OPEN FONT LICENSE Version 1\.1/i);
  assert.match(typeCSS({titleFont:f.family}),/data:font\/ttf;base64/);
 }
 assert.throws(()=>typeFile('../install'));
 assert.equal(typeCSS({titleFont:'Georgia'}),'');
 const files=JSON.parse(fs.readFileSync(path.join(app,'release.json'))).files;
 for(const asset of ['typefaces','type.mjs','studio.mjs','audiences.mjs','print.mjs','copy.mjs'])assert.ok(files.includes(asset));
});
test('eight independent briefs, three font pairings each, safe layers across all delivery targets',()=>{
 assert.equal(audiences.length,8);
 const used=new Set();
 for(const a of audiences){
  assert.equal(a.pairs.length,3);
  for(let v=1;v<=3;v++){
   const style=look(a.id,v);
   used.add(style.titleFont);used.add(style.captionFont);
   const plan=opening(a,style);
   assert.deepEqual(checkCopy(plan).findings,[]);
   for(const target of profiles()){
    const board=storyboard(plan,target.id),layers=board.tracks[0];
    assert.deepEqual(board.issues,[]);
    assert.equal(board.style.titleFont,style.titleFont);
    assert.equal(layers[0].art,a.id);
    for(const l of layers.filter(l=>l.kind==='text'))assert.ok(!l.bleed);
   }
  }
 }
 assert.equal(used.size,20);
 assert.throws(()=>look('other'));
 assert.throws(()=>look('art',4));
});
test('explicit brand choices win over audience defaults and unknown artwork cannot render',()=>{
 const plan=opening(audiences[0],{titleFont:'Yrsa',paper:'#e2e2e2'});
 const {style}=storyboard(plan);
 assert.equal(style.titleFont,'Yrsa');assert.equal(style.paper,'#e2e2e2');
 assert.equal(style.captionFont,'Hanken Grotesk');
 plan.scenes[0].layers[0].art='other';
 assert.throws(()=>storyboard(plan));
});
test('editorial review distinguishes verbatim recording, draft, voice, target-specific and clinical copy',()=>{
 const source={id:'kept',line:'Num mundo em que tudo muda',words:[{text:'revolucionário'}]};
 assert.equal(boardCopy([source]).checked,0);
 assert.equal(source.line,'Num mundo em que tudo muda');
 for(const text of ['Leva a tua ideia ao próximo nível.', 'Um game-changer.','[Marca]','Unlock your potential!','O futuro é agora','É mais do que um projeto, é uma viagem.']){
  assert.throws(()=>requireCopy(checkCopy({text})),/Review/);
 }
 const layers=[{targets:{tiktok:{text:'Cura garantida'}},wide:{text:'Como um modelo de linguagem'}}];
 const result=checkCopy({profile:'health',scenes:[{id:'demo',layers}]});
 assert.equal(result.pass,false);
 assert.ok(result.findings.some(f=>f.where==='demo.layers[0].tiktok'&&f.code==='unsafe-promise'));
 assert.equal(checkCopy({voiceover:'A solução definitiva'}).pass,false);
 assert.equal(checkCopy({profile:'health',text:'Leve a sua lista de medicação.'}).findings[0].code,'clinical-review');
 assert.equal(checkCopy({text:'Mais 35% de encomendas.'}).findings[0].severity,'review');
 assert.equal(checkCopy({text:'A tinta ficou no rolo.'}).pass,true);
});
