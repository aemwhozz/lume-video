import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app} from './core.mjs';
let item=process.argv[2];
if(!item){
 const script="Add-Type -AssemblyName System.Windows.Forms; [Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $d=New-Object System.Windows.Forms.OpenFileDialog; $d.Title='Lume | Escolhe uma gravação ou project.json'; $d.Filter='Vídeo ou projeto|*.mp4;*.mov;*.webm;*.mkv;*.m4v;project.json'; if($d.ShowDialog() -eq 'OK'){[Console]::WriteLine($d.FileName)}";
 item=spawnSync('powershell.exe',['-NoProfile','-STA','-Command',script],{encoding:'utf8',windowsHide:true}).stdout?.trim();
 if(!item)process.exit(0);
}
item=path.resolve(item);
let folder=item;
function cli(args){
 const r=spawnSync(process.execPath,[path.join(app,'lume.mjs'),...args],{stdio:'inherit'});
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
