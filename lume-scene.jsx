import React from 'react';
import {registerRoot,Composition,AbsoluteFill,useCurrentFrame,interpolate,Easing,Img,Sequence} from 'remotion';

function Shot({w,h,ratio:r,title,label,size,motion,tint,s,captions,logo,font,fps,frames}){
 const frame=useCurrentFrame();
 const ease=motion==='fixo'?1:interpolate(frame,[0,Math.max(1,Math.min(fps*.82,frames*.64))],[0,1],{extrapolateRight:'clamp',easing:Easing.bezier(.2,.8,.2,1)});
 return <AbsoluteFill style={{color:s.ink}}>
  {font&&<style>{'@font-face{font-family:Brand;src:url('+font+')}'}</style>}
  {(title||label)&&<AbsoluteFill style={{padding:'0 7.1% 3%',alignItems:'flex-start',justifyContent:'center',opacity:ease,translate:(motion==='deslizar'?(-48*r*(1-ease)):0)+'px '+(motion==='subir'?(32*r*(1-ease)):0)+'px'}}>
   <div style={{width:76*r*ease,height:2*r,background:tint,marginBottom:20*r}}/>
   {label&&<div style={{fontFamily:'Consolas',fontSize:21*r,color:tint,letterSpacing:'.14em',marginBottom:15*r}}>{label}</div>}
   {title&&<div style={{fontFamily:font?'Brand':s.titleFont,fontSize:size,lineHeight:1.03,letterSpacing:'-.042em',maxWidth:'80%',overflowWrap:'anywhere'}}>{title}</div>}
  </AbsoluteFill>}
  {logo&&<Img src={logo} style={{position:'absolute',right:'6%',top:'7%',width:'13%',maxHeight:'12%',objectFit:'contain'}}/>}
  {captions.map((c,i)=><Sequence key={i} name={c.text} from={Math.round(c.startMs*fps/1000)} durationInFrames={Math.max(1,Math.round(c.endMs*fps/1000)-Math.round(c.startMs*fps/1000))}>
   <div style={{position:'absolute',bottom:h>w?'22%':'9%',textAlign:'center',width:'100%',fontFamily:font?'Brand':s.captionFont,fontWeight:600,fontSize:c.size}}>
    <span style={{display:'inline-block',padding:'.13em .48em .2em',background:s.paper+'eb',borderRadius:'.12em'}}>{c.text}</span>
   </div>
  </Sequence>)}
 </AbsoluteFill>;
}
const Root=()=> <Composition id="Lume" component={Shot} width={1280} height={720} fps={24} durationInFrames={72}
 defaultProps={{w:1280,h:720,frames:72,fps:24,ratio:1,title:'Lume',label:'01',size:100,motion:'subir',tint:'#bbbbbb',s:{ink:'#eeeeee',titleFont:'Georgia'},captions:[]}}
 calculateMetadata={({props})=>({width:props.w,height:props.h,durationInFrames:props.frames,fps:props.fps})}/>;
registerRoot(Root);
