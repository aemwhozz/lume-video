// A person and an agent change one film at the same time, in a real browser. The sound is measured as it plays and both languages are read. Nothing is rendered.
// Run: node tests/together-player.mjs [FOLDER_FOR_SCREENSHOTS]
import {playwright,chrome,video,init,open,update,gates,fonts} from '../core.mjs';
import {apply} from '../agent.mjs';
import {createCollection} from '../inbox.mjs';
import {serve} from '../server.mjs';
import {desk} from '../desk.mjs';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const art=process.argv[2],folder=fs.mkdtempSync(path.join(os.tmpdir(),'nooncut-together-')),dir=path.join(folder,'film');
// A low tone for the first four seconds and a high one for the last four, so the ear of the test knows which shot it hears.
const raw=path.join(folder,'raw.mp4');
video(['-f','lavfi','-i','testsrc=s=640x360:r=30:d=8','-f','lavfi','-i','aevalsrc=0.1*sin(2*PI*if(lt(t\\,4)\\,400\\,1600)*t):s=48000:d=8','-t',8,'-pix_fmt','yuv420p','-c:v','libx264','-c:a','aac','-b:a','192k',raw]);
const words=path.join(folder,'words.json');fs.writeFileSync(words,JSON.stringify({language:'en',words:[{text:'Press',start:.5,end:.8},{text:'play',start:.85,end:1.3},{text:'again',start:5,end:5.5}]}));
init(dir,raw,{fps:30,size:'640x360',words});
video(['-f','lavfi','-i','sine=f=5000:d=1.5','-af','volume=12dB',path.join(dir,'references','bell.wav')]);
video(['-f','lavfi','-i','testsrc2=s=640x360:r=30:d=8','-pix_fmt','yuv420p',path.join(dir,'B-roll','cover.mp4')]);
update(open(dir),{...open(dir).edit,clips:[{id:'one',start:0,end:3},{id:'two',start:5,end:8}]});
const edit=operations=>apply(open(dir),{revision:open(dir).edit.revision,operations},false),saved=()=>open(dir).edit;

const say=console.log;let url;console.log=x=>{url=x};const server=serve(open(dir));await new Promise(r=>server.on('listening',r));console.log=say;
const browser=await playwright().launch({executablePath:chrome,args:['--autoplay-policy=no-user-gesture-required']});
const errors=[],fontNames=new Set(fonts);
async function page(options={},before){
 const p=await browser.newPage({viewport:{width:1440,height:920},...options});p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push('console: '+m.text()));
 if(before)await p.addInitScript(before);
 await p.goto(url);await p.waitForSelector('#lanes .shotBlock').catch(async x=>{await picture(p,'stuck');throw Error(x.message+await p.locator('#message').textContent())});return p;
}
const picture=(p,name)=>art&&p.screenshot({path:path.join(art,name+'.png')});
const clock=async p=>{const [m,s]=(await p.locator('#clock').textContent()).split(' / ')[0].split(':');return m*60+ +s};
const at=async(p,seconds)=>{const b=await p.locator('#rows').boundingBox();await p.mouse.click(b.x+b.width*seconds/await p.evaluate(()=>current.seconds),b.y+6)};
const seen=(p,revision)=>p.waitForFunction(r=>+document.body.dataset.revision>=r||e.revision>=r,revision);
const title=async(p,text)=>{const f=p.locator('.picked input[aria-label="Title"]');await f.fill(text);await f.press('Tab')};
try{
 let p=await page();
 // Undo takes back what the person did and leaves what the agent did.
 await title(p,'Mine');await p.locator('#save').click();await p.waitForFunction(()=>document.querySelector('#saved').textContent.startsWith('Saved'));
 edit([{op:'set',id:'two',fields:{title:'Agent'}}]);await seen(p,saved().revision);
 await p.locator('#undo').click();await p.locator('#save').click();await p.waitForFunction(()=>!dirty);
 assert.equal(saved().designs.two.title,'Agent','undo keeps the work of the agent');assert.ok(!saved().designs.one?.title,'and takes back the title');
 await p.locator('#redo').click();await p.locator('#save').click();await p.waitForFunction(()=>!dirty);
 assert.equal(saved().designs.one.title,'Mine');assert.equal(saved().designs.two.title,'Agent');

 // Work that is not saved yet survives a change by the agent, and both are saved.
 await title(p,'Not saved yet');edit([{op:'set',id:'two',fields:{title:'Agent again'}}]);await seen(p,saved().revision);
 assert.equal(await p.evaluate(()=>e.designs.one.title+' / '+e.designs.two.title),'Not saved yet / Agent again');
 await p.locator('#save').click();await p.waitForFunction(()=>!dirty);
 assert.deepEqual([saved().designs.one.title,saved().designs.two.title],['Not saved yet','Agent again']);

 // Nobody exports a change they have not seen. Here the page hears about the agent only when it saves.
 await p.evaluate(()=>{arrive=async()=>{}});await title(p,'Third');edit([{op:'set',id:'two',fields:{label:'Unseen'}}]);
 p.once('dialog',d=>d.accept());await p.locator('#actions button').click();
 await p.waitForFunction(()=>/at the same time/.test(document.querySelector('#message').textContent));
 assert.equal(gates(open(dir)).final,false);assert.equal(gates(open(dir)).cut,false,'nothing was approved');
 assert.deepEqual([saved().designs.one.title,saved().designs.two.label],['Third','Unseen'],'both are saved');
 await title(p,'Fourth');edit([{op:'set',id:'two',fields:{label:'Unseen again'}}]);
 await p.locator('#tlOpen').click();await p.locator('#tlCreate').click();await p.waitForFunction(()=>/at the same time/.test(document.querySelector('#tlStatus').textContent));
 assert.ok(!fs.readdirSync(path.join(dir,'exports')).length,'no timeline was exported');await p.close();

 // B-roll of a fast shot shows the moment the export shows.
 edit([{op:'set',id:'one',fields:{asset:'cover.mp4',offset:1,speed:2}}]);p=await page();await at(p,1);await p.waitForTimeout(600);
 const shown=await p.evaluate(()=>document.querySelector('#program .layer:not([hidden]) video').currentTime);assert.ok(Math.abs(shown-3)<.06,'one second in at double speed is source second 3, got '+shown);
 // A sound after the end of the film can be seen and dragged back.
 edit([{op:'audio',id:'lost',asset:'bell.wav',at:500}]);await p.waitForSelector('.soundBlock.past');
 const edge=await p.locator('.soundBlock[data-id=lost]').boundingBox(),rows=await p.locator('#rows').boundingBox();assert.ok(edge.x<rows.x+rows.width,'it waits inside the timeline');
 assert.match(await p.locator('.soundBlock[data-id=lost]').getAttribute('title'),/after the end of the film/);await picture(p,'past-sound');
 await p.mouse.move(edge.x+2,edge.y+10);await p.mouse.down();await p.mouse.move(edge.x-rows.width/3,edge.y+10,{steps:5});await p.mouse.up();
 await p.locator('#save').click();await p.waitForFunction(()=>!dirty);assert.ok(saved().audioTracks.find(a=>a.id==='lost').at<4.5,'dragged back into the film');
 edit([{op:'audio',id:'lost',remove:true}]);await p.close();

 // A device that starts late never sends the clock backwards.
 edit([{op:'set',id:'one',fields:{asset:'',speed:1}}]);
 p=await page({},()=>{const Real=window.AudioContext;window.AudioContext=class extends Real{constructor(o){super(o);super.suspend();this.slow=true}resume(){return new Promise(r=>setTimeout(()=>super.resume().then(r),1200))}}});
 await p.evaluate(()=>{window.seen=[];program.play();const t=setInterval(()=>seen.push(program.time),30);setTimeout(()=>clearInterval(t),2600)});await p.waitForTimeout(2800);
 const times=await p.evaluate(()=>seen);assert.ok(times.every((t,i)=>t>=0&&(!i||t>=times[i-1]-.05)),'the clock only moves forward: '+times.map(t=>t.toFixed(2)).join(' '));
 assert.ok(times.at(-1)>1.5&&times.at(-1)<2.7,'and keeps real time, '+times.at(-1));await p.close();

 // What is heard: louder shots, footage stepping back under a sound, and sound that crosses the cut.
 const tap=()=>{const connect=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...rest){if(to===this.context.destination&&!(this.context instanceof OfflineAudioContext)){const a=window.ear=this.context.createAnalyser();a.fftSize=4096;a.smoothingTimeConstant=0;connect.call(this,a)}return connect.call(this,to,...rest)}};
 p=await page({},tap);
 const levels=()=>p.evaluate(()=>{const f=new Float32Array(ear.frequencyBinCount);ear.getFloatFrequencyData(f);const near=hz=>{const i=Math.round(hz/ear.context.sampleRate*ear.fftSize);return Math.max(...f.slice(i-4,i+5))};return {low:near(400),high:near(1600),bell:near(5000)}});
 const hear=async(from,moment)=>{await p.evaluate(t=>{program.pause();program.seek(t)},from);await p.waitForTimeout(250);await p.evaluate(()=>program.play());await p.waitForFunction(t=>program.time>=t,moment,{polling:20});const out=await levels();await p.evaluate(()=>program.pause());return out};
 const change=async operations=>{edit(operations);await seen(p,saved().revision);await p.waitForTimeout(300)};
 const plain=await hear(.3,1.4),cut=[await hear(2,2.8),await hear(2,3.25)];
 await change([{op:'set',id:'one',fields:{gainDb:6}}]);const loud=await hear(.3,1.4);
 assert.ok(Math.abs(loud.low-plain.low-6)<1.2,'+6 dB is heard as '+(loud.low-plain.low).toFixed(1));
 await change([{op:'set',id:'one',fields:{gainDb:0}},{op:'audio',id:'bell',asset:'bell.wav',at:.6,duck:true}]);const under=await hear(.3,1.4);
 assert.ok(under.bell>-60&&under.low<plain.low-5,'the footage steps back by '+(plain.low-under.low).toFixed(1)+' dB');
 await change([{op:'audio',id:'bell',remove:true},{op:'set',id:'one',fields:{audioTrail:.6}},{op:'set',id:'two',fields:{audioLead:.6}}]);
 const early=await hear(2,2.8),late=await hear(2,3.25);
 assert.ok(early.high>cut[0].high+20&&early.low>-60,'the next shot is heard before the cut');assert.ok(late.low>cut[1].low+20&&late.high>-60,'the last one goes on after it');
 await p.close();

 // Each screen is whole in the language of the browser, and the words of the person stay as written.
 edit([{op:'set',id:'one',fields:{title:'Save'}}]);
 const portuguese=/[ãõáéíóúâêôç]|\b(?:Guardar|Plano|Corte|Som|Texto|Destino|Vídeo|Abrir|Criar|Copiar|Enviar)\b/,
  english=/(?<!\p{L})(?:the|your|you|with|shot|shots|save|send|open|sound|title|choose|paste|copy|export|review|undo|remove|files?|edit|what|where)(?!\p{L})/iu;
 const readAll=async(p,root='body')=>p.evaluate(root=>{const out=[];for(const n of document.querySelectorAll(root+' *')){if(/SCRIPT|STYLE|TEXTAREA/.test(n.tagName)||n.closest('.brand,#project,#where,#liveText,.word,.thumb,.spoken'))continue;for(const c of n.childNodes)if(c.nodeType===3&&c.nodeValue.trim())out.push(c.nodeValue.trim());for(const a of ['title','aria-label','placeholder'])if(n.hasAttribute(a))out.push(n.getAttribute(a))}return out},root);
 const names=/^(Save|WYSIWYG.*|DaVinci.*|Adobe.*|Final Cut.*|OpenTimelineIO.*|DM .*|.*· B-roll|B-roll|cover\.mp4|Web|Remotion|HyperFrames|Timeline editável|.*File › Import › Timeline\.|Save ·.*)$/;
 const mixed=[],collections=path.join(folder,'collections');fs.mkdirSync(collections);createCollection(collections,'Bakery');const studio=desk(collections);await once(studio,'listening');
 for(const [locale,wrong] of [['en-US',portuguese],['pt-PT',english]]){
  const pt=locale==='pt-PT',clean=(list,where)=>{for(const x of new Set(list))if(wrong.test(x)&&!names.test(x))mixed.push(locale+' · '+where+' · '+x)};
  p=await page({locale});assert.equal(await p.evaluate(()=>document.documentElement.lang),pt?'pt-PT':'en');
  clean(await readAll(p),'timeline');assert.equal(await p.locator('#lanes .shotBlock span').first().textContent(),'Save','a title is never translated');await picture(p,'timeline-'+locale);
  for(const tab of ['cut','board','review']){await p.locator('nav [data-tab='+tab+']').click();await p.waitForTimeout(200);for(const d of await p.locator('#side details').all())await d.evaluate(n=>n.open=true);clean((await readAll(p)).filter(x=>!fontNames.has(x)),tab);await picture(p,tab+'-'+locale)}
  await p.locator('#tlOpen').click();clean(await readAll(p,'#timelineDialog'),'other editor');
  assert.match(await p.evaluate(async()=>{try{await api('save',{...e,revision:1})}catch(x){return x.message}}),pt?/mudou/:/changed/);await p.close();
  const d=await browser.newPage({viewport:{width:1440,height:920},locale});d.on('pageerror',x=>errors.push(x.message));d.on('console',m=>m.type()==='error'&&errors.push('console: '+m.text()));
  await d.goto(studio.localURL);await d.waitForFunction(()=>library&&!busy);clean(await readAll(d),'collections');await picture(d,'desk-'+locale);
  for(const id of ['creative','assistant','endSession','new']){await d.evaluate(id=>document.getElementById(id).click(),id);await d.waitForSelector('#popup[open]');await d.waitForTimeout(150);clean((await readAll(d,'#dialogue')).filter(x=>!fontNames.has(x)),id);await picture(d,id+'-'+locale);await d.evaluate(()=>popup.close())}
  await d.close();
 }
 assert.deepEqual(mixed,[]);studio.closeAllConnections?.();studio.close();
 assert.deepEqual(errors.filter(x=>!/409/.test(x)),[]);say('Person and agent together, sound and languages: ok');
}catch(err){if(errors.length)say(errors.join('\n'));throw err}finally{await browser.close();server.closeAllConnections?.();server.close();fs.rmSync(folder,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
process.exit();
