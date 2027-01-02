import path from 'node:path';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {app,py,video,input,write,check} from './core.mjs';
import {childEnv,scoped} from './privacy.mjs';

function source(file){
 check(typeof file==='string'&&file.length,'Indica um ficheiro de áudio ou vídeo.');
 const name=path.resolve(file);
 check(fs.statSync(scoped(path.dirname(name),path.basename(name)),{throwIfNoEntry:false})?.isFile(),'Usa um ficheiro local.');
 return name;
}
export function cues(file,opt={}){
 const fps=Number(opt.fps??30),duration=Number(opt.duration??10),start=Number(opt.start??0);
 check(Number.isInteger(fps)&&fps>=1&&fps<=60&&duration>0&&duration<=60&&start>=0&&start<=86400,'Escolhe entre 1 e 60 fps e um excerto de até 60 s.');
 const pcm=video([...input(source(file)),'-ss',start,'-t',duration,'-map','0:a:0','-vn','-ar',48000,'-ac',1,'-f','f32le','pipe:1'],app,true);
 check(pcm.length>0,'Escolhe um excerto com som.');
 const proc=spawnSync(py,['-I',path.join(app,'cues.py'),String(fps)],{input:pcm,encoding:'utf8',maxBuffer:12*1024**2,env:childEnv(),windowsHide:true});
 check(!proc.error&&proc.status===0,'Confirma o Python e o NumPy da instalação do Nooncut.');
 return {start,seconds:pcm.length/192000,unit:'relative to excerpt, normalized bands, transient candidates only',...JSON.parse(proc.stdout)};
}

// Export editable sources only. Rendering is explicit and runs from the new folder.
export function scene(folder,opt={}){
 check(folder,'Escolhe uma pasta nova.');
 const target=path.resolve(folder),title=(opt.title??'Nooncut').trim();
 check(title&&title.length<=32&&!/[\x00-\x1f]/.test(title),'Escolhe um nome curto.');
 check(!fs.existsSync(target),'A pasta já existe. Usa outra para preservar o trabalho anterior.');
 const file=opt.music?source(opt.music):null;
 const timed=file?cues(file,{duration:10}):null;
 const levels=timed?.levels||[];
 while(levels.length<300)levels.push(Array(47).fill(0));
 fs.mkdirSync(target,{mode:0o700});
 write(path.join(target,'.gitignore'),'*\n');
 if(file)video([...input(file),'-map','0:a:0','-vn','-map_metadata','-1','-t',10,'-af','apad=whole_dur=10','-ar',48000,'-ac',2,'-c:a','pcm_s24le',path.join(target,'mix.wav')]);
 write(path.join(target,'levels.json'),levels);
 write(path.join(target,'scene.json'),{title,audio:!!file});
 for(const [from,to] of [['studio-camera.mjs','render.mjs'],['studio.glsl','scene.glsl']])
  fs.copyFileSync(path.join(app,from),path.join(target,to),fs.constants.COPYFILE_EXCL);
 return {folder:target,fictional:true,subject:'Nooncut Model 01',editable:['render.mjs','scene.glsl','scene.json','levels.json'],seconds:10,fps:30,audio:!!file,
  next:'After reviewing the source, use node render.mjs test, draft or master in this folder with Nooncut installed. Replace the example geometry and camera path to match the approved subject.'};
}
