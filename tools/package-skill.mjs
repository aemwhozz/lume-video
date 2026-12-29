import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const src=path.dirname(path.dirname(fileURLToPath(import.meta.url))),dest=path.resolve(process.argv[2]);
const spec=JSON.parse(fs.readFileSync(path.join(src,'release.json'),'utf8'));
if(path.basename(dest)!=='lume-video'||fs.existsSync(dest))throw Error('Usa uma pasta nova com o nome lume-video.');
fs.cpSync(path.join(src,'lume-video'),dest,{recursive:true,errorOnExist:true});
const scripts=path.join(dest,'scripts'),dir=path.join(scripts,'engine');
fs.mkdirSync(dir,{recursive:true});
for(const f of spec.files)fs.cpSync(path.join(src,f),path.join(dir,f),{recursive:true,filter:f=>!f.endsWith('.bak')});
const pkg={name:'lume-video',version:spec.version,description:'Lume Video · editor, agent skill and local CLI',private:true,bin:{lume:'scripts/cli.mjs'},engines:{node:'>=22.19.0'},repository:'github:aemwhozz/lume-video'};
fs.writeFileSync(path.join(dest,'package.json'),JSON.stringify(pkg,null,2)+'\n');
fs.copyFileSync(path.join(src,'tools','cli.mjs'),path.join(scripts,'cli.mjs'));
const bat=(f,lines)=>fs.writeFileSync(path.join(dest,f),['@echo off','setlocal','where.exe node >nul 2>&1','if errorlevel 1 (','  echo Instala o Node.js LTS 22.19 ou superior com npm.','  pause','  exit /b 1',')',...lines,''].join('\r\n'));
bat('Instalar.cmd',['node "%~dp0scripts\\engine\\install.mjs" %*','if errorlevel 1 (','  echo Verifica o Node, o Python 3.12 x64 e o Chrome ou Edge.','  pause','  exit /b 1',')','echo Lume instalado. Abre Abrir.cmd para adicionar os ficheiros.','pause']);
bat('Abrir.cmd',['node "%~dp0scripts\\engine\\abrir.mjs" "%~1"','if errorlevel 1 pause']);
bat('lume.cmd',['node "%~dp0scripts\\cli.mjs" %*','exit /b %errorlevel%']);
fs.copyFileSync(path.join(src,'tools','COMECA-AQUI.md'),path.join(dest,'COMECA-AQUI.md'));
const base='https://github.com/aemwhozz/lume-video/blob/v'+spec.version+'/';
const docs=fs.readFileSync(path.join(src,'README.md'),'utf8')
 .replace(/(href|src|srcset)="(?!https?:|#)([^"]+)"/g,(_,attr,file)=>attr+'="'+(attr==='href'?base:base.replace('github.com/','raw.githubusercontent.com/').replace('/blob/','/'))+file+'"')
 .replace(/\]\((?!https?:|#)([^)]+)\)/g,(_,file)=>']('+base+file+')');
// Keep previews on GitHub. Opening the package locally should never request remote images.
fs.writeFileSync(path.join(dest,'README.md'),'# Lume Video\n\n[Films and examples]('+base+'docs/GALLERY.md) · [Local installation notes](COMECA-AQUI.md)\n\n'+docs.slice(docs.indexOf('## Install')));
fs.chmodSync(path.join(scripts,'cli.mjs'),0o755);
console.log(dest);
