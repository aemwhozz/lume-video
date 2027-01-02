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

function karaokeLine(c,mode){
 const words=c.words;
 if(!Array.isArray(words)||!words.length)return escapeAss(c.text);
 const tag=mode==='karaoke'?'\\kf':'\\k';
 let cursor=c.startMs;
 const parts=[];
 for(let i=0;i<words.length;i++){
  const w=words[i];
  const wStart=Math.max(cursor,w.startMs??cursor);
  const gapCs=Math.round((wStart-cursor)/10);
  if(gapCs>0)parts.push(`{${tag}${gapCs}}`);
  const wEnd=Math.max(wStart+10,w.endMs??(wStart+100));
  const durCs=Math.max(1,Math.round((wEnd-wStart)/10));
  const cjk=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
  const prevText=i>0?words[i-1].text:'';
  const needsSpace=i>0&&(w.spaceBefore===true||(w.spaceBefore===undefined&&!cjk.test(w.text)&&!cjk.test(prevText)))&&!/^[,.;:!?%)}\]]/.test(w.text);
  parts.push(`${needsSpace?' ':''}{${tag}${durCs}}${escapeAss(w.text)}`);
  cursor=wEnd;
 }
 return parts.join('');
}

export function buildAss(x){
 const {w,h,s,box,captions=[]}=x;
 const fontName=s?.captionFont||'Arial';
 const baseSize=captions[0]?.size||Math.round((h>w?42:34)*Math.min(w/1280,h/720));
 const capStyle=s?.captionStyle||'classic';
 const isKaraoke=capStyle==='karaoke'||capStyle==='pill'||capStyle==='pop';
 const ink=assColor(s?.ink||'#f2f0eb',1);
 const primary=isKaraoke?assColor(s?.accent||'#f5c542',1):ink;
 const secondary=isKaraoke?assColor(s?.ink||'#f2f0eb',0.72):ink;
 const back=assColor(s?.paper||'#121212',capStyle==='pop'?0.75:0.92);
 const marginL=box?Math.round(w*box.left/100):Math.round(w*0.06);
 const marginR=box?Math.round(w*box.right/100):Math.round(w*0.06);
 const marginV=box?Math.round(h*box.bottom/100):Math.round(h*(h>w?0.22:0.09));
 const outline=capStyle==='pop'?Math.max(4,Math.round(baseSize*0.14)):0;
 // 4 = one box behind the whole caption. 3 paints a box per word and line, and the overlaps show as darker stripes.
 const borderStyle=capStyle==='pop'?1:4;
 const shadow=capStyle==='pop'?2:Math.max(6,Math.round(baseSize*0.24));
 const lines=[
  '[Script Info]',
  'ScriptType: v4.00+',
  `PlayResX: ${w}`,
  `PlayResY: ${h}`,
  'WrapStyle: 0',
  'ScaledBorderAndShadow: yes',
  '',
  '[V4+ Styles]',
  'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
  `Style: Cap,${fontName},${baseSize},${primary},${secondary},${back},${back},-1,0,0,0,100,100,0,0,${borderStyle},${outline},${shadow},2,${marginL},${marginR},${marginV},1`,
  '',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
 ];
 const SPEAKER_PALETTE={S2:'#7dd3fc',S3:'#fde047',S4:'#86efac',S5:'#f9a8d4',S6:'#c4b5fd'};
 for(const c of captions){
  const fsTag=c.size?`{\\fs${Math.round(c.size)}}`:'';
  const spHex=c.speaker&&SPEAKER_PALETTE[c.speaker];
  const spTag=spHex?`{\\1c${assColor(spHex,1)}}`:'';
  const popTag=capStyle==='pop'?'{\\t(0,90,\\fscx108\\fscy108)\\t(90,180,\\fscx100\\fscy100)}':'';
  const body=isKaraoke?karaokeLine(c,capStyle):escapeAss(c.text);
  lines.push(`Dialogue: 0,${assTime(c.startMs)},${assTime(c.endMs)},Cap,,0,0,0,,${fsTag}${spTag}${popTag}${body}`);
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
