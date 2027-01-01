import {playwright,chrome,open} from '../core.mjs';
import {serve} from '../server.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const [project,artifacts]=process.argv.slice(2);
const p=open(project);
const say=console.log;let url;console.log=x=>{url=x};
const server=serve(p);
await new Promise(r=>server.on('listening',r)); console.log=say;
const browser=await playwright().launch({executablePath:chrome});
try{
 const page=await browser.newPage({viewport:{width:1440,height:920}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 page.setDefaultTimeout(7000);
 await page.goto(url);
 await page.locator('nav [data-tab=cut]').click();await page.waitForSelector('.word');
 await page.waitForFunction(()=>document.querySelector('video').readyState>=2);
 const player=page.locator('video');
 await page.locator('#play').click();
 await page.waitForFunction(()=>document.querySelector('video').currentTime>.8);
 await page.locator('#play').click();
 const shot=name=>page.screenshot({path:path.join(artifacts,name+'.png'),fullPage:true});
 await shot('editor');
 const count=await page.locator('.clip').count();
 await page.locator('#split').click();assert.equal(await page.locator('.clip').count(),count+1);
 await page.locator('#undo').click();assert.equal(await page.locator('.clip').count(),count);
 const word=page.locator('.word.removed').first();if(await word.count()){
  const n=await page.locator('.word.removed').count();await word.click();assert.equal(await page.locator('.word.removed').count(),n-1);
  await page.locator('#undo').click();
 }
 const edge=await page.locator('.handle.right').first().boundingBox();
 const before=await page.locator('.clip').first().boundingBox();
 await page.mouse.move(edge.x+3,edge.y+10);await page.mouse.down();await page.mouse.move(edge.x-24,edge.y+10,{steps:4});await page.mouse.up();
 const after=await page.locator('.clip').first().boundingBox();assert(after.width<before.width);
 await page.locator('#undo').click();
 await page.locator('nav [data-tab=board]').click();await page.locator('.thumb').first().waitFor();
 await shot('storyboard');
 await page.locator('nav [data-tab=review]').click();
 await page.locator('input[aria-label="Nota neste ponto"]').fill('Verificar a luz');await page.getByText('Adicionar',{exact:true}).click();
 assert.equal(await page.locator('.note').count(),1);
 await page.locator('#undo').click();
 await page.locator('nav [data-tab=cut]').click();
 if(process.env.LUME_TEST_SAVE==='1'){
  await page.locator('#save').click();await page.waitForFunction(()=>document.querySelector('#save').disabled);
  assert.equal(open(project).edit.revision,p.edit.revision+1);
  await page.locator('#actions button').first().click();await page.waitForSelector('.thumb');
  await page.locator('#actions button').first().click();await page.waitForSelector('input[aria-label="Nota neste ponto"]');
 }
 const denied=await fetch(url+'save',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(denied.status,409);
 await page.setViewportSize({width:390,height:844});await page.locator('nav [data-tab=cut]').click();await shot('mobile');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('playback, split, undo, restore, drag, storyboard, notes, local-only writes, mobile · OK');
}finally{await browser.close();server.close()}
