// Run against an approved synthetic test project only. Changes no project decisions.
import assert from 'node:assert/strict';
import {playwright,chrome,open,board,gates,defaults} from '../core.mjs';
import {serve} from '../server.mjs';
import {measure} from '../preview.mjs';
import {shapes,blueprint} from '../layouts.mjs';
import {social} from '../social.mjs';
import path from 'node:path';

const p=open(process.argv[2]);
assert.ok(gates(p).final);
const say=console.log;let url;console.log=x=>{url=x};
const server=serve(p);
await new Promise(r=>server.on('listening',r));console.log=say;
const browser=await playwright().launch({executablePath:chrome});
try{
 const page=await browser.newPage({viewport:{width:1440,height:950}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.click('nav [data-tab="cut"]');await page.waitForSelector('.word');
 await page.click('nav [data-tab="review"]');
 assert.equal(await page.locator('.social-target').count(),14);
 assert.equal(await page.getByText(/desfocado/i).count(),0);
 await page.getByRole('button',{name:'Show guides'}).click();
 await page.waitForFunction(()=>document.querySelector('.native')?.naturalHeight===1920);
 const before=await page.locator('.native').getAttribute('src');
 await page.locator('.native').scrollIntoViewIfNeeded();
 if(process.argv[3])await page.screenshot({path:path.resolve(process.argv[3])});
 await page.getByLabel('Destination',{exact:true}).selectOption('instagram-stories');
 await page.getByRole('button',{name:'Show guides'}).click();
 await page.waitForFunction(()=>document.querySelector('.native')?.naturalHeight===1920);
 assert.notEqual(await page.locator('.native').getAttribute('src'),before);
 assert.deepEqual(errors,[]);
 const b=board(p)[0];
 const L={...shapes.reels,top:47,bottom:47,shots:{[b.id]:{placement:'top'}}};
 const failure=await measure(await browser.newPage(),p,{...b,captions:true,words:[{text:'Legenda',start:b.start,end:b.end}],title:'Dois planos no mesmo enquadramento',label:'Teste de colisão',motion:'subir'},L);
 assert.ok(failure.length,'must catch collisions on a narrow canvas');
 const plan=await social(p.root,{dryRun:true});
 assert.equal(plan.plan.filter(t=>t.skip).length,0);
 const flat=await social(p.f('exports','review-'+p.edit.render.key+'.mp4'),{targets:'instagram-reels',dryRun:true,focus:'0.5,0.5'});
 assert.ok(flat.plan[0].skip);
 await assert.rejects(()=>social(p.root,{fit:'blur',dryRun:true}));
 console.log('Verified two distinct guides, '+plan.plan.length+' targets, collision detection and rejection of incompatible flat media.');
}finally{await browser.close();server.closeAllConnections();server.close()}
