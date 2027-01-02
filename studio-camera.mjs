// Editable 10 s product study. Run from an exported Nooncut scene with WebGL 2.
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const engine=path.join(os.homedir(),process.platform==='win32'?'AppData/Local/LumeVideo':'.local/share/lume-video','app/core.mjs');
const {playwright,chrome,video}=await import(pathToFileURL(engine));
const [mode='test']=process.argv.slice(2);
if(!['test','draft','master'].includes(mode))throw Error('Use node render.mjs test | draft | master');
const W={test:450,draft:540,master:1728}[mode],H=W*16/9;
const {title,audio}=JSON.parse(fs.readFileSync(dir+'/scene.json','utf8'));
const glsl=fs.readFileSync(dir+'/scene.glsl','utf8'),data=JSON.parse(fs.readFileSync(dir+'/levels.json','utf8'));
const folder=fs.mkdtempSync(path.join(dir,mode+'-'));
const browser=await playwright().launch({executablePath:chrome,args:['--enable-gpu']});
try{
const page=await browser.newPage({viewport:{width:W,height:H}});
await page.route('**/*',r=>r.abort());
await page.evaluate(({glsl,W,H,data,title})=>{
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const gl=c.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true,antialias:false});
 if(!gl)throw Error('WebGL2 required');
 const vs=`#version 300 es
 void main(){gl_Position=vec4(float((gl_VertexID<<1)&2)*2.-1.,float(gl_VertexID&2)*2.-1.,0.,1.);}`;
 const ps=`#version 300 es
 precision highp float;
 uniform sampler2D frame;
 uniform vec2 res;
 uniform float fade;
 out vec4 frag;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
  vec2 uv=gl_FragCoord.xy/res;
  vec4 m=texture(frame,uv);vec3 col=m.rgb;float w=1.;
  float radius=res.y*.0079;float seed=hash(gl_FragCoord.xy);
  float a=6.28*seed;vec3 halo=vec3(0.);
  for(int i=0;i<42;i++){
   a+=2.399963;float r=sqrt((float(i)+.2)/42.);vec2 point=vec2(cos(a),sin(a));
   vec4 s=texture(frame,uv+r*point*radius*max(.04,m.a)/res);
   float k=smoothstep(-.15,.0,s.a-r*max(.04,m.a))+.07;
   col+=s.rgb*k;w+=k;
   if(i<14)halo+=max(vec3(0.),texture(frame,uv+r*point*radius*2.5/res).rgb-.55);
  }
  col=col/w+halo*.026;
  col=pow(col/.59,vec3(2.))*1.03;
  col=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);
  col=pow(col,vec3(1./2.2));
  col=col*vec3(.986,.988,1.)+vec3(.013,.014,.016)+(seed-.5)*.017;
  frag=vec4(col*fade,1.);
 }`;
 function compile(kind,source){const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 function program(source){const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,source));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);gl.uniform2f(gl.getUniformLocation(p,'res'),W,H);return p;}
 const pass=program(glsl),post=program(ps);
 function tex(unit,w,h,img,wrap=false){
  gl.activeTexture(gl.TEXTURE0+unit);const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
  if(img instanceof HTMLCanvasElement)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,img);
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return tx;
 }
 const rand=new Uint8Array(512**2*4);let seed=9387;for(let i=0;i<rand.length;i++){seed=seed*16807%2147483647;rand[i]=seed%256}
 tex(0,512,512,rand,true);
 const map=document.createElement('canvas');map.width=2048;map.height=3578;
 const ctx=map.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,map.width,map.height);ctx.translate(1024,1789);
 function text(str,x,y,font,spacing=0,color='red',align='center'){
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=font;ctx.letterSpacing=spacing+'px';ctx.fillText(str,x*1024,-y*1024);
 }
 text(title,0,.952+ .382,'600 169px Georgia',-7,'lime');
 text('M O D E L    0 1',0,-1.278,'600 34px Arial',2);
 text('−',-.546,-1.116,'600 58px Arial');text('+',.546,-1.116,'600 54px Arial');
 text('L',-.718,1.375,'600 42px Arial',1,'blue');text('R',.715,1.375,'600 42px Arial',1,'blue');
 text('24 BIT',-.73,1.231,'500 36px Consolas',1,'lime','left');text('96 kHz',.73,1.231,'500 36px Consolas',1,'lime','right');
 for(const d of [-1,1]){ctx.fillStyle='lime';ctx.save();ctx.translate(1024*.59*d,1024*1.487);ctx.scale(d,1);for(let i=0;i<2;i++){const x=(i-.5)*28;ctx.beginPath();ctx.moveTo(x-14,-16);ctx.lineTo(x+13,0);ctx.lineTo(x-14,16);ctx.fill()}ctx.restore()}
 tex(1,0,0,map);
 const target=tex(2,W,H,null),fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
 const set=(k,val)=>gl.uniform1f(gl.getUniformLocation(pass,k),val);
 const mix=(a,b,c)=>a+(b-a)*c;
 const ss=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 const ease=x=>1-(1-x)**3;
 const vec=(a,b,u)=>a.map((e,i)=>mix(e,b[i],u));
 const shot=(f,s,e,from,to,look1,look2,w1,w2,r1,r2,ap,l1,l2,curve=x=>x)=>{
  const u=curve((f-s)/(e-s));
  return {eye:vec(from,to,u),aim:vec(look1,look2,u),scale:mix(w1,w2,u),roll:mix(r1,r2,u),blur:ap,light:mix(l1,l2,u)}
 };
 window.draw=(f,quality)=>{
  const t=f/30;
  let cam;
  if(f<74)cam=shot(f,0,74,[1.1,-2.83,1.44],[-1.15,-2.67,2.4],[-.227,-.962,.343],[-.015,-.789,.38],1.14,1.88,.41,-.1,2.8,-1.1,.5);
  else if(f<122)cam=shot(f,74,122,[-1.48,-1.65,4.1],[.81,-.62,4.56],[-.16,-.44,.38],[.02,-.36,.38],2.15,2.84,.26,-.18,1.04,-.35,1.12,ease);
  else if(f<166)cam=shot(f,122,166,[-2.1,-.1,2.05],[-.76,1.,2.74],[-.26,.903,.185],[.072,.923,.18],1.76,2.44,-.46,.12,1.8,-.9,.68);
  else if(f<195)cam=shot(f,166,195,[2.7,-.64,1.19],[2.32,-1.91,1.6],[.946,.81,.033],[.875,.44,.083],.95,1.63,-.32,-.68,2.6,.6,-1.34);
  else cam=shot(f,195,300,[2.87,-3.48,6.2],[-.46,-1.7,8.52],[.015,.04,.04],[0.,0.,.05],4.22,5.05,-.36,.021,.32,-1.5,1.05,x=>1-(1-x)**2);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.useProgram(pass);
  gl.uniform1i(gl.getUniformLocation(pass,'noiseTex'),0);gl.uniform1i(gl.getUniformLocation(pass,'printTex'),1);
  for(const k of ['scale','roll','blur','light'])set(k,cam[k]);
  for(const k of ['eye','aim'])gl.uniform3fv(gl.getUniformLocation(pass,k),cam[k]);
  set('t',t);set('focus',0);set('spin',-1.89+2.89*ss((t-1.22)/1.45)+.167*ss((t-6.38)/.25));set('powerOn',ss((t-.34)/.22));
  gl.uniform1fv(gl.getUniformLocation(pass,'bars[0]'),data[f]);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(post);gl.uniform1i(gl.getUniformLocation(post,'frame'),2);
  gl.uniform1f(gl.getUniformLocation(post,'fade'),(.81+.19*ss(t/.35))*(1.-ss((t-9.53)/.48)));
  gl.drawArrays(gl.TRIANGLES,0,3);
  const err=gl.getError();if(err)throw Error('GPU error '+err);
  return c.toDataURL('image/jpeg',quality).split(',')[1];
 }
},{glsl,W,H,data,title});
const frames=mode==='test'?[10,44,72,79,105,124,145,180,196,232,268]:Array.from({length:300},(_,i)=>i);
const now=Date.now();for(const i of frames){
 const name=folder+'/'+String(i).padStart(4,'0')+'.jpg';
 const data=await page.evaluate(i=>window.draw(i,.985),i);
 fs.writeFileSync(name,Buffer.from(data,'base64'));
 if(i%30===0)console.log(i,Math.round((Date.now()-now)/100)/10+'s');
}
console.log(frames.length,'frames',(Date.now()-now)/1000);
}finally{await browser.close()}
if(mode!=='test'){
 const scale=mode==='master'?'1080:1920':'540:960';
 video(['-framerate',30,'-start_number',0,'-i','%04d.jpg',...(audio?['-i',path.join(dir,'mix.wav')]:[]),
  '-vf','scale='+scale+':flags=lanczos+accurate_rnd:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-c:v','libx264','-crf',mode==='master'?14:18,'-preset',mode==='master'?'slow':'fast','-threads',6,
  '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',...(audio?['-c:a','aac','-b:a','320k']:[]),
  '-map_metadata','-1','-movflags','+faststart','film.mp4'],folder);
}
console.log(folder);
