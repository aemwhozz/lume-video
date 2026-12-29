import {test} from 'node:test';
import assert from 'node:assert/strict';
import {framing,layoutGraph,dimensions,resolveTargets,profiles,shapes} from '../layouts.mjs';
import {props} from '../motion.mjs';
import {defaults} from '../core.mjs';
import {newer} from '../updates.mjs';

test('separate creative bounds for Reels and Stories on one native canvas',()=>{
 assert.equal(profiles().length,14);
 for(const spec of profiles()){
  assert.ok(spec.width%2===0&&spec.height%2===0&&spec.top+spec.bottom<60&&spec.left+spec.right<40);
 }
 const p={edit:{style:defaults}},b={title:'Eclipse',label:'01',motion:'subir',placement:'top',frames:42,captions:true,words:[{start:0,end:1,text:'Uma lua.'}],start:0};
 const make=layout=>props({...p,cfg:{...layout,layout,fps:30}},b);
 const a=make(shapes.reels),z=make(shapes.story);
 assert.ok(a.box.bottom>z.box.bottom&&a.box.right>z.box.right);
 assert.equal(a.box.justify,'flex-start');assert.ok(a.size>100);
 assert.equal(a.w,1080);assert.equal(a.h,1920);
 assert.ok(a.captions[0].size>=40);
});
test('frame the actual source, with rotation and a bounded focal point',()=>{
 assert.deepEqual(dimensions({width:1920,height:1080,side_data_list:[{rotation:-90}]}),[1080,1920]);
 const g=layoutGraph(1080,1920,framing('0.72,0.38'));
 assert.match(g,/increase.+crop=1080:1920.+iw\*0.72.+ih\*0.38/);
 assert.doesNotMatch(g,/blur|pad|stretch|overlay/);
 for(const bad of ['x,y','1.1,0','0.2,','0.5,-1','0,0,0'])assert.throws(()=>framing(bad));
});
test('only known targets and strictly newer versions',()=>{
 assert.throws(()=>resolveTargets('constructor'));
 assert.throws(()=>resolveTargets('instagram-reels,../scratch'));
 assert.deepEqual(resolveTargets('tiktok,tiktok'),['tiktok']);
 assert.ok(newer('1.10.0','1.9.8'));assert.ok(!newer('1.0.0','1.0.0'));assert.ok(!newer('1.0.0','2.0.2'));
 assert.throws(()=>newer('1.2.3/test','1.0.0'));
});
