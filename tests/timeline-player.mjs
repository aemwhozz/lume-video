// Opens a small project in a real browser and uses the live timeline the way a person would. Nothing is rendered.
// Run: node tests/timeline-player.mjs [FOLDER_FOR_SCREENSHOTS]
import {playwright,chrome,video,init,open,update,replaceSource} from '../core.mjs';
import {apply} from '../agent.mjs';
import {take} from '../live.mjs';
import {serve} from '../server.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const art=process.argv[2],folder=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-timeline-')),dir=path.join(folder,'film');
const footage=(name,color)=>{const f=path.join(folder,name);video(['-f','lavfi','-i','color='+color+':s=640x360:r=30:d=4','-f','lavfi','-i','color=blue:s=640x360:r=30:d=4','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-filter_complex','[0][1]concat=n=2:v=1[v]','-map','[v]','-map','2:a','-t','8','-pix_fmt','yuv420p','-c:v','libx264','-c:a','aac',f]);return f};
const words=path.join(folder,'words.json');fs.writeFileSync(words,JSON.stringify({language:'en',words:[{text:'Press',start:.5,end:.8},{text:'play',start:.85,end:1.3},{text:'again',start:5,end:5.5}]}));
init(dir,footage('one.mp4','red'),{fps:30,size:'640x360',words});
video(['-f','lavfi','-i','sine=f=440:d=1',path.join(dir,'references','bell.wav')]);
const edit=operations=>apply(open(dir),{revision:open(dir).edit.revision,operations},false);
update(open(dir),{...open(dir).edit,clips:[{id:'one',start:0,end:4},{id:'two',start:4,end:8}]});
edit([{op:'set',id:'two',fields:{transition:'slideleft',transitionDuration:1}},{op:'audio',id:'bell',asset:'bell.wav',at:1,gainDb:-6}]);

const say=console.log;let url;console.log=x=>{url=x};const server=serve(open(dir));await new Promise(r=>server.on('listening',r));console.log=say;
const browser=await playwright().launch({executablePath:chrome,args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:920}}),errors=[];page.setDefaultTimeout(8000);
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>r.status()>=400&&errors.push(r.status()+' '+new URL(r.url()).pathname.split('/').pop()));
 const picture=name=>art&&page.screenshot({path:path.join(art,name+'.png')});
 const clock=async()=>{const [m,s]=(await page.locator('#clock').textContent()).split(' / ')[0].split(':');return m*60+ +s};
 const at=async seconds=>{const b=await page.locator('#rows').boundingBox();await page.mouse.click(b.x+b.width*seconds/7,b.y+6)};
 // The colour in the middle of the left and right halves of the picture.
 const halves=()=>page.evaluate(()=>{const f=document.querySelector('#program .frame').getBoundingClientRect(),out=[.25,.75].map(x=>{const list=[...document.querySelectorAll('#program .layer')].filter(l=>!l.hidden).sort((a,b)=>(+b.style.zIndex||0)-(+a.style.zIndex||0));for(const l of list){const r=l.getBoundingClientRect(),px=f.left+f.width*x;if(px<r.left||px>=r.right)continue;const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.drawImage(l.querySelector('video'),0,0,1,1);const d=g.getImageData(0,0,1,1).data;return d[0]>120?'red':d[1]>80?'green':'blue'}return 'none'});return out});
 await page.goto(url);await page.waitForSelector('#lanes .shotBlock');
 assert.equal(await page.evaluate(()=>document.body.dataset.stage),'play','opens on the timeline');
 assert.equal(await page.locator('#lanes .shotBlock').count(),2);assert.equal(await page.locator('#lanes .soundBlock').count(),1);
 await page.waitForSelector('#lanes .soundBlock canvas');

 // Play runs in the time of the finished film, and the join is there without a render.
 await page.locator('#play').click();await page.waitForFunction(()=>document.querySelector('#clock').textContent>'00:01');await page.locator('#play').click();
 const stopped=await clock();await page.waitForTimeout(300);assert.equal(await clock(),stopped,'pause holds');
 await at(3.5);await page.waitForTimeout(500);assert.ok(Math.abs(await clock()-3.5)<.05);
 assert.deepEqual(await halves(),['red','blue'],'half way through a push both shots are visible');await picture('timeline-join');
 await at(1);await page.waitForTimeout(300);assert.equal((await page.locator('#liveCaption').textContent()).trim(),'Press play');
 // The words are painted on top of the picture, not only present in the page.
 const spot=await page.locator('#liveCaption span').boundingBox(),image=async()=>(await page.screenshot({clip:{x:spot.x,y:spot.y,width:spot.width,height:spot.height}})).toString('base64');
 const withWords=await image();await page.evaluate(()=>document.querySelector('#stageOverlay').style.visibility='hidden');assert.notEqual(await image(),withWords,'captions are visible');await page.evaluate(()=>document.querySelector('#stageOverlay').style.visibility='');

 // A change made by the agent lands in the open page, at the same moment of the film.
 edit([{op:'audio',id:'late',asset:'bell.wav',at:5,gainDb:0}]);
 await page.waitForFunction(()=>document.querySelectorAll('#lanes .soundBlock').length===2);assert.ok(Math.abs(await clock()-1)<.05,'the needle stays');

 // Dragging a sound moves it. Save keeps it in the same project.
 const b=await page.locator('.soundBlock[data-id=bell]').boundingBox(),row=await page.locator('#rows').boundingBox();
 await page.mouse.move(b.x+20,b.y+10);await page.mouse.down();await page.mouse.move(b.x+20+row.width/7,b.y+10,{steps:5});await page.mouse.up();
 await page.locator('#save').click();await page.waitForFunction(()=>document.querySelector('#saved').textContent.startsWith('Saved'));
 const moved=open(dir).edit.audioTracks.find(a=>a.id==='bell').at;assert.ok(Math.abs(moved-2)<.03,'moved to '+moved);

 // A request carries the moment and the selected sound.
 await page.locator('.ask').fill('Make this one softer');await page.locator('#side button',{hasText:'Send to agent'}).click();
 await page.waitForFunction(()=>/Sent/.test(document.querySelector('#message').textContent));
 const note=take(dir);assert.ok(note,'the note was delivered');assert.match(JSON.stringify(note),/Make this one softer/);assert.match(JSON.stringify(note),/bell/);

 // A sound says what on screen makes it. If it does not fit, one button tells the agent which one and when.
 await page.locator('.picked input[aria-label="What on screen makes it"]').fill('The bell on the door');await page.locator('.picked input[aria-label="What on screen makes it"]').press('Tab');
 await page.locator('.picked button',{hasText:'fit the picture'}).click();await page.waitForFunction(()=>document.querySelector('#saved').textContent.startsWith('Saved'));
 let wrong;for(let i=0;i<40&&!wrong;i++){wrong=take(dir);if(!wrong)await page.waitForTimeout(100)}assert.match(JSON.stringify(wrong),/bell.*does not fit the picture/);
 assert.equal(open(dir).edit.audioTracks.find(a=>a.id==='bell').cue,'The bell on the door');await picture('timeline-sound');

 // New footage goes under the same cuts, joins and sounds.
 const before=open(dir).edit;replaceSource(open(dir),footage('two.mp4','green'));
 await page.waitForFunction(r=>+document.body.dataset.revision>r,before.revision);await at(1);await page.waitForTimeout(900);
 assert.equal((await halves())[0],'green','the new take is on screen');
 assert.deepEqual(open(dir).edit.audioTracks,before.audioTracks);assert.deepEqual(open(dir).edit.designs,before.designs);
 assert.ok(fs.existsSync(path.join(dir,'raw','previous-001.mp4')),'the old take is kept');
 assert.deepEqual(fs.readdirSync(path.join(dir,'exports')),[],'nothing was exported');

 // The other stages still work, and so does a phone-sized window.
 await page.locator('nav [data-tab=cut]').click();await page.waitForSelector('.word');await page.locator('nav [data-tab=play]').click();await page.waitForSelector('#lanes .shotBlock');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no sideways scroll');await picture('timeline-phone');
 assert.deepEqual(errors,[]);say('Live timeline: ok');
}finally{await browser.close();server.closeAllConnections?.();server.close();fs.rmSync(folder,{recursive:true,force:true})}
process.exit();
