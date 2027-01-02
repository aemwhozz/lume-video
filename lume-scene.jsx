import React from 'react';
import {delayRender,continueRender,cancelRender,registerRoot,Composition,AbsoluteFill,useCurrentFrame,interpolate,Easing,Img,Sequence} from 'remotion';

const SPEAKER_COLORS={S2:'#7dd3fc',S3:'#fde047',S4:'#86efac',S5:'#f9a8d4',S6:'#c4b5fd'};
function normalizeMotion(m){
 if(m==='fixo'||m==='static')return 'static';
 if(m==='deslizar'||m==='slide')return 'slide';
 if(m==='dissolver'||m==='dissolve')return 'dissolve';
 return 'rise';
}

function Shot({support='sans-serif',report,faceCSS,defaultDir,w,h,ratio:r,title,label,size,motion,tint,s,captions,logo,font,fps,frames,box}){
 const frame=useCurrentFrame();
 const family=name=>'"'+name+'",'+support;
 const complex=t=>/[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Common}\p{Script=Inherited}]|[\u200c\u200d\p{Extended_Pictographic}]/u.test(t);
 const [handle]=React.useState(()=>delayRender('Typography'));
 React.useEffect(()=>{
  const names=font?['Brand']:[s.titleFont,s.captionFont].filter(Boolean);
  names.push(...(report?.families||[]));
  Promise.all(names.map(name=>document.fonts.load('400 42px "'+name+'"'))).then(()=>continueRender(handle)).catch(cancelRender);
 },[handle]);
 const mot=normalizeMotion(motion);
 const ease=mot==='static'?1:interpolate(frame,[0,Math.max(1,Math.min(fps*.82,frames*.64))],[0,1],{extrapolateRight:'clamp',easing:Easing.bezier(.2,.8,.2,1)});
 const capStyle=s.captionStyle||'classic';
 const isKaraoke=capStyle==='karaoke'||capStyle==='pill'||capStyle==='pop';
 const currentMs=(frame/fps)*1000;
 return <AbsoluteFill lang={report?.locale||'und'} style={{color:s.ink}}>
  {faceCSS&&<style>{faceCSS}</style>}
  {font&&<style>{'@font-face{font-family:Brand;src:url('+font+')}'}</style>}
  {(title||label)&&<AbsoluteFill dir={box?'ltr':defaultDir} style={{padding:box?'0 '+box.right+'% 0 '+box.left+'%':'0 7.1% 3%',top:box?box.anchor+'%':0,height:box?(100-box.anchor-box.bottom-11)+'%':'100%',alignItems:box?.align||'flex-start',justifyContent:box?.justify||'center',textAlign:box?.textAlign||'start',opacity:ease,translate:(mot==='slide'?((box?-8:-48*r)*(1-ease)):0)+'px '+(mot==='rise'?(32*r*(1-ease)):0)+'px'}}>
   <div style={{width:76*r*ease,height:2*r,background:tint,marginBottom:20*r}}/>
   {label&&<div dir="auto" style={{maxWidth:'100%',overflowWrap:'anywhere',fontFamily:family('Consolas'),fontSize:box?.labelSize||21*r,color:tint,letterSpacing:complex(label)?'normal':'.14em',marginBottom:15*r}}>{label}</div>}
   {title&&<div dir="auto" style={{fontFamily:family(font?'Brand':s.titleFont),fontSize:size,lineHeight:complex(title)?1.32:1.03,textWrap:'balance',letterSpacing:complex(title)?'normal':'-.042em',maxWidth:box?'100%':'80%',overflowWrap:'anywhere'}}>{title}</div>}
  </AbsoluteFill>}
  {logo&&<Img src={logo} style={{position:'absolute',right:box?box.right+'%':'6%',top:box?box.top+'%':'7%',width:'13%',maxHeight:box?'7%':'12%',objectFit:'contain'}}/>}
  {captions.map((c,i)=><Sequence key={i} name={c.text} from={Math.round(c.startMs*fps/1000)} durationInFrames={Math.max(1,Math.round(c.endMs*fps/1000)-Math.round(c.startMs*fps/1000))}>
   <div style={{position:'absolute',bottom:box?box.bottom+'%':h>w?'22%':'9%',left:box?box.left+'%':0,textAlign:'center',width:box?(100-box.left-box.right)+'%':'100%',fontFamily:family(font?'Brand':s.captionFont),fontWeight:600,fontSize:c.size,color:(c.speaker&&SPEAKER_COLORS[c.speaker])||s.ink}}>
    <span dir="auto" style={{lineHeight:1.34,display:'inline-block',maxWidth:'100%',overflowWrap:'anywhere',textWrap:'balance',padding:capStyle==='pop'?'.1em .3em':'.13em .48em .2em',background:capStyle==='pop'?'transparent':s.paper+'eb',textShadow:capStyle==='pop'?'0 3px 12px #000d,0 0 4px #000f':'none',borderRadius:'.12em'}}>
     {isKaraoke&&c.words?.length?c.words.map((wd,j)=>{
      const active=currentMs>=wd.startMs;
      return <span key={j} style={{opacity:active?1:0.72,color:active?(s.accent||'#f5c542'):undefined}}>{(j>0&&wd.spaceBefore!==false?' ':'')+wd.text}</span>;
     }):c.text}
    </span>
   </div>
  </Sequence>)}
 </AbsoluteFill>;
}
const Root=()=> <Composition id="Nooncut" component={Shot} width={1280} height={720} fps={24} durationInFrames={72}
 defaultProps={{w:1280,h:720,frames:72,fps:24,ratio:1,title:'Nooncut',label:'01',size:100,motion:'rise',tint:'#bbbbbb',s:{ink:'#eeeeee',titleFont:'Georgia'},captions:[]}}
 calculateMetadata={({props})=>({width:props.w,height:props.h,durationInFrames:props.frames,fps:props.fps})}/>;
registerRoot(Root);
