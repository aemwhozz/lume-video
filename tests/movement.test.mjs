import test from 'node:test';
import assert from 'node:assert/strict';
import {kinetics} from '../kinetic.mjs';
import {orbit} from '../orbit.mjs';
import {storyboard} from '../showcase.mjs';
import {profiles} from '../layouts.mjs';
import {opening,animateOpening} from '../studio.mjs';
import {audiences,look} from '../audiences.mjs';
import {checkCopy} from '../copy.mjs';
const fx=kinetics();
const sample=()=>orbit('original.mp4',{brand:'Nooncut',title:'ÓRBITA'});
test('channel interpolation has independent clocks, deterministic seeks and explicit holds',()=>{
 const layer={keys:[{at:0,x:-1,rotate:0},{at:.3,alpha:1},{at:.75,rotate:90,ease:'hold'},{at:1,x:1,alpha:0,ease:'linear'}]};
 assert.equal(fx.sample(layer,.5).x,0);
 assert.equal(fx.sample(layer,.7).rotate,0);
 assert.equal(fx.sample(layer,.75).rotate,90);
 assert.ok(Math.abs(fx.sample(layer,.65).alpha-.5)<1e-12);
 const at=fx.sample(layer,.623);fx.sample(layer,3);assert.deepEqual(fx.sample(layer,.623),at);
 assert.equal(fx.sample(layer,.05).alpha,1);
 assert.equal(fx.sample(layer,2).x,1);
});
test('all targets share one cross-cut clock and release the object at the exact end',()=>{
 for(const p of profiles()){
  const board=storyboard(sample(),p.id);
  assert.equal(board.frames,360);
  assert.deepEqual(board.issues,[]);
  const shared=board.tracks.map(t=>t.find(l=>l.globalAt!==undefined));
  assert.deepEqual(shared.map(l=>l?.start??null),[0,-3,-5,null]);
  assert.deepEqual(fx.sample(shared[0],3),fx.sample(shared[1],-shared[1].start));
  assert.deepEqual(fx.sample(shared[1],2-shared[1].start),fx.sample(shared[2],-shared[2].start));
 }
});
test('timing, blend names, read window, channels, mask and layer validation',()=>{
 const shape={kind:'shape',color:'ink',start:.5,end:1.5};
 for(const blend of fx.blends)assert.ok(fx.validate({...shape,blend}));
 for(const patch of [{keys:[]},{keys:[{at:0,alpha:2}]},{keys:[{at:.4,rotate:1},{at:.4,x:1}]},{keys:[{at:1.2,y:.2}]},{keys:[{at:.1,x:1,ease:'unknown'}]},{keys:[{at:.2,angle:3}]},{blend:'copy'},{mask:'foo'},{mask:'strips',bands:300},{pivot:[0,2]},{outline:-1},{globalAt:2},{kind:'text',text:'A',read:[1,.5]}]){
  const p=sample();p.overlays=[{...shape,...patch}];
  assert.throws(()=>storyboard(p));
 }
 const p=sample();p.overlays=[{kind:'text',text:'A solução definitiva',read:[0,.25]}];
 assert.equal(checkCopy(p).pass,false);
 assert.ok(storyboard(p).issues.some(x=>x.kind==='short-hold'));
});
test('all animated profile choices are editable as plain JSON for every destination',()=>{
 for(const a of audiences)for(const mode of ['auto','fold','iris','blinds','calm','poster']){
  const plan=animateOpening(opening(a,look(a.id)),a,mode);
  for(const p of profiles()){
   const review=storyboard(JSON.parse(JSON.stringify(plan)),p.id);
   assert.deepEqual(review.issues,[]);
   if(mode!=='poster'){
    assert.ok(review.tracks[0].some(l=>l.keys));
    assert.ok(review.tracks[0].filter(l=>l.kind==='text').every(l=>l.align==='center'&&!l.bleed));
   }
  }
 }
});
