import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lang,speechCode} from '../language.mjs';
import {studioType,typeFile,supportCatalog,world,typography} from '../type.mjs';
import {board,defaults,digest,normalizeWords,suggest} from '../core.mjs';
import {phrases,props,composition} from '../motion.mjs';
import {storyboard} from '../showcase.mjs';
import {kinetics} from '../kinetic.mjs';

test('language tags preserve written region and use base codes only for speech',()=>{
 assert.equal(lang.locale('zh_hant_hk'),'zh-Hant-HK');
 assert.equal(speechCode('pt-PT'),'pt');
 assert.equal(speechCode('ar-EG'),'ar');
 assert.equal(speechCode('auto'),'auto');
 assert.throws(()=>lang.locale('"/><script>'));
});
test('word boundaries, punctuation and marks survive hooks, editing and timed captions',()=>{
 assert.equal(lang.words(['¿','Qué','tal','?']),'¿Qué tal?');
 assert.equal(lang.words(['看','见','月亮','。']),'看见月亮。');
 assert.equal(lang.words(['안녕','세계','!']),'안녕 세계!');
 assert.equal(lang.words(['سلام','دنیا','؟']),'سلام دنیا؟');
 assert.equal(lang.words(['ภาษา','ไทย',{text:'ดี',spaceBefore:true}]),'ภาษาไทย ดี');
 assert.equal(lang.words(["l’",{text:"art",spaceBefore:false}]),"l’art");
 assert.equal(lang.search('CÂMARA'),'camara');
 assert.notEqual(lang.search('दिन'),lang.search('दीन'));
 assert.notEqual(lang.search('بِ'),lang.search('بَ'));
 for(const mark of ['。','？','！','؟','।','။','።'])assert.ok(lang.sentence('abc'+mark));
 const words=normalizeWords(['月','が','見えます','。'].map((text,i)=>({start:i*.4,end:i*.4+.35,text})),2);
 const [b]=board({words,cfg:{fps:30},edit:{clips:[{id:'b',start:0,end:2}],designs:{},style:defaults}});
 assert.equal(b.line,'月が見えます。');
 assert.ok(!suggest(words,2,null,'月が').issues.some(x=>x.label.startsWith('Abertura')));
 assert.equal(phrases(b,30)[0].text,b.line);assert.equal(phrases(b,30)[0].endMs,1550);
});
test('line breaks use language boundaries and never split a grapheme',()=>{
 assert.equal(lang.length('👩🏽‍⚕️'),1);assert.equal(lang.length('e\u0301'),1);
 const t='これは月の光です。もう一度見てください。';
 const rows=lang.lines(t,'ja',6,lang.length);
 assert.ok(rows.length>1);assert.equal(rows.join(''),t);
 assert.ok(!rows.some(row=>row.startsWith('。')));
 assert.equal(lang.direction('2026 · صباح الخير'),'rtl');assert.equal(lang.direction('שלום 12:00'),'rtl');
 assert.equal(lang.direction('Nooncut بالعربية'),'ltr');
});
test('supplemental files are pinned and each face has its own source and notice',()=>{
 const list=supportCatalog();
 assert.ok(list.length>=150);
 for(const [i,f] of world.entries()){
  assert.match(f.source,/google\/fonts\/tree\/[a-f0-9]{40}\/ofl\/[a-z0-9]+$/);
  assert.match(fs.readFileSync(list[i].notice,'utf8'),/OPEN FONT LICENSE Version 1\.1/i);
  if(!f.external||list[i].installed)assert.equal(digest(typeFile(f.id)),f.sha256);
 }
 assert.throws(()=>typeFile('../../file'));
});
test('regional glyphs and unknown text have explicit preflight results',()=>{
 for(const [locale,id] of Object.entries({'ja':'JP','zh-HK':'HK','zh-Hant':'TC','zh-CN':'SC','ko':'KR'})){
  const result=typography(defaults,['月'],locale);
  assert.ok([...result.families,...result.unavailable].includes('Noto Sans '+id),locale);
 }
 assert.deepEqual(typography(defaults,['\u{10fffd}']).missing,['U+10FFFD']);
 const sample='Δοκιμή Україна Հայերեն ქართული עברית العربية فارسی اردو हिन्दी தமிழ் বাংলা ਪੰਜਾਬੀ ગુજરાતી ಕನ್ನಡ മലയാളം తెలుగు සිංහල မြန်မာ ສະບາຍດີ ไทย ខ្មែរ བོད་ አማርኛ ᏣᎳᎩ ᐃᓄᒃᑎᑐᑦ ߒߞߏ';
 assert.deepEqual(typography(defaults,[sample]).missing,[]);
});
test('portable studios include the target script and active title without inflating the RTL count',()=>{
 const info=studioType('ar','القمر');
 assert.equal(info.rtl,1);assert.deepEqual(info.families,['Noto Sans Arabic']);
 assert.ok(studioType('he').families.includes('Noto Sans Hebrew'));
 assert.ok(studioType('bn').families.includes('Noto Sans Bengali'));
});
test('HTML overlays keep logical word order and local fonts with RTL and Latin on one line',()=>{
 const title='الساعة 10:25 في Nooncut',label='שלום';
 const x=props({cfg:{width:1280,height:720,fps:30,lang:'ar-EG'},edit:{style:defaults}},
  {frames:60,title,label,captions:true,motion:'fixo',start:0,words:[{text:'ضوء',start:0,end:1.8}]});
 const html=composition(x);
 assert.match(html,/dir="rtl"/);assert.match(html,/dir="auto"/);assert.match(html,/lang="ar-EG"/);
 assert.ok(html.includes(title));assert.match(html,/Noto Sans Arabic/);assert.match(html,/Noto Sans Hebrew/);
 assert.ok(!html.includes('https://'));
});
test('a film, scene and individual text layer can use different languages',()=>{
 const s=storyboard({lang:'pt',brand:'A',scenes:[{card:'open',title:'月',duration:3,lang:'ja',id:'a',
 layers:[{kind:'text',text:'月'},{kind:'text',text:'שלום',lang:'he'}]}]});
 assert.deepEqual(s.tracks[0].map(l=>l.lang),['ja','he']);
});
test('kinetic bidi text reveals the entire shaped run instead of reordering letters',()=>{
 const rows=[];const g={save(){},restore(){},beginPath(){},rect(){},clip(){},measureText:()=>({actualBoundingBoxLeft:0,actualBoundingBoxRight:250}),fillText:s=>rows.push(s),direction:'rtl'};
 globalThis.lumeText=lang;
 try{kinetics().glyphs(g,{stagger:1},'نص 2026',0,70,'right',.5,60)}finally{delete globalThis.lumeText}
 assert.deepEqual(rows,['نص 2026']);
});
