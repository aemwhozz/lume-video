#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 res;
uniform float t, scale, focus, blur, powerOn, spin, light, phase;
uniform vec3 eye, aim;
uniform float roll;
uniform sampler2D noiseTex,printTex;
uniform float bars[47];
#define PI 3.14159265359
#define TAU 6.2831853072
#define sat(a) clamp(a,0.,1.)
#define S(a,b,x) smoothstep(a,b,x)
#define R(a,b,x) (1.-S(a,b,x))
const vec3 flame=vec3(1.,.205,.023);
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float n(vec2 p){return textureLod(noiseTex,p/512.,0.).r;}
float rect(vec2 p, vec2 b, float r){
 vec2 q=abs(p)-b+r;
 return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
float extrude(float d,float z,float r){vec2 q=vec2(d,z)+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
vec2 closer(vec2 a, float d, float id){return a.x<d?a:vec2(d,id);}
const vec2 axis=vec2(0.,-.451);
float notch(float ang){return .0045*cos(ang*144.);}
vec2 map(vec3 p){
 vec2 pl=p.xy;
 float d=rect(pl,vec2(1.,1.747),.227);
 vec2 surface=vec2(extrude(d,abs(p.z)-.181,.044),1.);
 float box=rect(pl-vec2(0.,.953),vec2(.887,.618),.118);
 surface=closer(surface,extrude(box,abs(p.z-.176)-.018,.012),2.);
 surface=closer(surface,extrude(box+.016,abs(p.z-.184)-.016,.011),3.);
 vec2 k=pl-axis;float rd=length(k);
 if(rd<.91){
  surface=closer(surface,extrude(rd-.695,abs(p.z-.188)-.020,.011),4.);
  surface=closer(surface,extrude(rd-.631,abs(p.z-.214)-.021,.007),5.);
  surface=closer(surface,extrude(rd-.633,abs(p.z-.321)-.100,.016),6.);
  surface=closer(surface,extrude(rd-.606,abs(p.z-.419)-.006,.0035),7.);
  surface=closer(surface,extrude(rd-.219,abs(p.z-.424)-.008,.004),8.);
 }
 float xb=abs(pl.x);
 surface=closer(surface,extrude(rect(vec2(xb-.59,pl.y+1.487),vec2(.171,.066),.058),abs(p.z-.185)-.019,.012),9.);
 surface=closer(surface,extrude(rect(vec2(pl.y-.826,p.z),vec2(.211,.067),.04),abs(p.x-1.+.026*(S(6.08,6.296,t)-S(6.32,6.47,t)))-.036,.013),10.);
 surface=closer(surface,extrude(d+.014,abs(p.z+.173)-.042,.014),11.);
 surface=closer(surface,extrude(d+.056,abs(p.z+.223)-.036,.029),12.);
 return surface;
}
vec3 normalAt(vec3 p){
 vec2 e=vec2(.00032,0.);
 return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));
}
float gauss(float x,float w){return exp(-x*x/(w*w));}
float boxLight(vec3 d,vec3 a,vec3 u,vec2 sz,float r){
 vec3 z=normalize(a);vec3 x=normalize(cross(z,u));vec3 y=cross(z,x);
 float h=dot(d,z);vec2 pt=vec2(dot(d,x),dot(d,y))/max(h,.01);
 return S(0.,.1,h)*R(-r,r,rect(pt,sz,.048));
}
vec3 env(vec3 d,float ro){
 d.xz=rot(.5*light)*d.xz;
 vec3 nice=vec3(1.,.944,.865),ice=vec3(.76,.88,1.);
 vec3 env=vec3(.009,.011,.014)+.025*max(d.z,0.);
 env+=nice*(2.4*boxLight(d,vec3(-1.1,.45,.89),vec3(.3,1.,0.),vec2(.58,1.17),ro+.18)+1.62*boxLight(d,vec3(-1.6,.5,.225),vec3(0.,0.,1.),vec2(.028,.73),ro*.36+.023));
 env+=ice*1.45*boxLight(d,vec3(1.,.2,.21),vec3(0.,1.,0.),vec2(.137,1.09),ro*.8+.08);
 env+=nice*(3.45*boxLight(d,vec3(.2,1.,.4),vec3(0.,0.,1.),vec2(1.32,.088),ro+.05));
 env+=ice*.75*boxLight(d,vec3(-.1,.5,1.),vec3(.4,1.,0.),vec2(.31,.68),ro+.4);
 env+=nice*.35*boxLight(d,vec3(.6,-1.,.02),vec3(0.,0.,1.),vec2(.21,1.23),ro+.19);
 return env;
}
float shadow(vec3 p,vec3 l){
 float s=1.,d=.004;
 for(int j=0;j<21;j++){
  float h=map(p+l*d).x;
  s=min(s,3.*h/d);d+=clamp(h,.009,.22);
  if(d>1.85||s<.01)break;
 }
 return sat(s);
}
vec3 shade(vec3 p,vec3 v,float m,vec3 norm){
 vec2 k=p.xy-axis;float r=length(k);float an=atan(k.y,k.x);vec2 kr=rot(spin)*k;
 vec2 tc=vec2(p.x/2.+.5,.5-p.y/3.494);
 vec3 ink=textureLod(printTex,tc,0.).rgb;
 vec3 l=normalize(vec3(-1.08+.34*light,.69,.91));vec3 h=normalize(v+l);
 float lit=shadow(p+norm*.001,l);
 float ao=1.;
 for(int i=1;i<=4;i++){float a=.028*float(i*i);ao-=.21*max(0.,1.-map(p+norm*a).x/a);}
 ao=sat(ao);vec3 N=norm;float g=n(p.xy*1180.+p.z*332.)-.5;
 float brush=n(vec2(p.x*15.,p.y*1480.))-.5;
 vec3 color=vec3(.34,.331,.31);float diffuse=.23,shine=.18,rough=.41;
 vec3 emission=vec3(0.);
 if(m==1.||m==11.){
  color*=1.+.145*brush+.175*g;
  N=normalize(N+vec3(g*.027,brush*.055,0.));
  if(m==11.)color*=.103;
  if(norm.z>.5){
   float a=PI*1.5-an;a=mod(a,TAU);
   float line=abs(fract((a-.57)/((TAU-1.14)/50.)+.5)-.5);
   float major=abs(fract((a-.57)/((TAU-1.14)/10.)+.5)-.5);
   float mask=S(.707,.71,r)*R(.743,.748,r)*S(.53,.55,a)*R(5.733,5.75,a);
   float marks=R(.045,.084,line)*mask;
   marks+=S(.707,.711,r)*R(.76,.765,r)*R(.012,.020,major)*S(.53,.55,a)*R(5.733,5.75,a);
   float perforations=R(.23,.32,length(fract((p.xy+vec2(.0,1.48))/.031+.5)-.5))*R(.0,.002,rect(p.xy+vec2(0.,1.48),vec2(.328,.069),.035));
   color*=1.-.94*max(max(ink.r,perforations),sat(marks));
   shine*=1.-.88*max(max(ink.r,perforations),sat(marks));
   float track=mask*R(.01,.027,abs(r-.723))*R(.06,.14,line)*R(PI+spin,PI+spin+.015,a);
   emission+=flame*track*powerOn*1.9;
  }
 }
 if(m==2.||m==4.||m==5.||m==12.){color=vec3(.024,.026,.030);rough=.23;shine=.06;diffuse=.8;}
 if(m==3.){
  color=vec3(.0023,.003,.0039);rough=.095;shine=.016;diffuse=.22;
  vec2 uv=p.xy-vec2(0.,.956);
  float edge=rect(uv,vec2(.874,.589),.11);
  float glass=1.-S(-.022,-.009,edge);
  float col=(uv.x+.735)*47./1.47;
  int i=clamp(int(floor(col)),0,46);
  float bar=bars[i]*.502*powerOn;float hh=uv.y+.326;
  float gate=S(.0,.01,hh)*R(.509,.512,hh)*step(.0,col)*step(col,46.999);
  vec2 dots=vec2(fract(col),fract(hh*35.))-.5;
  float grid=R(.0,.105,rect(dots,vec2(.303,.286),.089))*gate;
  float led=R(bar-.003,bar+.003,hh)*grid;
  vec3 warm=mix(vec3(1.,.75,.48),flame,S(.082,.36,hh));
  emission+=powerOn*glass*(warm*1.33*led+vec3(.031,.019,.013)*grid+warm*.088*gate*R(bar-.04,bar+.035,hh));
  emission+=powerOn*ink.g*vec3(1.2,1.08,.9)+flame*powerOn*ink.b*2.3;
  float track=R(.002,.004,abs(uv.y+.437))*R(.73,.74,abs(uv.x));
  emission+=track*mix(vec3(.093),flame*1.55,step(uv.x,-.70+t*.139))*powerOn;
  emission+=flame*powerOn*gauss(uv.y+.437,.014)*gauss(uv.x+.70-t*.139,.015)*3.;
 }
 if(m==6.){
  color=vec3(.23,.228,.216);diffuse=.22;shine=.4;rough=.14;
  float a=an+spin;float fl=sin(a*122.);
  float flute=S(.243,.253,p.z)*R(.393,.402,p.z);
  N=normalize(N+.57*flute*vec3(-sin(an),cos(an),0.)*fl);
  color*=1.-flute*(.16+.2*cos(a*144.));
  shine*=1.+flute*.56*cos(a*122.);
  if(r>.612&&p.z>.405){color=vec3(.74);shine=.66;}
 }
 if(m==7.||m==8.){
  bool inner=m==8.;
  vec3 tangent=vec3(-sin(an),cos(an),0.);
  float gx=n(vec2(r*2450.,.32))-.5;
  float rad=pow(abs(dot(normalize(h.xy),normalize(k))),26.);
  float fan=pow(abs(cos(an+1.22-.34*light+.76*v.x)),7.)+.38*pow(abs(cos(an-.58-.24*light+.46*v.x)),18.);
  color=inner?vec3(.032,.031,.03):vec3(.109,.106,.099);
  color*=1.+.34*gx+.095*g;
  color+=mix(vec3(.082,.08,.079),vec3(.43,.42,.4),float(!inner))*(fan+rad*.45)*(.69+gx*.64);
  diffuse=.27;shine=inner?.055:.114;rough=.55;
  N=normalize(N+gx*.083*vec3(normalize(k),0.));
  if(!inner){
   float idx=R(.010,.014,abs(kr.x))*S(.466,.47,kr.y)*R(.586,.589,kr.y);
   color*=1.-idx*.94;
   emission+=flame*idx*(1.42*powerOn+.075);
  }else{
   float pause=R(.0,.002,rect(k,vec2(.056,.071),.005))*S(.021,.023,abs(k.x));
   emission+=vec3(1.,.9,.7)*pause*(.028+.42*powerOn);
  }
 }
 if(m==9.||m==10.){
  color=m==9.?vec3(.044,.045,.044):flame*.6;diffuse=.7;shine=.11;rough=.27;
  if(m==9.)emission+=ink.g*.48;
 }
 float nv=sat(dot(N,v));
 vec3 rr=reflect(-v,N);
 float fres=pow(1.-nv,5.);
 float ndl=max(0.,dot(N,l));
 vec3 base=color*(.17+.43*max(0.,N.z)+diffuse*1.91*ndl*lit+.13*max(0.,N.x));
 vec3 spec=env(rr,rough)*shine*(.28+.72*lit)*(1.+.07*g);
 spec+=env(rr,.091)*fres*.65;
 float sweeping= .19+.85*R(-.66,.69,p.x-.36*p.y-.53*light-.42);
 if(m==7.||m==8.)sweeping=mix(.27,1.,sweeping);
 if(m==6.||m==10.)sweeping=.64+.55*sweeping;
 float key=S(.05,2.4,t);
 float strip=gauss(p.y+.94-.43*p.x+.45*cos(1.75*t),.22);
 if(t<2.4665)sweeping=mix(.028+.085*key+.8*strip,sweeping,S(1.63,2.46,t));
 return max(vec3(0.),(base+spec)*ao*ao*sweeping+emission);
}
void main(){
 vec2 q=(gl_FragCoord.xy-.5*res)/res.y;
 vec3 w=normalize(aim-eye);vec3 x=normalize(cross(w,vec3(0.,1.,0.)));vec3 y=cross(x,w);
 vec2 v=rot(roll)*q;
 vec3 ray=normalize(w+(v.x*x+v.y*y)*scale/length(aim-eye));
 float depth=(-.26-eye.z)/ray.z;
 float d=max(0.,(.441-eye.z)/ray.z);vec2 hit;
 for(int i=0;i<115;i++){
   hit=map(eye+ray*d);
   if(hit.x<.00023||d>depth)break;
   d+=hit.x*.96;
 }
 vec3 col;
 if(d<depth&&hit.x<.00024){
   vec3 p=eye+ray*d;
   col=shade(p,-ray,hit.y,normalAt(p));
 }else{
   d=depth;vec3 p=eye+ray*d;
   float g=n(p.xy*486.)*.36+n(p.xy*97.)*.12+n(p.xy*27.)*.1;
   float dist=rect(p.xy,vec2(1.,1.747),.24);
   float s=rect(p.xy-vec2(.33,-.29),vec2(1.03,1.76),.22);
   float pool=R(-1.1,1.81,p.x-.62*p.y+1.3+.28*light);
   float fall=exp(-.1*dot(p.xy,p.xy));
   col=vec3(.135,.13,.114)*(.52+g)*(pool*.98+.13)*fall*(.17+.83*S(-.2,.54,s))*(.085+.915*S(-.04,.36,dist));
 }
 float coc=sat(abs(dot(ray*d,w)-length(eye-aim)-focus)*blur);
 col*=1.-.22*dot(q,q);
 frag=vec4(pow(max(vec3(0.),col),vec3(.5))*.59,coc);
}
