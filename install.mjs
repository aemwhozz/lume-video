import {childEnv,privateDefaults,verifyRegistry,scoped} from './privacy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {retire} from './retire.mjs';
import {home,rt,py,windows,digest,check,mkdir,chrome} from './core.mjs';
privateDefaults();
const src=path.dirname(fileURLToPath(import.meta.url)),user=os.homedir(),target=path.join(home,'app');
const skillSrc=fs.existsSync(path.join(src,'nooncut','SKILL.md'))?path.join(src,'nooncut'):path.resolve(src,'../..');
const shipped=JSON.parse(fs.readFileSync(path.join(src,'release.json'),'utf8'));
function hasBin(bin,args=['--version']){
 const r=spawnSync(bin,args,{cwd:rt,stdio:'ignore',windowsHide:true,env:childEnv()});
 return !r.error&&r.status===0;
}
function command(file,args,cwd=rt){
 const r=spawnSync(file,args,{cwd,stdio:'inherit',windowsHide:true,env:childEnv()});
 if(r.error)throw r.error;check(r.status===0,file+' failed.');
}
function fetchFile(url,dest,sha){
 if(!fs.existsSync(dest)){
  // curl does not retry a connection that drops halfway, so the whole download is tried again.
  const tmp=dest+'.part',get=()=>command(windows?'curl.exe':'curl',['--disable','--fail','--location','--retry','2','--proto','=https','--proto-redir','=https','--silent','--show-error',url,'-o',tmp]);
  for(let left=3;;left--)try{get();break}catch(e){if(!left)throw e;console.log('The download of '+path.basename(dest)+' stopped. Trying again.')}
  check(digest(tmp)===sha.toLowerCase(),'Unexpected SHA-256 checksum for '+path.basename(dest));fs.renameSync(tmp,dest);
 }
 check(digest(dest)===sha.toLowerCase(),'File checksum does not match pinned version: '+dest);
}
function safeCopy(from,to){
 if(path.resolve(from)===path.resolve(to))return;
 mkdir(path.dirname(to));
 if(fs.existsSync(to)){
  check(!fs.lstatSync(to).isSymbolicLink(),'Destination is a symlink to another location.');
  if(digest(to)===digest(from))return;
  check(process.argv.includes('--update')&&fs.existsSync(path.join(home,'.lume-install')),'Existing file preserved. Pass --update to replace '+to);
  const backup=to+'.'+Date.now()+'.bak';fs.copyFileSync(to,backup,fs.constants.COPYFILE_EXCL);
 }
 fs.copyFileSync(from,to);
}
function installDir(from,to){
 mkdir(to);check(!fs.lstatSync(to).isSymbolicLink(),'Directory is a symlink to another location: '+to);
 for(const d of fs.readdirSync(from,{withFileTypes:true})){
  const s=scoped(from,d.name),t=scoped(to,d.name);
  if(d.isDirectory())installDir(s,t);else if(d.isFile()&&!d.name.endsWith('.bak'))safeCopy(s,t);
 }
}
function install(){
 check((windows&&process.arch==='x64')||(process.platform==='darwin'&&process.arch==='arm64')||(process.platform==='linux'&&process.arch==='x64'),'Installer supports Windows x64, Linux x64, and macOS ARM64.');
 if(!windows){
  const encoders=spawnSync('ffmpeg',['-hide_banner','-encoders'],{env:childEnv(),encoding:'utf8'});
  check(encoders.stdout?.includes('libx264')&&spawnSync('ffprobe',['-version'],{env:childEnv()}).status===0,'Install FFmpeg with libx264 and ffprobe.');
 }
 const [major,minor]=process.versions.node.split('.').map(Number);
 check((major>22||major===22&&minor>=19)&&chrome,'Requires Node.js 22.19+ and Chrome or Edge.');
 check(fs.existsSync(path.join(skillSrc,'SKILL.md')),'Skill source folder is incomplete. Extract the entire archive.');
 check(rt===path.join(home,'runtime'),'Unset LUME_RUNTIME before running the installer.');
 mkdir(rt);mkdir(path.join(rt,'bin'));mkdir(path.join(rt,'model'));
 const npm=path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
 verifyRegistry(JSON.parse(fs.readFileSync(path.join(src,'package-lock.json'),'utf8')));
 const deps=path.join(rt,'package-lock.json');
 if(!fs.existsSync(deps)||digest(deps)!==digest(path.join(src,'package-lock.json'))||!fs.existsSync(path.join(rt,'node_modules/.remotion/chrome-headless-shell'))){
  for(const file of ['package.json','package-lock.json'])fs.copyFileSync(path.join(src,file),path.join(rt,file));
  const flags=['ci','--ignore-scripts','--no-audit','--no-fund','--registry=https://registry.npmjs.org/'];
  if(windows)command(process.execPath,[npm,...flags]);else command('npm',flags);
  command(process.execPath,['node_modules/@remotion/cli/remotion-cli.js','browser','ensure']);
 }
 if(!fs.existsSync(py)){
  const bundled=path.join(user,'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe');
  const uvBin=windows?'uv.exe':'uv';
  if(windows&&fs.existsSync(bundled)){
   command(bundled,['-m','venv','venv']);
  }else if(windows&&hasBin('py.exe',['-3.12','--version'])){
   command('py.exe',['-3.12','-m','venv','venv']);
  }else if(!windows&&hasBin('python3.12')){
   command('python3.12',['-m','venv','venv']);
  }else if(hasBin(uvBin)){
   command(uvBin,['venv','--python','3.12','--seed','venv']);
  }else{
   check(false,'Python 3.12 (or uv) is required. Install Python 3.12 with venv, or install uv (https://docs.astral.sh/uv/) to provision Python 3.12 automatically.');
  }
 }
 command(py,['-m','pip','--isolated','install','--disable-pip-version-check','--quiet','--only-binary=:all:','--require-hashes','-r',path.join(src,windows?'requirements.txt':'posix.txt')]);
 command(py,['-m','pip','--isolated','check']);
 const zip=path.join(rt,'ffmpeg.zip');
 if(windows)for(const [file,sha] of Object.entries({'ffmpeg.exe':'ed8f66cb877087a96f5bbb40a2944f0e764f2ad8870d5cb647360d912e62bc07','ffprobe.exe':'df0199f606faa88e9ad192732a7c3987acfb647663534c297772e17730611a08'})){
  const dest=path.join(rt,'bin',file);
  if(!fs.existsSync(dest)){
   fetchFile('https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-9.1-essentials_build.zip',zip,'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd');
   command(py,['-c','import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);open(sys.argv[2],"xb").write(z.read("ffmpeg-9.1-essentials_build/bin/"+sys.argv[3]))',zip,dest,file]);
  }
  check(digest(dest)===sha,'Unexpected FFmpeg binary checksum.');
 }
 const model={'config.json':'56A6D8110D311F19C8F0471E562832C7527F146B567275BFCA59FCF7C184DA9A','tokenizer.json':'FB7B63191E9BB045082C79FD742A3106A12C99513AB30DF4A0D47FA6CB6FD0AB','vocabulary.txt':'34CE3FE1C5041027B3F8D42912270993F986DBC4BB34CF27F951E34A1E453913','model.bin':'D01C3014881C9C6F3133C182F3D2887EB6CA1C789A7538C5C007196857A0A6A9'};
 for(const [n,s] of Object.entries(model))fetchFile('https://huggingface.co/Systran/faster-whisper-base/resolve/ebe41f70d5b6dfa9166e2c581c45c9c0cfc57b66/'+n,path.join(rt,'model',n),s);
 if(!process.argv.includes('--lite')&&fs.existsSync(path.join(src,'turbo.json'))){
  mkdir(path.join(rt,'turbo'));
  const turbo=JSON.parse(fs.readFileSync(path.join(src,'turbo.json'),'utf8').replace(/^\uFEFF/,''));
  for(const [name,s] of Object.entries(turbo))fetchFile('https://huggingface.co/mobiuslabsgmbh/faster-whisper-large-v3-turbo/resolve/0a363e9161cbc7ed1431c9597a8ceaf0c4f78fcf/'+name,path.join(rt,'turbo',name),s);
 }
 const support=JSON.parse(fs.readFileSync(path.join(src,'typefaces','world.json'),'utf8'));
 mkdir(path.join(rt,'world'));
 for(const f of support.filter(f=>f.external)){
  check(/^[a-z0-9]+$/.test(f.id)&&/^[0-9a-f]{64}$/.test(f.sha256),'Invalid typeface resource metadata.');
  const ref=f.source.match(/^https:\/\/github\.com\/google\/fonts\/tree\/([0-9a-f]{40})\//);
  check(ref,'Invalid typeface commit reference.');
  const url='https://raw.githubusercontent.com/google/fonts/'+ref[1]+'/ofl/'+f.id+'/'+encodeURIComponent(f.file);
  fetchFile(url,path.join(rt,'world',f.sha256+'.ttf'),f.sha256);
 }
 safeCopy(path.join(src,'lume-scene.jsx'),path.join(rt,'lume-scene.jsx'));
 for(const name of shipped.files){
  const from=scoped(src,name),to=scoped(target,name);
  if(fs.statSync(from).isDirectory())installDir(from,to);
  else safeCopy(from,to);
 }
 function register(dest){
  safeCopy(path.join(skillSrc,'SKILL.md'),path.join(dest,'SKILL.md'));
  for(const sub of ['agents','references'])installDir(path.join(skillSrc,sub),path.join(dest,sub));
 }
 register(path.join(target,'nooncut'));
 // Gemini CLI also reads .agents/skills. A second copy in .gemini/skills shadows the same name.
 const roots=['.agents/skills','.codex/skills','.claude/skills','.cursor/skills','.gemini/antigravity/skills'];
 for(const other of ['.config/opencode/skills','.config/kilo/skills'])if(fs.existsSync(path.join(user,other)))roots.push(other);
 for(const folder of roots){
  const dest=path.join(user,folder,'nooncut');register(dest);
  console.log('Skill · '+dest);
  const old=path.join(user,folder,'lume-video');
  if(retire(old,path.join(target,'lume-video'),path.join(home,'retired',folder.replaceAll('/','_'),'lume-video'))==='kept')console.log('The old skill stays where it is. Remove it if you do not use it · '+old);
 }
 const shim=windows?'nooncut.cmd':'nooncut';
 const launcher=path.join(user,'.local','bin',shim);
 safeCopy(path.join(src,'bin',shim),launcher);
 if(!windows)fs.chmodSync(launcher,0o755);
 const inPath=dir=>process.env.PATH.split(path.delimiter).some(d=>path.relative(d,dir)==='');
 let preferred=launcher;
 const npmDir=path.join(user,'AppData','Roaming','npm');
 if(windows&&!inPath(path.dirname(launcher))&&inPath(npmDir)){
  const cli=path.join(npmDir,shim);
  if(!fs.existsSync(cli)||digest(cli)===digest(launcher)){safeCopy(launcher,cli);preferred=cli}
 }
 console.log('CLI · '+preferred);
 if(!inPath(path.dirname(preferred)))console.log('Add '+path.dirname(preferred)+' to your PATH, or run it using its full path.');
 const marker=path.join(home,'.lume-install');
 const prev=fs.existsSync(marker)?JSON.parse(fs.readFileSync(marker,'utf8')):{};
 const source=fs.existsSync(path.join(src,'.git'))?src:prev.source||'https://github.com/aemwhozz/lume-video';
 fs.writeFileSync(marker,JSON.stringify({date:new Date(),roots,version:shipped.version,source}));
 command(process.execPath,[path.join(target,'nooncut.mjs'),'doctor'],target);
}
try{install()}catch(e){console.error(e.message);process.exitCode=1}
