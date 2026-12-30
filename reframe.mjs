import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {app,ff,py,open,board,check,run,write,asset} from './core.mjs';
import {apply} from './agent.mjs';

export function reframe(root,opt={}){
 const p=typeof root==='string'?open(root):root;
 const fps=Number(opt.fps??2);
 const smooth=Number(opt.smooth??0.75);
 check(Number.isFinite(fps)&&fps>=0.2&&fps<=10,'fps must be between 0.2 and 10.');
 check(Number.isFinite(smooth)&&smooth>=0&&smooth<=0.95,'smooth must be between 0 and 0.95.');
 const beats=board(p);
 const targetBeats=opt.beat?beats.filter(b=>b.id===opt.beat):beats;
 check(targetBeats.length>0,'No matching shots to reframe.');
 const modelPath=path.join(app,'models','yunet-face.onnx');
 const tmpShots=p.f('cache','reframe-'+randomUUID()+'.json');
 write(tmpShots,targetBeats.map(b=>{
  const bFile=b.asset&&!b.missing?asset(p.root,'B-roll',b.asset):null;
  const bStart=bFile?b.offset||0:b.start;
  const bEnd=bFile?bStart+(b.frames/p.cfg.fps)*(b.speed||1):b.end;
  return {id:b.id,start:bStart,end:bEnd,...(bFile?{video:bFile}:{})};
 }));
 let result;
 try{
  const args=[path.join(app,'reframe.py'),ff,p.raw,'--shots',tmpShots,'--fps',String(fps),'--smooth',String(smooth)];
  if(fs.existsSync(modelPath))args.push('--model',modelPath);
  result=JSON.parse(run(py,args));
 }finally{
  if(fs.existsSync(tmpShots))fs.unlinkSync(tmpShots);
 }
 const operations=result.shots.map(s=>({op:'set',id:s.id,fields:{focus:s.focus}}));
 const out={revision:p.edit.revision,model:result.model,shots:result.shots,operations};
 if(opt.apply){
  const rev=opt.revision!==undefined?Number(opt.revision):p.edit.revision;
  out.applied=apply(p,{revision:rev,operations},!!opt['dry-run']);
 }
 return out;
}
