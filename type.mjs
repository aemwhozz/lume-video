import {lang} from './language.mjs';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('./typefaces/',import.meta.url));
export const library=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
export const world=JSON.parse(fs.readFileSync(path.join(dir,'world.json'),'utf8'));
const coverage=JSON.parse(fs.readFileSync(path.join(dir,'coverage.json'),'utf8'));
const cache=new Map();
const rt=process.env.LUME_RUNTIME||path.join(os.homedir(),process.platform==='win32'?'AppData/Local/LumeVideo/runtime':'.local/share/lume-video/runtime');
export const worldDir=process.env.LUME_FONT_DIR||path.join(rt,'world');
const locations=new Map(world.map(f=>[f.id,f.external?path.join(worldDir,f.sha256+'.ttf'):path.join(dir,'world',f.id+'.ttf')]));
export function typeFile(id){
 if(locations.has(id))return locations.get(id);
 const item=library.find(f=>f.id===id);
 if(!item)throw Error('Tipo de letra desconhecido.');
 return path.join(dir,item.id+'.ttf');
}
export function supportCatalog(){
 return world.map(f=>({family:f.family,source:f.source,license:'OFL-1.1',notice:path.join(dir,'world',f.id+'.OFL.txt'),installed:fs.existsSync(typeFile(f.id))}));
}
export function catalog(){
 return library.map(({family,id,source,weight})=>({family,weight,source,license:'OFL-1.1',notice:path.join(dir,id+'.OFL.txt')}));
}
function embedded(f){
 if(!cache.has(f.id)){
  const bytes=fs.readFileSync(typeFile(f.id));
  if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('A fonte '+f.family+' foi alterada. Reinstala a biblioteca.');
  if(f.external)return 'data:font/ttf;base64,'+bytes.toString('base64');
  cache.set(f.id,'data:font/ttf;base64,'+bytes.toString('base64'));
 }
 return cache.get(f.id);
}
export function selection(style){
 return [...library,...world].filter(f=>[style.titleFont,style.captionFont,style.monoFont].includes(f.family));
}
export function fontStamp(style){return selection(style).map(f=>f.sha256)}
function face(f,src){
 return '@font-face{font-family:"'+f.family+'";src:url("'+src+'") format("truetype");font-style:normal;font-weight:'+f.weight+';font-display:block}';
}
export function typeCSS(style,more=[]){
 return (style?[...new Set([...selection(style),...more])]:[...library,...world]).map(f=>face(f,style?embedded(f):'type-'+f.id+'.ttf')).join('\n');
}
function has(id,n){
 const intervals=coverage[id];
 let a=0,b=intervals.length/2;
 while(a<b){
  const i=(a+b)>>>1;
  if(n<intervals[2*i])b=i;
  else if(n>intervals[2*i+1])a=i+1;
  else return true;
 }
 return false;
}
const han=['jp','kr','sc','tc','hk'].map(k=>'notosans'+k);
function regional(text,locale){
 const tag=new Intl.Locale(locale);
 if(tag.language==='ja'||tag.script==='Jpan')return han[0];
 if(tag.language==='ko'||tag.script==='Kore')return han[1];
 if(tag.region==='HK'||tag.region==='MO')return han[4];
 if(tag.maximize().script==='Hant')return han[3];
 if(tag.language==='zh'||tag.script==='Hans')return han[2];
 return /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)?han[0]:/\p{Script=Hangul}/u.test(text)?han[1]:han[2];
}
const code=n=>'U+'+n.toString(16).toUpperCase().padStart(4,'0');
// Resolve against cmap, not document.fonts.check (which accepts system substitutions).
export function typography(style,values,language){
 const locale=lang.locale(language),text=values.filter(Boolean).join('\n').normalize('NFC');
 const primary=selection(style),ids=new Set(),missing=[],unavailable=[];
 const zone=regional(text,locale);
 const order=['notosans','notosansarabic','notosanshebrew','notosansdevanagari','notosansbengali','notosansthai','notosansethiopic','notoseriftibetan','notoemoji','notosanssymbols','notosanssymbols2','notosansmath'];
 const first=new Set(order);
 const sorted=[...order,...world.map(f=>f.id).filter(id=>!first.has(id)&&!han.includes(id))];
 for(const c of new Set(text)){
  if(/[\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}]/u.test(c))continue;
  const n=c.codePointAt(0);
  if(n<127||primary.length>=1&&primary.every(f=>has(f.id,n))&&primary.some(f=>f.family===style.titleFont)&&primary.some(f=>f.family===style.captionFont))continue;
  const local=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff00-\uffef\u30fc]/u.test(c);
  const preferences=local?[zone,...han,...sorted]:sorted;
  const id=preferences.find(k=>has(k,n));
  if(id)ids.add(id);
  else if(!primary.some(f=>has(f.id,n)))missing.push(code(n));
 }
 const preferred=['notosans',zone,...sorted,...han];
 const wanted=[...new Set(preferred)].filter(id=>ids.has(id)).map(id=>world.find(f=>f.id===id));
 const available=wanted.filter(f=>{if(fs.existsSync(typeFile(f.id)))return true;unavailable.push(f.family);return false});
 return {locale,rtl:values.filter(t=>t&&lang.direction(t)==='rtl').length,
  families:available.map(f=>f.family),unavailable,missing,review:!!(missing.length||unavailable.length)};
}
// Include only the target writing system in a portable, offline studio page.
export function studioType(tag,sample=''){
 const locale=lang.locale(tag),script=new Intl.Locale(locale).maximize().script;
 let probe=({Hans:'月',Hant:'月',Jpan:'月',Kore:'달',Latn:'ă',Arab:'ع',Tibt:'བ',Deva:'अ'})[script];
 if(!probe&&script){
  try{
   const re=new RegExp('\\p{Script='+script+'}','u');
   search:for(const f of world){
    const r=coverage[f.id];
    for(let i=0;i<r.length;i+=2){
     for(let k=r[i];k<=r[i+1];k++){
      const c=String.fromCodePoint(k);
      if(re.test(c)&&/\p{L}/u.test(c)){probe=c;break search}
     }
    }
   }
  }catch{/* Composite scripts can still be matched from a supplied title. */}
 }
 const report=typography({},[sample,locale==='und'?'':probe],locale);
 report.rtl=+(lang.direction(sample)==='rtl');return report;
}
export function fallbacks(report){return report.families.map(family=>world.find(f=>f.family===family))}
export function stack(report){return [...report.families.map(name=>'"'+name+'"'),'sans-serif'].join(',')}
export async function mountType(page,style,report={families:[]}){
 const extra=fallbacks(report),fonts=[...new Set([...selection(style),...extra])];
 if(!fonts.length)return [];
 await page.addStyleTag({content:typeCSS(style,extra)});
 return page.evaluate(async names=>{
  for(const family of names){
   const loaded=await document.fonts.load('400 42px "'+family+'"');
   if(!loaded.length)throw Error('Fonte indisponível · '+family);
  }
  await document.fonts.ready;return names;
 },fonts.map(f=>f.family));
}
