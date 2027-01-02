import fs from 'node:fs';
import path from 'node:path';
import {digest,mkdir} from './core.mjs';

// The skill was called lume-video. Two skills for the same editor confuse an agent, so the old one leaves its folder.
// It is moved, never deleted, and only when nobody changed it.
function files(dir,sub=''){
 return fs.readdirSync(path.join(dir,sub),{withFileTypes:true}).flatMap(d=>{
  const name=path.join(sub,d.name);
  if(d.isDirectory())return files(dir,name);
  return d.name.endsWith('.bak')?[]:[d.isFile()?name:null];
 });
}
/** Moves `old` to `aside` when every file in it is the one the installer put there, as kept in `original`. */
export function retire(old,original,aside){
 if(!fs.existsSync(old))return 'none';
 const same=!fs.lstatSync(old).isSymbolicLink()&&fs.existsSync(original)&&files(old).every(f=>f&&fs.existsSync(path.join(original,f))&&digest(path.join(old,f))===digest(path.join(original,f)));
 if(!same||fs.existsSync(aside))return 'kept';
 mkdir(path.dirname(aside));
 try{fs.renameSync(old,aside)}catch{return 'kept'}
 return 'moved';
}
