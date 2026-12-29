import test from 'node:test';
import assert from 'node:assert/strict';
import {storyboard} from '../showcase.mjs';
import {profiles} from '../layouts.mjs';
import {comparisonPage} from '../compare.mjs';
import {tones} from '../direction.mjs';

const base={brand:'Coast',direction:'cinema',scenes:[
 {id:'hook',card:'open',title:'Uma procura.',duration:2},
 {id:'save',ready:'#go',expect:'#done',title:'Guardado',duration:3},
 {id:'end',card:'close',title:'Coast',duration:2}
]};
const spec=layer=>({...base,scenes:[{...base.scenes[0],layers:[layer]},...base.scenes.slice(1)]});
test('Every auto treatment uses a real first interaction and fits the native layout',()=>{
 for(const profile of profiles())for(const direction of tones){
  const {tracks,frames}=storyboard({...base,direction},profile.id);
  assert.equal(frames,210);assert.ok(tracks[0].some(l=>l.from==='save'));assert.ok(tracks[2].some(l=>l.text==='Coast'));
 }
});
test('Target composition overrides orientation. Invisible layers are excluded.',()=>{
 const p=spec({kind:'capture',from:'save',box:[0,0,.6,.8],portrait:{box:[0,.1,.9,.4]},targets:{'instagram-stories':{box:[0,.2,.8,.7]},'linkedin':{hide:true}}});
 assert.equal(storyboard(p,'youtube').tracks[0][0].box[2],.6);
 assert.equal(storyboard(p,'instagram-reels').tracks[0][0].box[2],.9);
 assert.equal(storyboard(p,'instagram-stories').tracks[0][0].box[2],.8);
 assert.equal(storyboard(p,'linkedin').tracks[0].length,0);
});
test('Invalid sources, hidden code, timing and clipping fail during planning',()=>{
 for(const layer of [{kind:'html'},{kind:'capture',from:'bad'},{kind:'film',file:'a.mp4',grade:'no'},{kind:'wave',box:[0,.4,1,.8]},{kind:'text',text:'Fail',start:3},{kind:'capture',from:'save',crop:[0,0,0,1]},{kind:'mark'},{kind:'guides',margins:[0,4,5]}]){
  assert.throws(()=>storyboard(spec(layer)));
 }
});
test('Readability subtracts movement and warns when copy uses a bleed frame',()=>{
 const {issues}=storyboard(spec({kind:'text',text:'A frase precisa de mais tempo.',motion:'rise',enter:.45,exit:.4,bleed:true}));
 assert.deepEqual(issues.map(i=>i.kind),['short-hold','text-outside-safe-layout']);
 assert.equal(issues[0].seconds,1.15);
});
test('Comparison titles do not become markup',()=>{
 const page=comparisonPage({names:['</script><script>bad','B'],brief:'<img onerror=example>'});
 assert.ok(!page.includes('</script><script>bad')&&!page.includes('<img onerror=example>'));
});
