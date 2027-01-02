import {childEnv} from './privacy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app} from './core.mjs';
let item=process.argv[2];
if(!item){cli(['start','--open']);process.exit(0)}
item=path.resolve(item);
let folder=item;
function cli(args){
 const r=spawnSync(process.execPath,[path.join(app,'nooncut.mjs'),...args],{stdio:'inherit',env:childEnv(process.env,{engine:true})});
 if(r.status!==0)process.exit(1);
}
if(!fs.statSync(item).isDirectory()){
 if(path.basename(item)==='project.json')folder=path.dirname(item);
 else{
  const p=path.parse(item);
  folder=path.join(p.dir,'videos',p.name);
  let i=2;while(fs.existsSync(folder))folder=path.join(p.dir,'videos',p.name+'-'+i++);
  cli(['init',folder,item]);cli(['rough',folder]);
 }
}
cli(['serve',folder,'--open']);
