import {test} from 'node:test';
import assert from 'node:assert/strict';
import {suggest,normalizeWords,board,defaults,validate,validStyle} from '../core.mjs';
import {phrases,composition} from '../motion.mjs';
function lines(groups){
 return normalizeWords(groups.flatMap((line,i)=>line.split(' ').map((text,j)=>({text,start:i*3+j*.3,end:i*3+j*.3+.29}))),20);
}
test('protect opening, keep last complete repeated phrase',()=>{
 const {clips}=suggest(lines(['Este é o início.','É esta a ideia.','É esta a ideia.']),8,[]);
 assert.deepEqual(clips.map(x=>x.id),['b00001','b00009']);
});
test('hold an intentional pause while trimming a neutral gap',()=>{
 const cut=x=>suggest(lines([x,'E continuamos.']),5,[]).clips;
 for(const line of ['Escuta o silêncio.','Listen to the silence.']){
  const c=cut(line);assert.equal(c[0].end,c[1].start);
 }
 const c=cut('Vamos ver.');assert(c[0].end<c[1].start);
});
test('recognize a partial restart and preserve a named hook',()=>{
 const words=lines(['Começo aqui.','Eu gosto','Eu gosto de cinema.']);
 assert.equal(suggest(words,9,[]).clips.length,2);
 assert.equal(suggest(words,9,[],'Eu gosto').clips.length,3);
});
test('reject overlap and unsafe asset paths',()=>{
 const e={clips:[{id:'a',start:0,end:2},{id:'b',start:1,end:3}],style:defaults,designs:{},notes:[]};
 const p={cfg:{duration:4},root:process.cwd()};assert.throws(()=>validate(e,p));
 e.clips.pop();e.designs={a:{asset:'../out.mp4'}};assert.throws(()=>validate(e,p));
});
test('persist only the template fields',()=>{
 const style=validStyle({...defaults,logo:'x.png',notes:['private'],raw:'file'});
 assert.deepEqual(style,defaults);
});
test('retime captions and anchors on source trims',()=>{
 const words=lines(['Filme original.','Muito bem.']);
 const b=board({words,cfg:{fps:24},edit:{style:defaults,designs:{},clips:[{id:'stable',start:2.75,end:4}]}})[0];
 assert.equal(b.id,'stable');assert.equal(b.at,0);assert.equal(b.anchor,'w00003');assert.equal(phrases(b,24)[0].startMs,250);
});
test('escape user content inside generated HTML',()=>{
 const html=composition({w:1280,h:720,frames:24,fps:24,title:'</div><script>test</script>',label:'',s:defaults,ratio:1,size:36,captions:[],motion:'fixo',tint:'#eeeeee'});
 assert(!html.includes('<script>test'));assert(html.includes('&lt;script&gt;'));
});
