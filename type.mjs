import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('./typefaces/',import.meta.url));
export const library=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const cache=new Map();
export function typeFile(id){
 const item=library.find(f=>f.id===id);
 if(!item)throw Error('Tipo de letra desconhecido.');
 return path.join(dir,item.id+'.ttf');
}
export function catalog(){
 return library.map(({family,id,source,weight})=>({family,weight,source,license:'OFL-1.1',notice:path.join(dir,id+'.OFL.txt')}));
}
function embedded(f){
 if(!cache.has(f.id)){
  const bytes=fs.readFileSync(typeFile(f.id));
  if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('A fonte '+f.family+' foi alterada. Reinstala a biblioteca.');
  cache.set(f.id,'data:font/ttf;base64,'+bytes.toString('base64'));
 }
 return cache.get(f.id);
}
export function selection(style){
 return library.filter(f=>[style.titleFont,style.captionFont,style.monoFont].includes(f.family));
}
export function fontStamp(style){return selection(style).map(f=>f.sha256)}
export function typeCSS(style){
 return (style?selection(style):library).map(f=>'@font-face{font-family:"'+f.family+'";src:url("'+(style?embedded(f):'type-'+f.id+'.ttf')+'") format("truetype");font-style:normal;font-weight:'+f.weight+';font-display:block}').join('\n');
}
export async function mountType(page,style){
 const fonts=selection(style);
 if(!fonts.length)return [];
 await page.addStyleTag({content:typeCSS(style)});
 return page.evaluate(async names=>{
  for(const family of names){
   const loaded=await document.fonts.load('400 42px "'+family+'"','Vídeo · Às mãos de quem cria');
   if(!loaded.length)throw Error('Fonte indisponível · '+family);
  }
  await document.fonts.ready;return names;
 },fonts.map(f=>f.family));
}
