import fs from 'node:fs';
import path from 'node:path';
import {app,check,read,nameOK} from './core.mjs';
import {scoped} from './privacy.mjs';

// Short excerpts of CC0 recordings that ship with Lume. Sources are in examples/sounds/SOURCES.md.
const shelf=path.join(app,'examples','sounds');
const plain=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function sounds(query){
 const words=plain(query||'').split(/[^a-z0-9]+/).filter(w=>w.length>1),index=read(path.join(shelf,'index.json'));
 const list=Object.entries(index).map(([id,{seconds,hit,what,tags}])=>({id,what,seconds,peakAt:hit,tags})).map(s=>{
  const bag=plain([s.id,s.what,s.tags].join(' ')).split(/[^a-z0-9]+/);
  return {s,score:words.filter(w=>bag.some(x=>x===w||w.length>3&&x.startsWith(w))).length};
 }).filter(x=>!words.length||x.score).sort((a,b)=>b.score-a.score).map(({s:{tags,...s}})=>s);
 return {licence:'CC0 1.0, no credit required',count:list.length,sounds:list,
  next:list.length?'lume sounds add PROJECT '+list[0].id+' --json':'Nothing fits. Use the sound of the footage, ask before downloading a CC0 recording, or lume sfx for abstract movement.'};
}
/** Copy one recording into references/ of a project. Repeating it is harmless. */
export function addSound(p,id){
 check(nameOK(id||'')&&Object.hasOwn(read(path.join(shelf,'index.json')),id),'Unknown sound. Run lume sounds.');
 const {seconds,hit,what}=read(path.join(shelf,'index.json'))[id],asset=id+'.ogg',file=scoped(p.root,'references',asset),from=fs.readFileSync(path.join(shelf,asset));
 if(fs.existsSync(file))check(fs.readFileSync(file).equals(from),'references/ already has another '+asset+'.');
 else fs.writeFileSync(file,from,{flag:'wx'});
 return {id,asset,what,seconds,peakAt:hit,licence:'CC0 1.0',
  next:'{"op":"audio","id":"'+id+'","asset":"'+asset+'","at":MOMENT-'+hit+',"gainDb":-6}. Ask the person to listen.'};
}
