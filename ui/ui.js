'use strict';
const $=id=>document.getElementById(id),v=$('player'),clone=structuredClone;
let data,e,tab='cut',source=false,dirty=false,index=0,drag=null,undo=[],redo=[],msg,locked=false,active=null;
const digits=n=>String(n).padStart(2,'0');
const clock=s=>digits(Math.floor(s/60))+':'+digits(Math.floor(s%60))+'.'+String(Math.floor((s%1)*100)).padStart(2,'0');
const sec=t=>Math.round(t*1000)/1000;
const mid=w=>(w.start+w.end)/2,selected=(c,w)=>mid(w)>=c.start&&mid(w)<c.end;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(cls==='spoken'){n.dir='auto';n.style.fontFamily='"'+e.style.captionFont+'",'+data.stack}if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const button=(label,fn,cls)=>{const b=el('button',label,cls);b.onclick=fn;return b};
const row=(...nodes)=>{const r=el('div',null,'row');r.append(...nodes);return r};
const validReview=()=>tab==='review'&&data.gates.render&&v.getAttribute('src')?.startsWith('review');
function show(text,stay=false){$('message').textContent=text;$('message').hidden=false;clearTimeout(msg);if(!stay)msg=setTimeout(()=>$('message').hidden=true,4600)}
async function api(route,body){
 const r=await fetch(route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const j=await r.json();if(!r.ok)throw Error(j.error);return j;
}
const tx=window.lumeText;
const line=b=>tx.words(data.words.filter(w=>selected(b,w)).map(w=>({...w,text:e.corrections?.[w.id]||w.text})));
function beats(){let at=0;return e.clips.map(c=>{const len=Math.round((c.end-c.start)*data.cfg.fps)/data.cfg.fps;const b={...c,at,len};at+=len;return b})}
const edited=()=>beats().reduce((n,b)=>n+b.len,0);
function toSource(t){
 if(!validReview())return t;
 const a=beats(),b=a.find(x=>x.at+x.len>t)||a.at(-1);
 return Math.min(b.end,b.start+t-b.at);
}
function toTimeline(t){const b=beats().find(x=>t>=x.start&&t<x.end);return b?b.at+t-b.start:null}
function jump(t,exact=false){
 const i=e.clips.findIndex(x=>x.end>t);index=i<0?e.clips.length-1:i;
 if(validReview())v.currentTime=toTimeline(t)??beats()[index].at;
 else{if(exact)source=true;v.currentTime=source?t:Math.max(t,e.clips[index].start)}
 highlight();
}
function locate(){
 const value=$('findShot').value.trim();
 if(!value)return;
 const norm=tx.search;
 const list=beats().filter(b=>b.id===value||(norm(value)&&norm(line(b)).includes(norm(value)))||data.words.some(w=>w.id===value&&selected(b,w)));
 if(!list.length)return show('No matches in the current edit.');
 const b=list.find(b=>b.start>e.clips[index].start)||list[0];
 const w=data.words.find(w=>selected(b,w)&&(w.id===value||norm(w.text).includes(norm(value))))||data.words.find(w=>selected(b,w));
 v.pause();jump(w?.start??b.start);
 const target=tab==='cut'&&w?$(w.id):[...$('side').querySelectorAll('[data-beat]')].find(x=>x.dataset.beat===b.id);
 if(target){target.scrollIntoView({block:'center'});target.animate([{background:'#806848'},{}],{duration:960})}
 show(b.id+' · '+list.length+' match(es)');
}
$('findNext').onclick=locate;
$('findShot').onkeydown=event=>{if(event.key==='Enter')locate()};
function highlight(){
 document.body.dataset.beat=e.clips[index]?.id||'';document.body.dataset.stage=tab;
 $('mode').textContent=validReview()?'Review':source?'Original':'Edit';
 $('switch').textContent=source?'View edit':'View original';$('switch').disabled=validReview();
 $('selection').textContent='Shot '+digits(index+1)+' / '+digits(e.clips.length);
 document.querySelectorAll('.clip').forEach((n,i)=>{n.classList.toggle('selected',i===index);n.setAttribute('aria-pressed',String(i===index))});
}
let rafId=0;
function renderFrame(){
 if(!e)return;
 let t=toSource(v.currentTime);
 if(!source&&!drag&&!validReview()&&!v.paused){
  let c=e.clips[index];
  if(t>=c.end-.002){
   if(index===e.clips.length-1){v.pause();v.currentTime=c.end;return}
   const next=e.clips[++index];
   if(next.start>t+.015)v.currentTime=next.start;
   highlight();
  }else if(t<c.start-.02)v.currentTime=c.start;
 }else if(!drag&&(validReview()||source)){
  const i=e.clips.findIndex(c=>t>=c.start&&t<c.end);if(i>=0&&i!==index){index=i;highlight()}
 }
 $('needle').style.left=Math.min(100,100*t/data.cfg.duration)+'%';
 const now=validReview()?v.currentTime:source?t:toTimeline(t)??(t>=e.clips.at(-1).end?edited():0);
 $('clock').textContent=clock(now)+' / '+clock(source?data.cfg.duration:edited());
 const id=data.words.find(w=>w.start<=t&&w.end>t)?.id;
 if(active!==id){if(active)$(active)?.classList.remove('active');if(id)$(id)?.classList.add('active');active=id}
}
function tick(){
 renderFrame();
 if(!v.paused&&!v.ended){rafId=requestAnimationFrame(tick)}else{rafId=0}
}
function startTick(){if(!rafId)rafId=requestAnimationFrame(tick)}
function play(){if(!v.paused)return v.pause();if(v.ended||(!source&&toSource(v.currentTime)>=e.clips.at(-1).end-.01))jump(source?0:e.clips[0].start);v.play().catch(err=>show(err.message))}
function remember(){undo.push(clone(e));if(undo.length>75)undo.shift();redo=[]}
function mark(){dirty=true;$('saved').textContent='Unsaved';$('save').disabled=false;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function after(){index=Math.min(index,e.clips.length-1);mark();paint();panel()}
function travel(from,to){if(!from.length||locked)return;to.push(clone(e));e=from.pop();e.revision=data.edit.revision;after()}
function draw(){
 const canvas=$('wave'),W=canvas.width=Math.round($('track').clientWidth),H=canvas.height=62;
 const context=canvas.getContext('2d'),w=data.wave;
 for(let x=0;x<W;x+=2){
  let amp=0;for(let i=Math.floor(w.length*x/W);i<Math.ceil((x+2)*w.length/W);i++)amp=Math.max(amp,w[i]||0);
  const a=Math.max(1,Math.pow(amp,.62)*29),t=x/W*data.cfg.duration;
  context.fillStyle=e.clips.some(c=>t>=c.start&&t<c.end)?'#c6c6c4':'#4c4d4e';context.fillRect(x,H/2-a,1.25,a*2);
 }
 if(Array.isArray(e.score?.beats))for(const beat of e.score.beats){
  const b=beats().find(b=>beat>=b.at&&beat<b.at+b.len);
  if(b){context.fillStyle='#ceab74';context.fillRect((b.start+beat-b.at)/data.cfg.duration*W,0,1,62)}
 }
}
function pos(ev){const rect=$('track').getBoundingClientRect();return sec(Math.max(0,Math.min(1,(ev.clientX-rect.left)/rect.width))*data.cfg.duration)}
function paint(){
 $('track').style.width=100*+$('zoom').value+'%';
 const r=$('ruler'),cs=$('clips'),d=data.cfg.duration;r.replaceChildren();cs.replaceChildren();
 const n=Math.max(2,Math.floor($('track').clientWidth/100));
 for(let j=0;j<n;j++){const l=el('span',clock(j*d/n).slice(0,5));l.style.left=100*j/n+'%';r.append(l)}
 e.clips.forEach((c,i)=>{
  const div=el('div',null,'clip');div.style.left=c.start/d*100+'%';div.style.width=(c.end-c.start)/d*100+'%';
  div.tabIndex=0;div.setAttribute('role','button');div.dataset.beat=c.id;
  div.setAttribute('aria-label','Shot '+c.id+' · '+(line(c)||clock(c.start)));
  div.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();ev.stopPropagation();v.pause();jump(c.start)}};
  div.title=clock(c.start)+' – '+clock(c.end);div.append(el('span',digits(i+1)+'   '+(line(c)||c.id)));
  for(const edge of ['left','right']){
   const h=el('div',null,'handle '+edge);h.onpointerdown=ev=>{
    ev.stopPropagation();if(locked||tab!=='cut')return;
    v.pause();remember();index=i;drag={i,edge};$('track').setPointerCapture(ev.pointerId);
   };div.append(h);
  }
  cs.append(div);
 });
 $('summary').textContent=d.toFixed(2)+' s  →  '+edited().toFixed(2)+' s   ·   '+e.clips.length+' shots';
 $('hint').textContent=tab==='cut'?'Drag handles to trim each shot. Press Space to play.':'Select a shot to jump to its speech.';
 draw();highlight();
}
$('track').onpointerdown=ev=>{if(e&&!locked){v.pause();jump(pos(ev),source)}};
$('track').onpointermove=ev=>{
 if(!drag)return;const {i,edge}=drag,c=e.clips[i],t=pos(ev);
 if(edge==='left')c.start=sec(Math.max(e.clips[i-1]?.end||0,Math.min(t,c.end-.08)));
 else c.end=sec(Math.min(e.clips[i+1]?.start||data.cfg.duration,Math.max(t,c.start+.08)));
 v.currentTime=edge==='left'?c.start:c.end;mark();paint();
};
$('track').onpointerup=$('track').onpointercancel=()=>{if(drag){drag=null;after()}};
const fresh=()=> 'm'+crypto.randomUUID().slice(0,10);
function split(){
 const c=e.clips[index],t=sec(v.currentTime);if(t-c.start<.08||c.end-t<.08)return show('Pick a point inside the shot.');
 remember();const id=fresh();e.clips.splice(index+1,0,{start:t,end:c.end,id});c.end=t;
 const d=e.designs[c.id];if(d)e.designs[id]={...d,label:'',title:'',offset:(d.offset||0)+t-c.start};
 index++;after();
}
function remove(){
 if(e.clips.length===1)return show('Keep at least one shot.');
 remember();e.clips.splice(index,1);after();jump(e.clips[index].start);
}
function toggle(w){
 if(locked)return;v.pause();let clips=clone(e.clips),i=clips.findIndex(c=>selected(c,w));
 if(i<0){
  let j=clips.findIndex(c=>c.start>mid(w));if(j<0)j=clips.length;
  const start=Math.max(clips[j-1]?.end||0,w.start),end=Math.min(clips[j]?.start??data.cfg.duration,w.end);
  if(end-start<.04)return show('Ajusta a extremidade do plano para recuperar esta palavra.');
  if(j>0&&start-clips[j-1].end<.025)clips[j-1].end=end;
  else if(clips[j]&&clips[j].start-end<.025)clips[j].start=start;
  else clips.splice(j,0,{id:fresh(),start,end});
 }else{
  const c=clips[i],parts=[];
  if(w.start-c.start>.06)parts.push({...c,end:w.start});
  if(c.end-w.end>.06)parts.push({...c,id:parts.length?fresh():c.id,start:w.end});
  clips.splice(i,1,...parts);
 }
 if(!clips.length)return show('Mantém pelo menos um plano.');
 remember();e.clips=clips;after();jump(w.start);
}
function field(key,value,type,change){
 const label=el('label',key),select=Array.isArray(type),f=el(select?'select':'input');
 f.setAttribute('aria-label',key);
 if(select)for(const x of type)f.append(new Option(x||'Original',x));
 else f.type=type;
 if(type==='checkbox')f.checked=value;else f.value=value;
 f.onchange=()=>{remember();change(type==='checkbox'?f.checked:f.value);mark()};label.append(f);return label;
}
let lastDelivery=null,network='instagram-reels',shotIndex=0;
function socialPanel(side){
 const box=el('div',null,'social');
 box.append(el('h3','Compor para redes'),el('p','Adapta cada plano ao ecrã de destino. A linha dourada delimita a área para o texto e o logótipo.','guide'));
 const select=(name,list,value)=>{
  const s=el('select');s.setAttribute('aria-label',name);
  for(const [id,label] of list)s.append(new Option(label,id));
  s.value=value;return s;
 };
 const dest=select('Destino',data.profiles.map(p=>[p.id,p.name]),network);
 shotIndex=Math.min(shotIndex,data.beats.length-1);
 const num=select('Plano',data.beats.map((b,i)=>[i,'Plano '+(i+1)]),shotIndex);
 const selectors=el('div',null,'social-choice');selectors.append(dest,num);
 const form=el('div',null,'creative');box.append(selectors,form);
 let modified=false;
 function compose(){
  modified=false;form.replaceChildren();
  const p=data.profiles.find(p=>p.id===network),b=data.beats[shotIndex];
  const d={focus:b.focus,placement:b.placement,...data.plan.layouts[p.shape]?.[b.id],...data.plan.targets[p.id]?.[b.id]};
  const asset=select('Imagem ou vídeo',[['','Gravação original'],...data.assets.map(n=>[n,n])],d.asset??b.asset);
  const pos=select('Título no ecrã',[['top','No topo'],['left','À esquerda'],['center','Ao centro'],['right','À direita']],d.placement||(p.height>p.width?'top':'left'));
  const title=el('input');title.value=d.title??b.title;title.placeholder='Título';title.maxLength=68;
  const label=el('input');label.value=d.label??b.label;label.placeholder='Rótulo';label.maxLength=40;
  const control=(name,node)=>{node.setAttribute('aria-label',name);const t=el('label',name);t.append(node);return t};
  const slider=(n,value)=>{
   const f=el('input');f.type='range';f.min=0;f.max=100;f.value=Math.round(value*100);
   const l=control(n+' · '+f.value+'%',f);f.oninput=()=>l.firstChild.nodeValue=n+' · '+f.value+'%';return l;
  };
  const focus=String(d.focus??'0.5,0.5').split(',');
  const x=slider('Foco X',+focus[0]),y=slider('Foco Y',+focus[1]);
  const img=el('img',null,'native');img.alt='Composição de '+p.name+' com margens';img.hidden=true;
  const status=el('p','','guide'),preview=async()=>{
   if(locked)return;
   status.textContent='A preparar o enquadramento…';form.inert=true;
   try{
    const r=await api('frame',{revision:e.revision,target:p.id,beat:b.id});
    img.src=r.filename+'?v='+Date.now();img.hidden=false;
    status.className=r.review||r.issues.length?'warn':'guide';
    status.textContent=r.issues.length?'Revê a área de '+r.issues.join(', '):r.review?'O recorte retira muita imagem. Escolhe outro plano ou confirma o foco.':'Enquadramento estático com a primeira legenda. Confirma o movimento no vídeo.';
   }catch(err){status.textContent=err.message}finally{form.inert=false}
  };
  const persist=async reset=>{
   if(locked)return;
   const plan=clone(data.plan);
   const map=plan.targets[p.id]??={};
   if(reset)delete map[b.id];
   else{
    const patch={...map[b.id],asset:asset.value,title:title.value,label:label.value,placement:pos.value,focus:[x.lastChild.value/100,y.lastChild.value/100]};
    if(asset.value!==(d.asset??b.asset)){patch.offset=0;patch.effect='natural'}
    map[b.id]=patch;
   }
   form.inert=true;
   try{
    const r=await api('design',{plan,base:data.base,revision:e.revision});
    data.plan=r.plan;data.base=r.base;modified=false;
    if(reset){compose();return}
    await preview();
   }catch(err){show(err.message)}finally{form.inert=false}
  };
  form.oninput=()=>{modified=true;img.hidden=true;status.textContent='Guarda o plano para atualizar a prévia.'};
  form.append(el('p',p.width+' × '+p.height+'  ·  '+p.top+'% acima e '+p.bottom+'% abaixo','guide'),el('p',b.line||b.id,'spoken'),
   row(control('Imagem ou vídeo',asset),control('Posição',pos)),row(control('Título',title),control('Rótulo',label)),row(x,y),
   row(button('Ver guias',()=>modified?show('Guarda primeiro o plano.'):preview()),button('Repor',()=>persist(true),'time')),
   button('Guardar plano e pré-visualizar',()=>persist(false),'white'),status,img);
 }
 function choose(){
  if(modified&&!confirm('Descartar as alterações a este plano?')){dest.value=network;num.value=shotIndex;return}
  network=dest.value;shotIndex=Number(num.value);compose();
 }
 dest.onchange=num.onchange=choose;compose();
 box.append(el('h3','Exportar versões'),el('p','Cada versão inclui o vídeo, as legendas, uma capa e uma imagem com guias.','guide'));
 const checks=[];
 const all=button('Selecionar todos',()=>{const yes=checks.some(c=>!c.checked);checks.forEach(c=>c.checked=yes);all.textContent=yes?'Limpar seleção':'Selecionar todos'},'time');
 box.append(all);
 for(const target of data.profiles){
  const item=el('label',null,'social-target'),field=el('input');field.type='checkbox';field.value=target.id;
  field.checked=['instagram-reels','instagram-stories'].includes(target.id);
  const blocked=target.limit&&edited()>target.limit+.001;
  if(blocked){field.disabled=true;field.checked=false;item.title='Este perfil pede uma montagem mais curta.'}else checks.push(field);
  item.append(field,el('span',target.name),el('small',blocked?'Limite '+target.limit+' s':target.width+' × '+target.height));
  box.append(item);
 }
 const go=button('Exportar para redes',()=>{
  const targets=checks.filter(c=>c.checked).map(c=>c.value).join(',');
  if(!targets)return show('Seleciona pelo menos um destino.');
  if(modified)return show('Guarda o plano antes de exportar.');
  operate('social',{targets,base:data.base},'A adaptar os planos aos formatos selecionados…');
 },'white');box.append(go);
 if(lastDelivery){
  const p=el('p',lastDelivery.ready+' versões em '+lastDelivery.dir,'guide');box.append(p);
  for(const result of lastDelivery.results)if(result.status!=='ready')box.append(el('p',result.name+' · '+result.reason,'warn'));
 }
 side.append(box);
}
function panel(){
 const side=$('side'),actions=$('actions'),scroll=side.scrollTop;
 side.replaceChildren();actions.replaceChildren();
 $('heading').textContent=({cut:'Transcript',board:'Visual direction',review:'Review & notes'})[tab];
 $('count').textContent=tab==='cut'?data.words.length+' words':tab==='board'?e.clips.length+' shots':e.notes.length+' notes';
 for(const id of ['split','remove'])$(id).disabled=tab!=='cut';
 if(tab==='cut'){
  side.append(el('p','Click a word to remove or restore it. Timestamps on the left jump to the original recording.','guide'));
  let group,prev;
  for(const [pos,w] of data.words.entries()){
   if(!prev||w.start-prev.end>.42||tx.sentence(e.corrections?.[prev.id]||prev.text)){
    group=el('div',null,'line');group.dir=tx.direction(tx.words(data.words.slice(pos,pos+6)));group.append(button(clock(w.start),()=>jump(w.start,true),'time'));side.append(group);
   }
   const b=button(e.corrections?.[w.id]||w.text,()=>toggle(w),'word'+(e.clips.some(c=>selected(c,w))?'':' removed'));
   b.dir='auto';b.lang=data.typography.locale;b.style.fontFamily='"'+e.style.captionFont+'",'+data.stack;
   b.setAttribute('aria-pressed',String(!b.classList.contains('removed')));b.dataset.word=w.id;
   b.id=w.id;b.title=clock(w.start)+' · '+Math.round(w.confidence*100)+'%';group.append(b);prev=w;
  }
  const issues=data.suggest.issues,details=el('details');
  details.append(el('summary',issues.length+' item(s) to check'));
  for(const item of issues)details.append(button(clock(item.at)+'   '+item.label,()=>jump(item.at,true),'issue'));
  side.append(details,button('Reset initial suggestion',()=>{remember();e.clips=clone(data.suggest.clips);after()}));
  actions.append(
   button(data.gates.cut&&!dirty?'Open storyboard':'Approve cut',()=>data.gates.cut&&!dirty?go('board'):approveStage('cut'),'white'),
   ...(!data.gates.board?[button('Approve cut & board',()=>approveStage('all'))]:[])
  );
 }else if(tab==='board'){
  if(data.cfg.reference){const ref=el('img',null,'reference');ref.src='reference';side.append(el('p','Referência','guide'),ref)}
  const st=e.style;
  if(data.typography.review)side.append(el('p','Confirma caracteres e fontes na prévia · '+[...data.typography.missing,...data.typography.unavailable].join(' '),'warn'));
  if(data.audience){
   const a=data.audience,detail=el('details',null,'studio');
   detail.append(el('summary','Direção · '+a.name));
   for(const line of [a.direction,a.sound,a.verify])detail.append(el('p',line,'guide'));
   side.append(detail);
  }
  if(!dirty&&data.copy?.findings.length){
   for(const f of data.copy.findings)side.append(el('p',f.where+' · '+(f.excerpt||'')+' '+f.advice,'warn'));
  }
  const mix=el('details',null,'studio');mix.append(el('summary','Voz e volume final'));
  const setMix=(k,v)=>{e.mix={...e.mix,[k]:v}};
  const voice=field('Tratamento',e.mix?.voice||'original',['original','clean','dialogue','speech'],x=>setMix('voice',x));
  ['Original','Limpeza leve','Diálogo','Voz com ruído'].forEach((x,i)=>voice.lastChild.options[i].text=x);
  const levels=['Original',...Array.from({length:13},(_,i)=>String(i-24))];
  if(e.mix?.lufs!=null&&!levels.includes(String(e.mix.lufs)))levels.push(String(e.mix.lufs));
  const level=field('Volume em LUFS',e.mix?.lufs??'Original',levels,x=>setMix('lufs',x==='Original'?null:+x));
  mix.append(row(voice,level),el('p','Compara a voz em auscultadores. A normalização mede o programa inteiro.','guide'));side.append(mix);
  side.append(row(...['ink','accent','paper'].map((k,i)=>field(['Texto','Destaque','Fundo'][i],st[k],'color',x=>st[k]=x))));
  side.append(row(field('Título',st.titleFont,data.fonts,x=>st.titleFont=x),field('Legenda',st.captionFont,data.fonts,x=>st.captionFont=x),field('Legendar',st.captions,'checkbox',x=>st.captions=x)));
  if(e.brand)side.append(el('p','Identidade aplicada'+(e.brand.font?' · fonte incorporada':'')+(e.brand.logo?' · logótipo':'')+'.','guide'));
  side.append(el('p','Guarda para atualizar as imagens. Os efeitos e legendas entram na renderização.','guide'));
  for(const [i,b] of beats().entries()){
   const d=e.designs[b.id]||{},saved=data.beats.find(y=>y.id===b.id),wrap=el('div',null,'shot');
   wrap.dataset.beat=b.id;wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Direção de '+b.id);
   const set=(k,x)=>{e.designs[b.id]={...e.designs[b.id],[k]:x}};
   wrap.append(button(clock(b.at)+'   /   '+b.id,()=>jump(b.start),'time'),el('div',line(b)||'Sem fala','spoken'));
   const thumb=button('',()=>jump(b.start),'thumb');
   thumb.setAttribute('aria-label','Ver '+b.id);thumb.style.aspectRatio=data.cfg.width+'/'+data.cfg.height;
   if(data.cfg.height>data.cfg.width)thumb.classList.add('portrait');
   if(saved){const img=el('img');img.src=saved.still;img.alt='Plano '+(i+1);thumb.append(img)}
   if(e.brand?.logo){const logo=el('img',null,'mark');logo.src='logo';thumb.append(logo)}
   const t=el('span',d.title||'');t.style.color=st.ink;t.dir='auto';t.lang=data.typography.locale;t.style.fontFamily='"'+(e.brand?.font?'Marca':st.titleFont)+'",'+data.stack;thumb.append(t);wrap.append(thumb);
   if(saved?.missing)wrap.append(el('p','Falta o ficheiro '+saved.asset,'warn'));
   wrap.append(row(field('Título',d.title||'','text',x=>{set('title',x);t.textContent=x}),field('Rótulo',d.label||'','text',x=>set('label',x))),
    row(field('Visual',d.visual||saved?.visual||'','text',x=>set('visual',x))),
    row(field('B-roll',d.asset||'',['',...new Set([...data.assets,...(d.asset?[d.asset]:[])])],x=>set('asset',x)),field('Effect',d.effect||'natural',['natural','zoom-in','zoom-out','mono','contrast'],x=>set('effect',x))),
    row(field('Motion',d.motion||st.motion,data.motions,x=>set('motion',x)),field('Accent',d.tint||st.accent,'color',x=>set('tint',x)),field('Captions',d.captions??st.captions,'checkbox',x=>set('captions',x))));
   const finish=el('details',null,'studio');finish.append(el('summary','Cor, nitidez e ganho'));
   const grade=field('Cor',d.grade||'original',['original','natural','soft','warm','cool','silver'],x=>set('grade',x));
   ['Original','Natural','Suave','Quente','Fria','Prata'].forEach((x,i)=>grade.lastChild.options[i].text=x);
   const number=(key,title,start,min,max,step=.01)=>{
    const c=field(title,d[key]??start,'number',v=>set(key,v===''?start:Number(v)));Object.assign(c.lastChild,{min,max,step});return c;
   };
   finish.append(row(grade,number('gainDb','Ganho de voz (dB)',0,-30,12,.5)),row(number('brightness','Brilho',0,-.2,.2),number('contrast','Contraste',1,.65,1.4),number('gamma','Gama',1,.7,1.4)),row(number('saturation','Saturação',1,0,1.7),number('sharpen','Nitidez',0,0,1)));wrap.append(finish);
   if(data.cfg.target){
    const proof=button('Ver composição com guias',async()=>{
     if(dirty)return show('Guarda o storyboard para atualizar as guias.');
     proof.disabled=true;
     try{
      const shot=await api('frame',{revision:e.revision,target:data.cfg.target,beat:b.id,primary:true});
      const img=el('img');img.src=shot.filename+'?t='+Date.now();img.alt='Guias de '+b.id;thumb.replaceChildren(img);
      if(shot.review||shot.issues.length)show(shot.review?'Confirma o foco ou escolhe outro plano.':'Revê '+shot.issues.join(', '));
     }catch(err){show(err.message)}finally{proof.disabled=false}
    },'time');wrap.append(proof);
    let focus=d.focus||[.5,.5];
    const axis=(at,key)=>field(key,focus[at],'number',v=>{focus=[...focus];focus[at]=Number(v);set('focus',focus)});
    const points=row(axis(0,'Foco X'),axis(1,'Foco Y'),field('Posição',d.placement||(data.cfg.width<data.cfg.height?'top':'left'),['top','left','center','right'],v=>set('placement',v)));
    for(const input of points.querySelectorAll('input')){input.min=0;input.max=1;input.step=.05}
    wrap.append(points,button('Confirmar foco neste plano',()=>{remember();set('focus',focus);mark();show('Foco escolhido. Guarda o storyboard.')},'time'));
   }
   side.append(wrap);
  }
  const btn=button(data.gates.board&&!dirty?'Abrir revisão':'Aprovar storyboard',()=>data.gates.board&&!dirty?go('review'):approveStage('board'),'white');
  btn.disabled=!data.gates.cut;if(btn.disabled)side.append(el('p','Aprova o corte para continuar.','warn'));actions.append(btn);
 }else{
  side.append(el('p',data.gates.render?'Vê a versão renderizada e regista as alterações pelo tempo.':'A pré-visualização mostra o corte. Aprova o storyboard para renderizar os efeitos.','guide'));
  for(const b of beats()){const jumpBtn=button(clock(b.at)+'   '+(line(b)||b.id),()=>jump(b.start),'issue');jumpBtn.dataset.beat=b.id;side.append(jumpBtn)}
  const note=el('input');note.setAttribute('aria-label','Nota neste ponto');note.placeholder='Nota neste ponto…';note.maxLength=1200;
  const add=()=>{if(!note.value.trim())return;remember();e.notes.push({source:sec(Math.min(data.cfg.duration,toSource(v.currentTime))),beat:e.clips[index].id,text:note.value.trim()});after()};
  note.onkeydown=ev=>{if(ev.key==='Enter')add()};side.append(row(note,button('Adicionar',add)));
  for(const [i,n] of e.notes.entries()){
   const t=toTimeline(n.source),box=el('div',null,'note');
   box.append(button(t===null?'Fora do corte':clock(t),()=>jump(n.source),'time'),el('span',n.text),button('×',()=>{remember();e.notes.splice(i,1);after()},'time'));side.append(box);
  }
  if(!data.gates.render){
   const choice=el('select');choice.append(new Option('HyperFrames','hyperframes'),new Option('Remotion','remotion'));
   const master=el('input');master.type='checkbox';const toggleMaster=el('label','Include ProRes 422 HQ master (large file) ');toggleMaster.append(master);side.append(row(toggleMaster));
   const btn=button('Render',()=>operate('render',{engine:choice.value,master:master.checked},'Rendering shots…'),'white');btn.disabled=!data.gates.board;actions.append(choice,btn);
  }else if(!data.gates.final||dirty)actions.append(button('Approve final video',()=>approveStage('final'),'white'));
  else {socialPanel(side);actions.append(button(e.render?.master?'Export MP4 + MOV + SRT':'Export MP4 + SRT',()=>operate('export',{}),'white'))}
 }
 side.scrollTop=scroll;
}
function go(name){
 tab=name;source=false;v.pause();
 const src=tab==='review'&&data.gates.render?'review?key='+e.render.key:'preview';
 if(src!==v.getAttribute('src')){v.src=src;index=0;v.currentTime=src==='preview'?e.clips[0].start:0}
 document.querySelectorAll('nav button').forEach(n=>{n.classList.toggle('on',n.dataset.tab===tab);n.setAttribute('aria-pressed',String(n.dataset.tab===tab))});
 $('side').scrollTop=0;panel();highlight();
}
async function load(){
 data=await api('state');e=clone(data.edit);dirty=false;document.body.dataset.revision=e.revision;
 $('project').textContent=data.cfg.name;$('format').textContent=data.cfg.width+' × '+data.cfg.height+'  ·  '+data.cfg.fps+' fps';
 $('saved').textContent='Saved  ·  v'+e.revision;$('save').disabled=true;
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 if(e.brand?.font){const f=new FontFace('Marca','url(font)');f.load().then(x=>document.fonts.add(x))}
 go(tab);paint();
}
async function save(){if(dirty){await api('save',e);await load()}}
async function operate(op,opts,text){
 if(locked)return;locked=true;v.pause();document.querySelector('main').inert=true;document.querySelector('header').inert=true;
 try{
  await save();
  if(op==='save')return show('Changes saved.');
  if(text)show(text,true);
  const r=await api(op,{...opts,revision:e.revision});
  if(op==='social')lastDelivery=r;
  await load();
  if(op==='approve')go(opts.stage==='cut'?'board':'review');
  if(op==='social')$('side').scrollTop=$('side').scrollHeight;
  show(op==='social'?r.ready+' format(s) exported.':op==='export'?'Exported · '+r.file:op==='approve'?'Approval saved.':'Render complete.');
 }catch(err){show(err.message)}finally{locked=false;document.querySelector('main').inert=false;document.querySelector('header').inert=false}
}
function approveStage(stage){if(confirm('Confirm approval for '+({cut:'the cut',board:'the storyboard',final:'the final version',all:'cut & storyboard'})[stage]+'?'))operate('approve',{stage})}
$('save').onclick=()=>operate('save');$('play').onclick=play;v.onclick=play;v.onplay=()=>{$('play').textContent='Ⅱ';startTick()};v.onpause=()=>{$('play').textContent='▶';renderFrame()};v.onseeked=renderFrame;v.ontimeupdate=renderFrame;
$('prev').onclick=()=>jump(e.clips[Math.max(0,index-1)].start);$('next').onclick=()=>jump(e.clips[Math.min(index+1,e.clips.length-1)].start);
$('full').onclick=()=>v.requestFullscreen();$('split').onclick=split;$('remove').onclick=remove;
$('undo').onclick=()=>travel(undo,redo);$('redo').onclick=()=>travel(redo,undo);
$('switch').onclick=()=>{source=!source;jump(v.currentTime,source);highlight()};
$('zoom').oninput=paint;window.onresize=()=>{if(e)paint()};
document.querySelectorAll('nav button').forEach(n=>n.onclick=()=>go(n.dataset.tab));
document.addEventListener('keydown',ev=>{if(locked||tlDialog.open||/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))return;
 if(ev.code==='Space'&&ev.target.tagName!=='BUTTON'){ev.preventDefault();play()}
 if(ev.ctrlKey&&ev.key==='z'){ev.preventDefault();travel(undo,redo)}
 if(ev.ctrlKey&&ev.key==='s'){ev.preventDefault();operate('save')}
});
window.onbeforeunload=ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}};
const tlDialog=$('timelineDialog');

function tlExplain(){
 const format=$('tlFormat').value;
 $('tlFormatHelp').textContent=format==='resolve'?'Um ficheiro com a montagem e o material usado. No Resolve usa File › Import › Timeline.':format==='all'?'Inclui as quatro sequências e uma segunda cópia dos ficheiros no OTIOZ.':'Leva a pasta inteira. Se mudares de computador, volta a ligar os ficheiros na pasta media.';
 $('tlHandleWarning').hidden=+$('tlHandles').value===0;
 $('tlCreate').textContent=dirty?'Guardar e criar projeto editável':'Criar projeto editável';
}
$('tlFormat').onchange=$('tlHandles').onchange=tlExplain;
$('tlClose').onclick=()=>tlDialog.close();
tlDialog.oncancel=event=>{if(locked)event.preventDefault()};
$('tlOpen').onclick=()=>{
 if(!data||locked)return;
 v.pause();
 $('tlSpec').textContent=data.cfg.width+' × '+data.cfg.height+' · '+data.cfg.fps+' fps · '+e.clips.length+(e.clips.length===1?' plano':' planos')+' · '+clock(edited());
 $('tlNotes').checked=$('tlGraphics').checked=false;
 $('tlHandles').value='0';$('tlNotes').disabled=!e.notes.length;
 $('tlGraphics').disabled=!data.gates.board||dirty;
 $('tlGraphicHelp').textContent=$('tlGraphics').disabled?'Disponível depois de guardar e aprovar o corte e o storyboard. Os títulos seguem como marcadores.':'Podes mover a camada com títulos, logótipo e legendas. O texto da camada fica renderizado.';
 $('tlResult').hidden=true;$('tlForm').hidden=false;$('tlStatus').textContent='';
 tlExplain();tlDialog.showModal();
};
$('tlCreate').onclick=async()=>{
 if(locked)return;
 const options={format:$('tlFormat').value,handles:+$('tlHandles').value,notes:$('tlNotes').checked,graphics:$('tlGraphics').checked};
 locked=true;
 $('tlForm').inert=true;$('tlClose').disabled=true;$('tlStatus').textContent='A preparar a montagem e a verificar cada pista…';
 try{
  await save();
  const result=await api('timeline',{revision:e.revision,...options});
  const folder=el('input');folder.readOnly=true;folder.value=result.folder;folder.setAttribute('aria-label','Pasta de exportação');folder.onclick=()=>folder.select();
  const reveal=button('Abrir pasta',async()=>{
   try{await api('open-timeline',{id:result.id,revision:e.revision})}
   catch(err){$('tlStatus').textContent=err.message}
  },'white');
  const copy=button('Copiar caminho',async()=>{
   try{await navigator.clipboard.writeText(result.folder);copy.textContent='Copiado'}catch{folder.select()}
  });
  const more=button('Criar outra versão',()=>{$('tlForm').hidden=false;$('tlResult').hidden=true;$('tlStatus').textContent='';tlExplain()});
  $('tlForm').hidden=true;
  $('tlResult').replaceChildren(el('h3','Projeto editável criado'),el('p',result.files.join(' · ')),...result.tracks.map(tr=>el('div',tr.name+' · '+tr.clips)),folder,row(reveal,copy),el('p','Consulta LEIA-ME.txt para abrir a montagem e conferir o som, os cortes e as legendas.'),more);
  $('tlResult').hidden=false;$('tlStatus').textContent='';tlDialog.scrollTop=0;reveal.focus();
 }catch(err){$('tlStatus').textContent=err.message}
 finally{locked=false;$('tlForm').inert=false;$('tlClose').disabled=false}
};
function connectEvents(){
 if(typeof EventSource==='undefined')return;
 const es=new EventSource('events');
 es.addEventListener('revision',ev=>{
  if(locked||!e)return;
  try{
   const {revision}=JSON.parse(ev.data);
   if(revision===e.revision)return;
   if(!dirty){load().then(()=>{renderFrame();show('Project updated externally (rev '+revision+').')}).catch(()=>{})}
   else{show('Project updated externally (rev '+revision+'). Save or reload to sync.',true)}
  }catch{}
 });
}
load().then(()=>{renderFrame();connectEvents()}).catch(err=>show(err.message,true));
