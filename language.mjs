// Shared by Node, the offline canvas, the studio and the browser editor.
// Keep all dependencies inside the factory so exporting a film needs no network.
export function languageKit(){
 const splitters=new Map();
 const tight=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\u30fc]/u;
 const joined=/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u;
 const rtl=/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;
 const close=/^[\p{Pe}\p{Pf},.!?:;%…、。！，．：；？،؛؟۔।॥，ๆ]/u;
 const open=/[\p{Ps}\p{Pi}¿¡]$/u;
 function locale(input){
  if(!input||input==='auto')return 'und';
  try{return Intl.getCanonicalLocales(String(input).trim().replaceAll('_','-'))[0]||'und'}
  catch{throw Error('Código de idioma inválido. Usa auto ou uma etiqueta como pt-PT, ar ou zh-Hant.')}
 }
 function split(text,unit='grapheme',lang){
  const id=locale(lang),key=id+'/'+unit;
  if(!splitters.has(key)){
   if(splitters.size>64)splitters.clear();
   splitters.set(key,new Intl.Segmenter(id==='und'?undefined:id,{granularity:unit}));
  }
  return Array.from(splitters.get(key).segment(text),x=>x.segment);
 }
 const length=text=>split(text).length;
 const direction=text=>rtl.test(text.match(/\p{L}/u)?.[0]||'')?'rtl':'ltr';
 const natural=text=>joined.test(text)||rtl.test(text)||/[\u200c\u200d\p{Extended_Pictographic}]/u.test(text);
 const sentence=text=>/[.!?…。！？؟۔।॥።။։][\p{Pe}\p{Pf}"'」』]*$/u.test(text);
 function words(items){
  let result='',previous='';
  for(const item of items){
   const s=typeof item==='string'?item:item.text;
   if(!s)continue;
   const a=Array.from(previous).at(-1)||'',b=Array.from(s)[0];
   const attach=close.test(s)||open.test(previous)||/^[\p{M}\u200d\u200c]/u.test(s)||/[\u200c\u200d]$/u.test(previous);
   const compact=tight.test(a)||tight.test(b)||/[、。！？]/u.test(a);
   const gap=item.spaceBefore??!compact;
   result+=(result&&!attach&&gap?' ':'')+s;
   previous=s;
  }
  return result;
 }
 // Accent-insensitive Latin search must not erase vowel signs in Indic scripts.
 function search(text){
  return text.normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
   .toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
 }
 function lines(raw,lang,max,measure,single=false){
  if(single||measure(raw)<=max)return [raw];
  const parts=split(raw,'word',lang),out=[];
  let row='',gap='';
  function put(word){
   const next=row+gap+word;
   if(row&&measure(next)>max&&!close.test(word)&&!open.test(row)){out.push(row);row=word}
   else row=next;
   gap='';
  }
  for(const part of parts){
   if(/^\s+$/u.test(part)){if(row)gap+=part;continue}
   // Preserve joining and complex clusters even when scaling long words.
   if(tight.test(part)&&measure(part)>max)for(const ch of split(part))put(ch);
   else put(part);
  }
  return [...out,row];
 }
 function units(text){
  return split(text).reduce((total,c)=>total+(tight.test(c)||/\p{Script=Hangul}|\p{Extended_Pictographic}/u.test(c)?1.8:1),0);
 }
 const longest=text=>Math.max(1,...(tight.test(text)?split(text,'word'):text.split(/\s+/)).map(units));
 return {locale,split,length,direction,natural,sentence,words,search,lines,units,longest};
}
export const lang=languageKit();
export function speechCode(value){
 const code=lang.locale(value).split('-')[0];
 return code==='und'?'auto':code;
}
