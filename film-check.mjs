import fs from 'node:fs';
import path from 'node:path';
import {check,input,media,mkdir,sec,video} from './core.mjs';

const fps=30,offsets=[-1,0,Math.round(.35*fps),Math.round(.85*fps)];
// Balance the select expression so a long film does not exhaust FFmpeg's parser.
function selection(indices){
 if(indices.length===1)return 'eq(n,'+indices[0]+')';
 const middle=indices.length>>1;
 return '('+selection(indices.slice(0,middle))+'+'+selection(indices.slice(middle))+')';
}

function contact(tmp,out,rows,index,w,h){
 const pad=36,tileW=w+8,tileH=h+pad;
 const refs=rows.flatMap(row=>row.samples.map(n=>"file 'shot-"+String(index.get(n)).padStart(4,'0')+".jpg'"));
 fs.writeFileSync(path.join(tmp,'images.txt'),refs.join('\n')+'\n');
 // Keep label text inert. No untrusted strings go into the filter graph.
 const labels=[
  '[Script Info]','ScriptType: v4.00+','PlayResX: '+4*tileW,'PlayResY: '+rows.length*tileH,
  '[V4+ Styles]','Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  'Style: QA,Arial,17,&H00F6F2EA,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1',
  '[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
 ];
 rows.forEach(({id,samples},i)=>samples.forEach((n,j)=>{
  const x=j*tileW+5,y=i*tileH+8;
  const prefix=w<110?'':!j?id.replace(/[^A-Za-z0-9_-]/g,'').slice(0,Math.min(15,Math.floor((w-106)/9)))+'  ':i&&j===1?'IN   ':'';
  const text=prefix+(n/fps).toFixed(3)+' s';
  labels.push('Dialogue: 0,0:00:00.00,0:00:02.00,QA,,0,0,0,,{\\pos('+x+','+y+')\\fs'+(w<210?14:17)+(i&&j===1?'\\c&H9EC8EB&':'')+'}'+text);
 }));
 fs.writeFileSync(path.join(tmp,'labels.ass'),labels.join('\n')+'\n');
 const base='pad='+tileW+':'+tileH+':4:32:color=0x121418,tile=4x'+rows.length+',setpts=PTS-STARTPTS';
 const make=vf=>video(['-f','concat','-safe',1,'-i','images.txt','-vf',vf,'-frames:v',1,'-q:v',2,'joins.jpg'],tmp);
 let labelled=true;
 try{make(base+',ass=labels.ass')}
 catch(err){
  if(!/No such filter.*ass|Error initializing filter.*ass/i.test(err.message))throw err;
  make(base);labelled=false;
 }
 fs.renameSync(path.join(tmp,'joins.jpg'),path.join(out,'joins.jpg'));
 return labelled;
}

// A physical frame number is authoritative. Never seek to a rounded chapter
// time when the required pair can differ by only one frame.
export function filmCheck(review,timeline,out){
 check(Array.isArray(timeline)&&timeline.length>=1&&timeline.length<=90,'A prova exige 1 a 90 planos.');
 const m=media(review),v=m.streams.find(s=>s.codec_type==='video'),a=m.streams.find(s=>s.codec_type==='audio');
 const [num,den]=String(v?.avg_frame_rate).split('/').map(Number);
 check(v&&den>0&&num/den===fps,'A prova exige vídeo a 30 fps.');
 let expected=0;
 const rows=timeline.map(({at,id,duration},i)=>{
  const first=Math.round(at*fps),count=Math.round(duration*fps);
  check(first===expected&&count>=1&&Math.abs(count-duration*fps)<.001,'A cronologia tem um intervalo inválido.');
  expected+=count;
  // The opening row starts at frame zero and ends at its last frame.
  const samples=i?offsets.map(x=>first+x):[0,offsets[2],offsets[3],count-1].map(x=>Math.min(x,count-1));
  return {id:String(id),samples};
 });
 check(expected<=36000&&+v.nb_frames===expected,'A contagem de fotogramas diverge da montagem.');
 for(const row of rows)row.samples=row.samples.map(n=>Math.min(n,expected-1));
 const selected=[...new Set(rows.flatMap(r=>r.samples))].sort((a,b)=>a-b);
 const index=new Map(selected.map((n,i)=>[n,i]));
 const ratio=v.width/v.height;
 const h=2*Math.floor(Math.min(384,384/ratio,Math.floor(15600/rows.length)-36)/2),w=2*Math.round(h*ratio/2);
 check(w>0&&h>0,'Proporção de vídeo inválida.');
 mkdir(out);
 const tmp=fs.mkdtempSync(path.join(out,'.joins-'));
 try{
  // One decode for the whole film. Inspect all frames at low resolution,
  // then resize only selected frames for the contact sheet.
  const graph='[0:v:0]trim=end_frame='+(expected+1)+',split[all][proof];'+
   '[all]scale=160:90:out_range=full,format=yuv420p,blackframe=amount=0:threshold=8,'+
   'metadata=mode=print:key=lavfi.blackframe.pblack:file=black.txt,nullsink;'+
   "[proof]select='"+selection(selected)+"',scale="+w+':'+h+',setsar=1[images]';
  video([...input(review),'-filter_complex',graph,'-map','[images]','-fps_mode','passthrough','-q:v',2,'-start_number',0,'shot-%04d.jpg'],tmp);
  const log=fs.readFileSync(path.join(tmp,'black.txt'),'utf8');
  let frames=0,blackFrames=0,rangeCount=0,range,firstFrame;
  const blackRanges=[];
  for(const match of log.matchAll(/frame:(\d+)\s+pts:\s*-?\d+\s+pts_time:([\d.e+-]+)\s+lavfi\.blackframe\.pblack=(\d+)/g)){
   const n=Number(match[1]),t=Number(match[2]),blackPercent=Number(match[3]);
   check(n===frames&&Math.abs(t-n/fps)<.01,'Cadência irregular na prova de vídeo.');
   if(n===0)firstFrame={at:t,blackPercent,suspect:blackPercent>=99};
   frames++;
   if(blackPercent<99){range=null;continue}
   blackFrames++;
   if(!range){
    range={first:n,last:n,at:sec(n/fps),frames:0};
    rangeCount++;
    if(blackRanges.length<24)blackRanges.push(range);
   }
   range.last=n;range.frames++;
  }
  check(firstFrame&&frames===expected&&fs.readdirSync(tmp).filter(f=>/^shot-\d+\.jpg$/.test(f)).length===selected.length,'A descodificação da prova ficou incompleta.');
  const labelled=contact(tmp,out,rows,index,w,h);
  const duration=Number(v.duration),audioDuration=a?Number(a.duration):null;
  return {sheet:'joins.jpg',labelled,joins:rows.length-1,offsetFrames:offsets,frames,fps,duration,expectedDuration:expected/fps,
   audioDuration,driftMs:a?sec(Math.abs(duration-audioDuration)*1000):null,firstFrame,blackFrames,rangeCount,blackRanges,
   note:'A primeira linha mostra a abertura. As restantes mostram cada corte. Revê os intervalos com pelo menos 99% dos píxeis abaixo de 8/255 na amostra de luminância. São apresentados até 24 intervalos.'};
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
