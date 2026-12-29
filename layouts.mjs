import fs from 'node:fs';
import {check,read,write,validate,board,asset,media,hash} from './core.mjs';

// Margins are editorial defaults, expressed in % of the output canvas.
export const shapes={
 reels:{width:1080,height:1920,top:15,bottom:36,left:8,right:14,minFPS:30},
 story:{width:1080,height:1920,top:15,bottom:22,left:8,right:10,minFPS:30},
 vertical:{width:1080,height:1920,top:13,bottom:27,left:8,right:17,minFPS:30},
 feed:{width:1080,height:1350,top:8,bottom:13,left:7,right:7,minFPS:30},
 square:{width:1080,height:1080,top:8,bottom:12,left:7,right:7,minFPS:30},
 wide:{width:1920,height:1080,top:7,bottom:10,left:7,right:7,minFPS:0},
 pin:{width:1000,height:1500,top:10,bottom:16,left:8,right:8,minFPS:0}
};
export const presets={
 'instagram-reels':{name:'Instagram Reels',shape:'reels'},
 'instagram-stories':{name:'Instagram Stories',shape:'story',limit:60},
 'instagram-feed':{name:'Instagram Feed',shape:'feed'},
 'instagram-square':{name:'Instagram quadrado',shape:'square'},
 'facebook-reels':{name:'Facebook Reels',shape:'reels'},
 'facebook-stories':{name:'Facebook Stories',shape:'story',limit:60},
 'facebook-feed':{name:'Facebook Feed',shape:'feed'},
 'tiktok':{name:'TikTok',shape:'vertical'},
 'youtube-shorts':{name:'YouTube Shorts',shape:'vertical',limit:180},
 'youtube':{name:'YouTube',shape:'wide'},
 'linkedin':{name:'LinkedIn Feed',shape:'feed'},
 'linkedin-wide':{name:'LinkedIn horizontal',shape:'wide'},
 'x':{name:'X',shape:'wide',limit:140,maxBytes:512000000},
 'pinterest':{name:'Pinterest',shape:'pin'}
};
export function profiles(){
 return Object.entries(presets).map(([id,p])=>({id,...p,...shapes[p.shape]}));
}
export function resolveTargets(value='all'){
 check(typeof value==='string','Indica os destinos separados por vírgulas.');
 const names=value==='all'?Object.keys(presets):[...new Set(value.split(',').map(x=>x.trim()))];
 for(const id of names)check(Object.hasOwn(presets,id),'Destino desconhecido '+id+'. Consulta lume formats.');
 return names;
}
export function framing(focus='0.5,0.5'){
 const pos=String(focus).split(',');
 check(pos.length===2&&pos.every(v=>v.trim()&&Number.isFinite(+v)&&+v>=0&&+v<=1),'Usa --focus 0.5,0.5 com valores entre 0 e 1.');
 return {x:+pos[0],y:+pos[1]};
}
// The focal point is normalized in the source, not in the overflow of the crop.
export function layoutGraph(w,h,fr){
 const {x,y}=framing([fr.x,fr.y]);
 return 'scale='+w+':'+h+':force_original_aspect_ratio=increase:force_divisible_by=2:flags=lanczos,crop='+w+':'+h+
  ":x='clip(iw*"+x+"-ow/2,0,iw-ow)':y='clip(ih*"+y+"-oh/2,0,ih-oh)',setsar=1";
}
export const designPath=p=>p.f('edit','social.json');
export function design(p){
 const saved=fs.existsSync(designPath(p))?read(designPath(p)):{};
 return {layouts:saved.layouts||{},targets:saved.targets||{}};
}
export function saveDesign(p,spec){
 check(spec&&typeof spec==='object','Plano social inválido.');
 const ids=new Set(p.edit.clips.map(b=>b.id));
 for(const [kinds,choices] of [[spec.layouts||{},shapes],[spec.targets||{},presets]]){
  for(const [k,shots] of Object.entries(kinds)){
   check(Object.hasOwn(choices,k),'Destino inválido.');
   for(const [id,s] of Object.entries(shots)){
    check(ids.has(id),'Revê o plano removido '+id);
    const {focus,placement,...d}=s;
    if(focus!==undefined)framing(focus);
    if(placement)check(['top','left','center','right'].includes(placement),'Posição de título inválida.');
    validate({...structuredClone(p.edit),designs:{[id]:d}},p);
   }
  }
 }
 write(designPath(p),{layouts:spec.layouts||{},targets:spec.targets||{}});
}
export function blueprint(p,ids,focus,primary=false){
 const settings=primary?{layouts:{},targets:{}}:design(p);
 const sizes=new Map();
 const original=board(p);
 const plan=ids.map(id=>{
  const target=presets[id],shape=target.shape,S=shapes[shape];
  const shots={};
  const review=[];
  for(const b of original){
   const settingsForShot={...settings.layouts[shape]?.[b.id],...settings.targets[id]?.[b.id]};
   const {focus:local,placement,...fields}=settingsForShot;
   validate({...structuredClone(p.edit),designs:{[b.id]:fields}},p);
   const position=placement||b.placement||(S.height>S.width?'top':'left');
   check(['top','left','center','right'].includes(position),'Posição inválida.');
   const focal=framing(local??focus??b.focus);
   if(fields.asset!==undefined&&fields.asset!==b.asset){fields.offset??=0;fields.effect??='natural'}
   const file=fields.asset??b.asset;
   if(file)check(fs.existsSync(asset(p.root,'B-roll',file)),'Falta '+file+' para '+id);
   shots[b.id]={...fields,placement:position,focal};
   if(local===undefined&&focus===undefined&&b.focus===undefined){
    const src=file?asset(p.root,'B-roll',file):p.raw;
    if(!sizes.has(src))sizes.set(src,dimensions(media(src).streams.find(s=>s.codec_type==='video')));
    const [w,h]=sizes.get(src);
    const ratio=(S.width/S.height)/(w/h);
    if(Math.min(ratio,1/ratio)<.65)review.push(b.id);
   }
  }
  return {id,...target,layout:{...S,shots},review};
 });
 return plan;
}
export function primaryLayout(p){
 if(!p.cfg.target)return null;
 const ids=resolveTargets(p.cfg.target);
 check(ids.length===1,'Escolhe um destino principal.');
 const [plan]=blueprint(p,ids,undefined,true);
 check(plan.layout.width===p.cfg.width&&plan.layout.height===p.cfg.height,'O formato não corresponde às dimensões do projeto.');
 if(plan.review.length)plan.skip='Escolhe outro plano ou confirma o foco no storyboard de '+plan.review.join(', ')+'.';
 return plan;
}
export function dimensions(v){
 const side=v.side_data_list?.find(x=>x.rotation!==undefined);
 const turn=Math.abs(Number(side?.rotation||v.tags?.rotate||0))%180===90;
 return turn?[v.height,v.width]:[v.width,v.height];
}
