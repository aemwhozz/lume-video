import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const src=path.dirname(path.dirname(fileURLToPath(import.meta.url))),dest=path.resolve(process.argv[2]);
const spec=JSON.parse(fs.readFileSync(path.join(src,'release.json'),'utf8'));
// Versions called Lume only accept a package named lume-video, and their instructions run `lume`. A release carries both.
const before=path.basename(dest)==='lume-video';
if(!['nooncut','lume-video'].includes(path.basename(dest))||fs.existsSync(dest))throw Error('Use a new destination folder named nooncut.');
fs.cpSync(path.join(src,'nooncut'),dest,{recursive:true,errorOnExist:true});
const scripts=path.join(dest,'scripts'),dir=path.join(scripts,'engine');
fs.mkdirSync(dir,{recursive:true});
for(const f of spec.files)fs.cpSync(path.join(src,f),path.join(dir,f),{recursive:true,filter:f=>!f.endsWith('.bak')});
const pkg={name:'nooncut',version:spec.version,description:'Nooncut · editor, agent skill and local CLI',license:'AGPL-3.0-only',private:true,bin:{nooncut:'scripts/cli.mjs',...(before?{lume:'scripts/cli.mjs'}:{})},engines:{node:'>=22.19.0'},repository:'github:aemwhozz/lume-video'};
fs.writeFileSync(path.join(dest,'package.json'),JSON.stringify(pkg,null,2)+'\n');
fs.copyFileSync(path.join(src,'LICENSE'),path.join(dest,'LICENSE'));
fs.copyFileSync(path.join(src,'tools','cli.mjs'),path.join(scripts,'cli.mjs'));
const bat=(f,lines)=>fs.writeFileSync(path.join(dest,f),['@echo off','setlocal','where.exe node >nul 2>&1','if errorlevel 1 (','  echo Install Node.js LTS 22.19 or newer with npm.','  pause','  exit /b 1',')',...lines,''].join('\r\n'));
bat('Install.cmd',['node "%~dp0scripts\\engine\\install.mjs" %*','if errorlevel 1 (','  echo Check Node.js, Python 3.12 x64, and Chrome or Edge.','  pause','  exit /b 1',')','echo Nooncut installed. Run Open.cmd to start editing.','pause']);
bat('Open.cmd',['node "%~dp0scripts\\engine\\open.mjs" "%~1"','if errorlevel 1 pause']);
for(const name of ['nooncut.cmd',...(before?['lume.cmd']:[])])bat(name,['node "%~dp0scripts\\cli.mjs" %*','exit /b %errorlevel%']);
fs.copyFileSync(path.join(src,'tools','START-HERE.md'),path.join(dest,'START-HERE.md'));
const base='https://github.com/aemwhozz/lume-video/blob/v'+spec.version+'/';
const docs=fs.readFileSync(path.join(src,'README.md'),'utf8')
 .replace(/(href|src|srcset)="(?!https?:|#)([^"]+)"/g,(_,attr,file)=>attr+'="'+(attr==='href'?base:base.replace('github.com/','raw.githubusercontent.com/').replace('/blob/','/'))+file+'"')
 .replace(/\]\((?!https?:|#)([^)]+)\)/g,(_,file)=>']('+base+file+')');
// Keep previews on GitHub. Opening the package locally should never request remote images.
fs.writeFileSync(path.join(dest,'README.md'),'# Nooncut\n\n[Films and examples]('+base+'docs/GALLERY.md) · [Local installation notes](START-HERE.md)\n\n'+docs.slice(docs.indexOf('## Install')));
fs.chmodSync(path.join(scripts,'cli.mjs'),0o755);
console.log(dest);
