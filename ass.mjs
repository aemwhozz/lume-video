import path from 'node:path';

export function assColor(hex='#ffffff',alpha=1){
 const clean=String(hex).replace(/^#/,'');
 const r=clean.slice(0,2).toUpperCase();
 const g=clean.slice(2,4).toUpperCase();
 const b=clean.slice(4,6).toUpperCase();
 const a=Math.round((1-Math.max(0,Math.min(1,alpha)))*255).toString(16).padStart(2,'0').toUpperCase();
 return `&H${a}${b}${g}${r}`;
}

export function assTime(ms){
 const totalCs=Math.max(0,Math.round(ms/10));
 const cs=totalCs%100;
 const totalSec=Math.floor(totalCs/100);
 const s=totalSec%60;
 const totalMin=Math.floor(totalSec/60);
 const m=totalMin%60;
 const h=Math.floor(totalMin/60);
 return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
}

export function escapeAss(text){
 return String(text)
  .replaceAll('\\','\\\\')
  .replaceAll('{','\\{')
  .replaceAll('}','\\}')
  .replace(/\r?\n/g,'\\N');
}

export function buildAss(x){
 const {w,h,s,box,captions=[]}=x;
 const fontName=s?.captionFont||'Arial';
 const baseSize=captions[0]?.size||Math.round((h>w?42:34)*Math.min(w/1280,h/720));
 const primary=assColor(s?.ink||'#f2f0eb',1);
 const back=assColor(s?.paper||'#121212',0.92);
 const marginL=box?Math.round(w*box.left/100):Math.round(w*0.06);
 const marginR=box?Math.round(w*box.right/100):Math.round(w*0.06);
 const marginV=box?Math.round(h*box.bottom/100):Math.round(h*(h>w?0.22:0.09));
 const outline=Math.max(6,Math.round(baseSize*0.24));
 const lines=[
  '[Script Info]',
  'ScriptType: v4.00+',
  `PlayResX: ${w}`,
  `PlayResY: ${h}`,
  'WrapStyle: 2',
  'ScaledBorderAndShadow: yes',
  '',
  '[V4+ Styles]',
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  `Style: Cap,${fontName},${baseSize},${primary},${primary},${back},${back},-1,0,0,0,100,100,0,0,3,${outline},0,2,${marginL},${marginR},${marginV},1`,
  '',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
 ];
 for(const c of captions){
  const fsTag=c.size?`{\\fs${Math.round(c.size)}}`:'';
  lines.push(`Dialogue: 0,${assTime(c.startMs)},${assTime(c.endMs)},Cap,,0,0,0,,${fsTag}${escapeAss(c.text)}`);
 }
 return lines.join('\n')+'\n';
}

function escapeFilterPath(filePath){
 return path.resolve(filePath)
  .replaceAll('\\','/')
  .replaceAll(':','\\:')
  .replaceAll("'","'\\\\\\''");
}

export function assFilter(assFile,fontsDir){
 const file=escapeFilterPath(assFile);
 if(fontsDir){
  const dir=escapeFilterPath(fontsDir);
  return `ass=filename='${file}':fontsdir='${dir}'`;
 }
 return `ass=filename='${file}'`;
}
