// The pictures examples/promo.mjs needs: pieces of the gallery films, the grades and captions of Nooncut itself,
// and the real editor photographed step by step.
// The request in the editor is typed and sent for real. The answer is a real change to a copy of the project.
//   node examples/studies.mjs legendas, then sons, then passagens with "export approved"
//   node examples/promo-stock.mjs STOCK
// STOCK is a folder that does not exist yet.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {open,playwright,chrome,video} from '../core.mjs';
import {apply} from '../agent.mjs';
import {take} from '../live.mjs';
import {buildAss,assFilter} from '../ass.mjs';
import {grades} from '../finish.mjs';
import {serve} from '../server.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),films=path.join(root,'work','films'),stock=process.argv[2]&&path.resolve(process.argv[2]);
if(!stock||fs.existsSync(stock)){console.error('Run: node examples/promo-stock.mjs STOCK (a folder that does not exist yet)');process.exit(1)}
for(const n of ['legendas','sons'])if(!fs.existsSync(path.join(films,n,'footage.mp4'))){console.error('First run: node examples/studies.mjs '+n);process.exit(1)}

const exported=path.join(films,'passagens','passagens','exports'),joined=fs.existsSync(exported)&&fs.readdirSync(exported).filter(f=>f.endsWith('.mp4')).map(f=>path.join(exported,f)).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs)[0];
if(!joined){console.error('First run: node examples/studies.mjs passagens, then again with export approved');process.exit(1)}

const frames=(name,input,before,after=[])=>{const to=path.join(stock,name);fs.mkdirSync(to,{recursive:true});video(['-y',...before,'-i',input,...after,'-start_number',0,path.join(to,'%04d.jpg')])};
frames('sea',path.join(films,'legendas','footage.mp4'),['-ss',13],['-q:v',2]);
frames('sons',path.join(films,'sons','footage.mp4'),[],['-t',8.5,'-q:v',2]);
for(const n of ['metamorfose','passagens','sons','luz','legendas','model-01','vira','orbita','demo','atelier','nooncut'])
 frames('tile-'+n,path.join(root,'docs','films',n+'.mp4'),['-ss',2],['-t',3.6,'-vf',"fps=30,scale=w='if(gt(iw,ih),800,540)':h=-2",'-q:v',3]);

// The joins film, with the sound it was exported with.
frames('joins',joined,['-ss',4.4],['-t',6.2,'-vf','scale=1478:-2','-q:v',2]);video(['-y','-ss',4.4,'-i',joined,'-t',6.2,'-vn','-c:a','pcm_s16le',path.join(stock,'joins.wav')]);
// One sunset in the six grades of Nooncut.
for(const [n,filter] of Object.entries(grades))frames('look-'+n,path.join(films,'legendas','footage.mp4'),['-ss',8.3],['-t',4.6,'-vf',[filter,'crop=1920:830:0:250'].filter(Boolean).join(','),'-q:v',3]);
// The four caption styles, written by the caption engine of Nooncut over four hours of the same sea.
for(const [i,style] of ['classic','karaoke','pill','pop'].entries()){
 const words='The words light up as you speak'.split(' ').map((text,k)=>({text,startMs:1200+k*250,endMs:1420+k*250})),file=path.join(stock,style+'.ass'),h=207;
 fs.writeFileSync(file,buildAss({w:1920,h,s:{ink:'#f4ead6',accent:'#ffcf3f',paper:'#121212',captionFont:'Hanken Grotesk',captionStyle:style},box:{left:24,right:3,bottom:24},captions:[{text:words.map(w=>w.text).join(' '),words,startMs:0,endMs:9000,size:92}]}));
 frames('caption-'+style,path.join(films,'legendas','footage.mp4'),['-ss',[1,5.2,9,11.6][i]],['-t',4.4,'-vf','crop=1920:'+h+':0:'+[560,600,620,640][i]+','+assFilter(file,path.join(root,'typefaces')),'-q:v',2]);
}

async function photograph(){
 const source=path.join(films,'legendas','legendas'),copy=path.join(stock,'project'),out=path.join(stock,'editor');
 fs.mkdirSync(out,{recursive:true});fs.cpSync(source,copy,{recursive:true,filter:f=>path.relative(source,f).split(path.sep)[0]!=='exports'});fs.mkdirSync(path.join(copy,'exports'));
 const say=console.log;let url;console.log=x=>{url=x};const server=serve(open(copy));await new Promise(r=>server.on('listening',r));console.log=say;
 const browser=await playwright().launch({executablePath:chrome,args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:870},deviceScaleFactor:2.5,locale:'en-GB'});page.setDefaultTimeout(9000);
  await page.goto(url);await page.waitForSelector('#lanes .shotBlock');await page.waitForTimeout(1200);
  const snap=n=>page.screenshot({path:path.join(out,n+'.jpg'),type:'jpeg',quality:90}),two=n=>String(n).padStart(2,'0');
  const box=async l=>{const b=await l.boundingBox();return [b.x,b.y,b.width,b.height].map(Math.round)};
  await page.evaluate('program.seek(14.6)');await page.waitForTimeout(600);
  const ask=page.locator('.ask'),send=page.locator('#side button',{hasText:/^Send to agent/}).first(),line='Make the night last longer';
  await ask.click();await snap('type-00');
  for(const [i,l] of [...line].entries()){await page.keyboard.type(l);await snap('type-'+two(i+1))}
  const places={ask:await box(ask),send:await box(send),rows:await box(page.locator('#rows')),program:await box(page.locator('#program')),letters:line.length};
  await send.hover();await snap('hover');await send.click();await page.waitForTimeout(500);await snap('sent');
  if(!take(copy))throw Error('The request did not arrive.');
  const p=open(copy);apply(p,{revision:p.edit.revision,operations:[{op:'set',id:'pop',fields:{speed:.5}},{op:'audio',id:'s5',asset:'sea-night.ogg',at:15.6,gainDb:-2,cue:'Slow waves until the last frame'}]},false);
  await page.waitForFunction(()=>/19\.|20\./.test(document.querySelector('#clock').textContent.split('/')[1]));await page.waitForTimeout(900);await snap('after');
  await page.evaluate(()=>{document.activeElement.blur();document.querySelector('#message').style.visibility='hidden'});
  for(let i=0;i<50;i++){await page.evaluate('program.seek('+(13.6+i*.11)+')');await page.waitForTimeout(90);await snap('play-'+two(i))}
  // The history, and the same night brought back.
  const before=p.edit.revision;await page.locator('#historyOpen').click();await page.waitForSelector('#historyList li button');await page.waitForTimeout(400);
  const row=page.locator('#historyList li button[aria-label="Bring back v'+before+'"]');places.past=await box(page.locator('#historyDialog'));places.back=await box(row);places.version=before;
  await snap('past-0');await row.hover();await snap('past-1');await page.evaluate(()=>{document.querySelector('#message').style.visibility=''});await row.click();await page.waitForFunction(()=>/16\./.test(document.querySelector('#clock').textContent.split('/')[1]));await page.waitForTimeout(900);await snap('past-2');
  fs.writeFileSync(path.join(out,'places.json'),JSON.stringify(places));
 }finally{await browser.close();server.closeAllConnections();server.close()}
}
await photograph();
console.log(stock);
