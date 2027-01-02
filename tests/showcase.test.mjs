import {test} from 'node:test';
import assert from 'node:assert/strict';
import {storyboard} from '../showcase.mjs';
import {address,rectangle,validateStep} from '../capture.mjs';
import {interval,youtube,watch} from '../watch.mjs';
import {reviewPage} from '../review.mjs';
import {toolsFor} from '../bridge.mjs';
import {profiles} from '../layouts.mjs';
const intro={id:'start',title:'Menos passos',duration:2,card:'open'};
const proof={id:'flow',duration:3,title:'Resultado',line:'Feito.',speech:[.2,2.8],expect:'#done',steps:[{op:'click',selector:'#save',at:.5}],view:[[0,0,0,1,1],[2,.2,.2,.7,.7]]};
const plan={brand:'Orbit',scenes:[intro,proof]};
test('One storyboard follows native safe areas, absolute SRT and frame clock across profiles',()=>{
 for(const p of profiles()){
  const result=storyboard(plan,p.id);assert.equal(result.frames,150);assert.deepEqual(result.profile,p);
  assert.match(result.cues,/00:00:02,200 --> 00:00:04,800/);assert.equal(result.timeline[1].at,2);
 }
 assert.notEqual(storyboard(plan,'instagram-reels').profile.bottom,storyboard(plan,'instagram-stories').profile.bottom);
});
test('Fail before browser on invalid plans, camera, time, missing result and ambiguous sources',()=>{
 for(const bad of [{id:'start'},{id:'../x'},{expect:undefined},{card:'open'},{media:'demo.mp4'},{duration:1.11},{speech:[.5,3.8]},{view:[.5,0,.6,.4]},{view:[[1,0,0,1,1],[.1,0,0,1,1]]},{steps:[{op:'script',selector:'#save',at:.4}]}]){
  assert.throws(()=>storyboard({...plan,scenes:[intro,{...proof,...bad}]}));
 }
 assert.throws(()=>validateStep({op:'type',selector:'input',at:.1,value:'text'},3,.1));
 assert.throws(()=>storyboard({...plan,scenes:[{...intro,duration:61}]},'instagram-stories'));
 assert.equal(rectangle([.25,.25,.75,.75]),true);
});
test('External sources are optional and YouTube links are canonicalised without tracking parameters',async()=>{
 assert.throws(()=>address('https://example.org',false));
 assert.throws(()=>address('file:///etc/test',true));
 assert.throws(()=>address('https://user:pw@example.org',true));
 assert.equal(address('http://127.0.0.1:8080',false).port,'8080');
 for(const url of ['https://www.youtube.com/shorts/1234567890a','https://youtu.be/1234567890a?si=b']){
  assert.equal(youtube(url),'https://www.youtube.com/watch?v=1234567890a');
 }
 assert.throws(()=>youtube('https://www.youtube.com.example.org/watch?v=1234567890a'));
 await assert.rejects(watch('test','https://example.com/video'),/allow-web/);
 await assert.rejects(watch('test','https://example.com/video',{speech:true,'allow-web':true}),/ficheiro/);
 assert.deepEqual(interval(2,10,5),{start:2,duration:3,total:5,more:false});
 assert.throws(()=>interval(5,1,5));assert.throws(()=>interval(0,900,950));
});
test('Project MCP returns only a local study, review player keeps user text inert',()=>{
 assert.ok(!toolsFor().some(x=>x.name==='nooncut_watch'));
 const tool=toolsFor(false,{shareMedia:true}).find(x=>x.name==='nooncut_watch');
 assert.ok(tool);assert.deepEqual(Object.keys(tool.inputSchema.properties),['asset','start','duration']);
 assert.ok(!reviewPage([{timeline:[{line:'</script><script>test'}]}]).includes('</script><script>test'));
});
