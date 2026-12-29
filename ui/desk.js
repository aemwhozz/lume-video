'use strict';
const $=id=>document.getElementById(id),popup=$('popup');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
let library,agent='',project=null,busy=false,excluded=false,stamp='',last='';
let ideaDirection={},provider='native';
const active=()=>project?.items.filter(i=>!i.removed)||[];
const duration=n=>n.toLocaleString('pt-PT',{maximumFractionDigits:2})+' s';
const size=bytes=>bytes>=1e9?(bytes/1e9).toFixed(2)+' GB':bytes>=1e6?(bytes/1e6).toFixed(1)+' MB':Math.ceil(bytes/1e3)+' KB';
const type={image:'Imagem',video:'Vídeo',audio:'Áudio'};
const mode=()=>document.querySelector('[name=mode]:checked').value;
const draft=()=>({mode:mode(),agent,provider,brief:$('brief').value,target:$('target').value,speech:$('speech').checked});
function error(e){$('error').textContent=e?.message||e||'';$('error').hidden=!$('error').textContent}
function refreshDirection(){
 if(!library?.creative)return;
 const d=project?.direction||ideaDirection;
 const summary=['subject','source','light','camera','sound'].flatMap(k=>d[k]?[library.creative.choices[k][1][d[k]]]:[]);
 if(provider!=='native')summary.push(provider==='higgsfield'?'Avaliar Higgsfield':'Avaliar outro serviço');
 $('lookSummary').textContent=summary.join(' · ')||(Object.keys(d).length?'Direção personalizada':'A IA pode ajudar-te a escolher.');
 const idea=!active().length,canStart=!idea||!!$('brief').value.trim()||!!Object.keys(d).length;
 $('show').disabled=$('copy').disabled=!canStart;
 if(idea){
  $('modehelp').textContent='Podes começar só com uma ideia. Quando tiveres imagens ou som, adiciona-os aqui para montar o vídeo.';
  $('returnHelp').textContent='Junta os materiais antes de pedir à IA o plano de montagem.';
 }
}
$('creative').onclick=async()=>{
 if(!library?.creative||busy)return error('Volta a abrir o Lume para usar esta opção.');
 const {choices,colors}=library.creative,fields={},main=el('div',null,'lookGrid'),details=el('details',null,'lookMore'),styling=el('div',null,'lookGrid');
 const current=project;
 const msg=el('p','','alert');msg.setAttribute('role','alert');
 const label=(caption,node)=>{const l=el('label',caption);l.append(node);return l};
 const pick=(id,options,placeholder)=>{
  const s=el('select');s.id=id;
  if(placeholder)s.add(new Option(placeholder,''));
  for(const [key,value] of Object.entries(options))s.add(new Option(value,key));
  return s;
 };
 for(const [k,[title,options]] of Object.entries(choices)){
  fields[k]=pick('look-'+k,options,'Decidir com a IA');
  (['subject','source','light','camera','rhythm','sound'].includes(k)?main:styling).append(label(title,fields[k]));
 }
 for(const [k,title] of Object.entries(colors)){
  const field=el('input');field.id='look-'+k;field.placeholder='#RRGGBB';field.maxLength=7;
  fields[k]=field;styling.append(label(title,field));
 }
 const fill=d=>{for(const [k,node] of Object.entries(fields))node.value=d[k]||''};
 const values=()=>Object.fromEntries(Object.entries(fields).map(([k,node])=>[k,node.value.trim()]).filter(([,v])=>v));
 fill(current?.direction||ideaDirection);
 details.append(el('summary','Cor, letras e legendas'),styling);
 const external=pick('provider',{native:'Ferramentas do agente',higgsfield:'Avaliar o Higgsfield',other:'Avaliar outro serviço'});
 external.value=provider;
 const notice=el('p',null,'note');
 external.onchange=()=>{notice.textContent=external.value==='native'?'O agente começa pelos recursos que já tem.':'Só nesta sessão do projeto. Pede ao agente uma estimativa na tua conta. Esta escolha não autoriza envios nem despesas.'};
 external.onchange();
 const existing=el('div',null,'lookGrid'),saveArea=el('details',null,'lookMore');
 const scope=pick('look-scope',{project:'Só neste projeto',brand:'Marca · todos os projetos'}),name=el('input');
 name.id='look-name';name.placeholder='Ex. Estúdio prateado';name.maxLength=64;
 const saveFields=el('div',null,'lookGrid');
 saveFields.append(label('Disponível em',scope),label('Nome do modelo',name));
 const apply=btn('Aplicar direção',()=>commit(false),'primary'),save=btn('Aplicar e guardar modelo',()=>commit(true));
 apply.id='applyLook';save.id='saveLook';
 saveArea.append(el('summary','Guardar como modelo'),el('p','Guarda só as escolhas visuais e sonoras. O texto, os ficheiros, as notas e os serviços ficam de fora.','note'),saveFields,save);
 async function commit(asTemplate){
  msg.textContent='';apply.disabled=save.disabled=true;
  try{
   const direction=values();
   if(asTemplate&&!name.value.trim())throw Error('Dá um nome ao modelo.');
   if(current){
    if(asTemplate)await api('template/'+current.id,{op:'save',scope:scope.value,name:name.value.trim(),direction,revision:current.directionRevision});
    const state=await api('direction/'+current.id,{direction,revision:current.directionRevision});
    current.directionRevision=state.revision;current.direction=state.direction;
    await reload(current.id);
   }else{
    await api('idea',{direction});ideaDirection=direction;
   }
   provider=external.value;explain();popup.close();
   $('status').textContent=asTemplate?'Modelo guardado. A próxima montagem usará esta direção.':'Direção incluída no próximo pedido.';
  }catch(e){msg.textContent=e.message;msg.scrollIntoView({block:'nearest'})}
  finally{apply.disabled=save.disabled=false}
 }
 modal('Direção e som',el('p','Escolhe só o que já sabes. O agente usa estas indicações para propor uma prova curta antes da montagem.','note'),existing,main,details,
  label('Recursos para criar',external),notice,current?saveArea:el('p','Cria um projeto para guardar ou abrir modelos.','note'),msg,apply);
 popup.scrollTop=0;
 if(!current)return;
 try{
  const list=await api('templates/'+current.id,{});
  if(!list.length)return;
  const choose=pick('look-templates',Object.fromEntries(list.map((item,i)=>[i,(item.scope==='brand'?'Marca':'Projeto')+' · '+item.name])),'Abrir modelo…');
  const load=btn('Carregar',async()=>{
   if(!choose.value)return;
   try{fill(await api('template/'+current.id,{op:'load',...list[+choose.value]}));msg.textContent='Confirma as escolhas e aplica a direção.'}catch(e){msg.textContent=e.message}
  });load.id='loadLook';
  existing.append(label('Modelos guardados',choose),load);
 }catch(e){msg.textContent=e.message}
};

function assistantDialog(){
 if(!library||busy)return;
 if(!library.assistants)return error('Volta a abrir o Lume para usares a versão atualizada.');
 const select=el('select'),help=el('p','','note'),text=el('textarea'),status=el('p','','note');
 select.id='assistantSelect';select.setAttribute('aria-label','Escolher assistente');
 select.replaceChildren(...library.assistants.map(p=>new Option(p.name,p.id)));
 select.value=agent||'dot';text.rows=7;text.readOnly=true;text.setAttribute('aria-label','Preferência para a IA');
 const docs=el('a','Ver instruções oficiais','link'),download=el('a','Descarregar skill leve','link'),links=el('div',null,'row agentLinks');
 docs.target='_blank';docs.rel='noreferrer noopener';download.href='skill.zip';download.download='lume-video-planner.zip';
 const plain=el('a','Guia para o chat (.txt)','link');
 plain.href='planner.txt';plain.download='Lume-para-IA.txt';
 links.append(docs,plain,download);
 const copy=btn('Copiar preferência',async()=>{
  try{await navigator.clipboard.writeText(text.value);status.textContent='Copiado. Cola na conversa ou nas preferências do assistente, se disponíveis.'}
  catch{text.select();status.textContent='Copia o texto selecionado.'}
 });
 const extra=el('details',null,'agentMore'),summary=el('summary','Opcional · Consultar versões no Muse');
 const connector=el('textarea'),more=el('a','Como funcionam os conectores','link');
 connector.readOnly=true;connector.setAttribute('aria-label','Pedido de conector para o Muse');connector.rows=6;
 more.target='_blank';more.rel='noreferrer noopener';
 const copyConnector=btn('Copiar pedido de conector',async()=>{
  try{await navigator.clipboard.writeText(connector.value);copyConnector.textContent='Copiado para colar no Muse'}
  catch{connector.select();copyConnector.textContent='Copia o texto selecionado'}
 });
 extra.append(summary,el('p','Pede ao Muse para consultar a última versão pública no GitHub. Esta consulta não usa a tua conta GitHub nem acede aos teus vídeos.','note'),connector,copyConnector,more);
 const apply=btn('Usar neste projeto',()=>{
  agent=select.value;
  document.querySelector('[name=mode][value=chat]').checked=true;
  $('speech').checked=false;explain();popup.close();
 },'primary');
 function selectAgent(){
  const p=library.assistants.find(p=>p.id===select.value);
  extra.hidden=!p.connector;extra.open=false;connector.value=p.connector||'';more.href=p.connectorHelp||p.docs;
  copyConnector.textContent='Copiar pedido de conector';
  help.textContent=p.help;text.value=p.preference;docs.href=p.docs;
  download.hidden=!['duet','other'].includes(p.id);
  status.textContent='';apply.textContent=p.id==='other'?'Usar outro agente':'Usar o '+p.name;
 }
 select.onchange=selectAgent;selectAgent();
 modal('Escolher assistente',select,help,links,el('h3','Como sugerir o Lume'),el('p','Podes copiar esta preferência mesmo sem projeto. O Lume não altera as definições da tua conta.','note'),text,copy,status,extra,apply);
 popup.scrollTop=0;
}
$('assistant').onclick=assistantDialog;
$('endSession').onclick=()=>{
 const close=btn('Terminar sessão local',async()=>{
  close.disabled=true;
  try{
   await api('close',{});
   location.replace('about:blank');
  }catch(e){close.disabled=false;msg.textContent=e.message}
 },'primary');
 const msg=el('p','','alert');
 modal('Privacidade e sessão',
  el('p','O Lume guarda cópias, prévias, transcrições e versões na pasta do projeto. Excluir um ficheiro da seleção conserva a cópia.','privateInfo'),
  el('h3','Antes de partilhar'),
  el('p','Usa Ver pedido para conferir o texto. O chat recebe o que colares ou anexares. Para material sensível, verifica também o histórico da área de transferência e a sincronização da pasta.','note'),
  el('h3','Ao terminar'),
  el('p','Guarda os teus ajustes e fecha as abas de edição. Terminar desliga esta sessão e os editores abertos por ela. Os ficheiros mantêm-se no disco. Outras sessões e agentes continuam independentes.','note'),
  msg,close);
};
function assistantUI(){
 const selected=library?.assistants?.find(a=>a.id===agent);
 const local=document.querySelector('[name=mode][value=local]');
 $('assistant').textContent=selected?.name||'Escolher assistente';
 local.disabled=!!selected&&!selected.local;
 if(local.disabled)document.querySelector('[name=mode][value=chat]').checked=true;
 return selected;
}
function explain(){
 if(!library)return;
 const selected=assistantUI(),local=mode()==='local';
 $('modehelp').textContent=local?'Para uma IA com acesso aos teus ficheiros. O pedido inclui o caminho da pasta e os nomes dos ficheiros.':'Para um chat sem acesso à pasta. O pedido leva IDs e tempos, sem nomes de ficheiros. Anexa as prévias só se quiseres partilhá-las.';
 if(selected&&local)$('modehelp').textContent=(selected.id==='dot'?'Só com acesso ao computador autorizado no Dot. ':selected.id==='duet'?'Só para uma sessão local autorizada do Claude Code. ':'')+$('modehelp').textContent;
 if(selected?.id==='muse')$('modehelp').textContent='Cola o pedido no Muse. Os nomes e caminhos dos ficheiros ficam de fora. Partilha só as prévias e os excertos de fala que escolheres.';
 $('returnHelp').textContent=local?'O primeiro corte aparece em Montagens. Se a IA não conseguir abrir a pasta, copia o pedido em Chat na web.':'Pede ao chat o plano em JSON. Confirma a ordem dos planos antes de criar a montagem.';
 $('status').textContent='';refreshDirection();
}
function lock(message){
 busy=!!message;
 for(const id of ['projects','new','add','drop','controls','excluded'])$(id).disabled=busy;
 $('grid').inert=busy;
 $('progress').hidden=!busy;$('detail').textContent=message||'';$('progress').querySelector('progress').removeAttribute('value');
}
async function api(route,data){
 const r=await fetch(route,data===undefined?{}:{method:'POST',headers:{'X-Lume':'studio','Content-Type':'application/json'},body:JSON.stringify(data)});
 const j=await r.json();if(!r.ok)throw Error(j.error||'Não foi possível concluir.');return j;
}
function modal(title,...nodes){
 $('dialogue').replaceChildren(el('h2',title),...nodes);
 if(!popup.open)popup.showModal();
}
popup.addEventListener('close',()=>{
 for(const node of $('dialogue').querySelectorAll('video,audio')){node.pause();node.removeAttribute('src');node.load()}
 $('dialogue').replaceChildren();
});
function excerptDialog(p,f){
 const v=el('video'),panel=el('section',null,'excerpt'),fields=el('div',null,'lookGrid');
 v.src='media/'+p.id+'/'+f.id;v.controls=true;v.playsInline=true;v.preload='metadata';
 const message=el('p','','note'),results=el('div',null,'candidates'),output=el('div'),buttons=el('div',null,'row cutActions');
 message.setAttribute('role','status');
 let playing=false;
 const input=(caption,initial,id)=>{
  const field=el('input'),label=el('label',caption);
  field.type='number';field.min='0';field.max=String(f.duration);field.step='.001';field.value=String(initial);field.id=id;
  const mark=btn('Marcar aqui',()=>{field.value=v.currentTime.toFixed(3);playing=false;output.replaceChildren()},'link');
  field.oninput=()=>{playing=false;output.replaceChildren()};
  mark.setAttribute('aria-label','Marcar '+caption.toLowerCase()+' na posição atual');
  const wrap=el('div');label.append(field);wrap.append(label,mark);fields.append(wrap);return field;
 };
 const start=input('Início em segundos',0,'clipStart'),end=input('Fim em segundos',Math.min(4,f.duration),'clipEnd');
 const query=el('input');query.type='search';query.placeholder='Procurar uma frase da transcrição';query.maxLength=300;
 query.setAttribute('aria-label','Frase da transcrição');query.hidden=!f.transcribed;
 const lockPanel=on=>{for(const n of panel.querySelectorAll('button,input'))n.disabled=on};
 const request=async(route,data)=>api(route+'/'+p.id+'/'+f.id,{revision:p.revision,...data});
 const find=btn('Sugerir momentos',async()=>{
  message.textContent='A analisar a gravação…';results.replaceChildren();lockPanel(true);
  try{
   const r=await request('moments',{query:query.value});
   for(const c of r.candidates){
    const why=c.reasons.map(k=>({visual_change:'imagem',sound_attack:'som',speech:'fala',question:'pergunta',number:'número',phrase:'frase'})[k]).join(' · ');
    const choice=btn(c.start.toFixed(3)+' – '+c.end.toFixed(3)+' s  ·  '+(c.text||why),()=>{
     for(const b of results.children)b.setAttribute('aria-pressed',String(b===choice));
     playing=false;v.pause();start.value=c.start;end.value=c.end;v.currentTime=c.start;output.replaceChildren();
     message.textContent='Confirma o início e o fim em Ver corte.';
    });
    results.append(choice);
   }
   message.textContent=r.candidates.length?'Escolhe um momento e confirma o contexto.':'Não encontrei esse momento. Experimenta outra frase ou marca os tempos.';
  }catch(e){message.textContent=e.message}finally{lockPanel(false)}
 });
 find.id='findMoments';query.oninput=()=>{find.textContent=query.value.trim()?'Procurar frase':'Sugerir momentos'};
 query.onkeydown=e=>{if(e.key==='Enter')find.click()};
 const range=()=>{
  if(!v.paused)v.pause();
  const a=start.valueAsNumber,b=end.valueAsNumber;
  if(!(a>=0&&b>a&&b<=f.duration+.0005))throw Error('Revê o intervalo entre 0 e '+f.duration+' segundos.');
  return {start:a,end:b};
 };
 const preview=btn('Ver corte',async()=>{
  try{v.currentTime=range().start;playing=true;await v.play();tick()}catch(e){playing=false;message.textContent=e.message}
 });
 function tick(){
  if(!playing||!v.isConnected)return;
  if(v.currentTime>=end.valueAsNumber){v.pause();v.currentTime=end.valueAsNumber;playing=false}
  else requestAnimationFrame(tick);
 }
 v.onpause=()=>{playing=false};
 const save=async format=>{
  lockPanel(true);v.pause();output.replaceChildren();
  try{
   const times=range();message.textContent='A criar o excerto…';
   const r=await request('excerpt',{...times,format});
   const link=el('a','Descarregar '+format.toUpperCase()+' · '+size(r.bytes),'btn');
   link.href='excerpt/'+p.id+'/'+r.file;link.download=r.file;
   const media=el(format==='gif'?'img':'video');media.src=link.href;
   if(format==='gif')media.alt='GIF criado';else{media.controls=true;media.playsInline=true}
   message.textContent='Guardado em exports · '+r.width+' × '+r.height+' · '+duration(r.seconds);
   output.append(link,media);
  }catch(e){message.textContent=e.message}finally{lockPanel(false)}
 };
 buttons.append(preview,btn('Criar MP4',()=>save('mp4')),btn('Criar GIF',()=>save('gif'),'warmCut'));
 panel.append(v,fields,buttons,el('p','GIF sem som · 540 px de largura · 20 fps · até 60 s. O MP4 mantém o som disponível.','note'),query,find,message,results,output);
 modal('Cortar vídeo',panel);popup.scrollTop=0;
}

function previewMedia(p,f){
 const media=el(f.kind==='image'?'img':f.kind),message=el('p','','note');
 media.src='media/'+p.id+'/'+f.id;
 if(f.kind!=='image'){
  media.controls=true;media.playsInline=true;media.preload='metadata';
  media.ontimeupdate=()=>{message.textContent=duration(media.currentTime)+' / '+duration(f.duration)};
 }else media.alt=f.name;
 media.onerror=()=>{message.textContent='O navegador não conseguiu abrir este formato. A prévia continua disponível no projeto.'};
 modal(f.name,media,message);
}
function fail(err){lock();error(err)}
async function getLibrary(){
 library=await api('library');$('files').accept=library.accept;
 $('projects').replaceChildren(new Option('Projeto sem título',''),...library.collections.map(c=>new Option(c.name,c.id)));
 $('target').replaceChildren(new Option('Decidir com a IA',''),...library.targets.map(([id,name])=>new Option(name,id)));
}
function display(p){
 const change=p?.id!==project?.id;
 project=p;
 if(change){provider='native';ideaDirection={};excluded=false;$('brief').value=p?.request?.brief||'';$('target').value=p?.request?.target||'';explain()}
 $('projects').value=p?.id||'';
 $('where').textContent='Ficheiros locais  ·  '+library.parent+(p?'  /  '+p.id:'');
 const selected=active(),removed=p?.items.filter(f=>f.removed)||[];
 $('count').textContent=selected.length?selected.length+(selected.length===1?' ficheiro':' ficheiros'):'';
 $('size').textContent=selected.length?size(selected.reduce((n,x)=>n+x.bytes,0))+' em cópias locais':'Os originais ficam intactos.';
 $('drop').hidden=!!p?.items.length&&(!!selected.length||excluded);
 $('excluded').hidden=!removed.length;
 $('excluded').textContent=excluded?'Ocultar excluídos':'Ver excluídos ('+removed.length+')';
 $('withSpeech').hidden=!selected.some(f=>f.transcribed);
 if(change||!selected.some(f=>f.transcribed))$('speech').checked=false;
 $('grid').replaceChildren();
 for(const f of p?.items||[]){
  if(f.removed&&!excluded)continue;
  const item=el('figure',null,f.removed?'muted':''),img=el('img'),cap=el('figcaption'),name=el('strong',f.name),meta=el('div',null,'row aux');
  img.src='thumbnail/'+p.id+'/'+f.id;img.alt=f.kind==='audio'?'Onda sonora':'Prévia de '+f.name;
  if(!f.removed)cap.append(el('span',String(selected.indexOf(f)+1).padStart(2,'0'),'small'));
  name.dir='auto';name.title=f.name;
  const remove=btn(f.removed?'＋':'×',async()=>{
   lock('A atualizar a seleção…');
   try{await api('include/'+p.id+'/'+f.id,{keep:f.removed});await reload(p.id);lock();explain()}catch(e){fail(e)}
  },'square');
  remove.title=f.removed?'Voltar a incluir':'Excluir da seleção';remove.setAttribute('aria-label',remove.title+' · '+f.name);
  cap.append(name,remove);
  meta.append(el('span',type[f.kind]+' · '+(f.duration?duration(f.duration):f.width+' × '+f.height)));
  if(f.hasAudio&&!f.removed)meta.append(btn(f.transcribed?'Ver fala':'Transcrever',()=>transcribe(f),'link'));
  const thumb=btn('',()=>previewMedia(p,f),'thumb');
  thumb.setAttribute('aria-label','Abrir prévia · '+f.name);thumb.append(img);thumb.disabled=f.removed;
  item.append(thumb,cap,meta);
  if(!f.removed&&f.kind==='video')item.append(btn('Cortar · MP4 ou GIF',()=>excerptDialog(p,f),'link cutVideo'));
  $('grid').append(item);
 }
 for(const key of ['copy','show','map','paste'])$(key).disabled=!selected.length;
 refreshDirection();versions(p?.versions||[]);
}
function versions(list){
 $('out').hidden=!list.length;$('versions').replaceChildren();$('nversions').textContent=list.length||'';
 for(const [index,v] of list.entries()){
  const div=el('div',null,'version'),info=el('div'),review=el('a','Abrir editor','btn');
  const name=library.targets.find(t=>t[0]===v.target)?.[1]||v.target;
  info.append(el('strong','Versão '+(list.length-index)+' · '+name),el('span',duration(v.seconds)+' · '+v.shots+(v.shots===1?' plano':' planos'),'small'));
  review.href='editor/'+project.id+'/'+v.id;review.target='_blank';review.rel='noopener';
  div.append(info,btn('Ver corte',()=>{
   const player=el('video');player.src='rough/'+project.id+'/'+v.id;player.controls=true;player.playsInline=true;
   modal('Primeiro corte',player,el('p','Revê o ritmo e o som. Os títulos e efeitos ficam no storyboard para aprovação.','note'));
  }),review);$('versions').append(div);
 }
 last=list[0]?.id||'';
}
async function reload(id){
 const p=id?await api('state/'+id):null;
 display(p);location.hash=id||'';
}
async function create(name){
 const saved=project?null:{...draft(),direction:ideaDirection};
 let p=await api('new',{name});
 if(saved&&Object.keys(saved.direction).length){
  await api('direction/'+p.id,{direction:saved.direction,revision:p.directionRevision});p=await api('state/'+p.id);
 }
 $('projects').add(new Option(p.name,p.id));display(p);location.hash=p.id;
 if(saved){$('brief').value=saved.brief;$('target').value=saved.target;provider=saved.provider;explain()}
}
$('projects').onchange=async()=>{lock('A abrir…');try{error();await reload($('projects').value);explain();lock()}catch(e){fail(e)}};
$('new').onclick=()=>{
 const field=el('input'),msg=el('p','','alert');field.placeholder='Nome do projeto';field.setAttribute('aria-label','Nome do projeto');field.maxLength=90;
 const action=btn('Criar projeto',async()=>{try{action.disabled=true;await create(field.value.trim());popup.close();error()}catch(e){msg.textContent=e.message;action.disabled=false}},'primary');
 field.onkeydown=e=>{if(e.key==='Enter')action.click()};modal('Novo projeto',field,msg,action);field.focus();
};
$('excluded').onclick=()=>{excluded=!excluded;display(project)};
function send(file){
 return new Promise((yes,no)=>{
  const req=new XMLHttpRequest();req.open('POST','upload/'+project.id);req.responseType='json';
  req.setRequestHeader('X-Lume','studio');req.setRequestHeader('X-Name',encodeURIComponent(file.name));
  req.upload.onprogress=e=>{if(e.lengthComputable)$('progress').querySelector('progress').value=e.loaded/e.total};
  req.onload=()=>req.status===200?yes(req.response):no(Error(req.response?.error||'Formato não suportado.'));
  req.onerror=()=>no(Error('A cópia foi interrompida.'));req.send(file);
 });
}
async function add(files){
 if(busy||!files.length)return;
 const errors=[];let same=0;
 try{
  lock('A preparar o projeto…');error();
  if(!project){
   const saved=draft(),title=files[0].name.replace(/\.[^.]+$/,'').slice(0,75).trim()||'Montagem';
   await create(title);$('brief').value=saved.brief;$('target').value=saved.target;
  }
  for(const [i,f] of files.entries()){
   lock('A importar '+(i+1)+' de '+files.length+' · '+f.name);
   try{const r=await send(f);if(r.duplicate)same++}catch(e){errors.push(f.name+' · '+e.message)}
  }
  await reload(project.id);explain();lock();
  if(same)$('status').textContent=same+(same===1?' ficheiro já estava no projeto.':' ficheiros já estavam no projeto.');
  error(errors.join('\n'));
 }catch(e){fail(e)}
}
$('drop').onclick=$('add').onclick=()=>$('files').click();
$('files').onchange=()=>{add(Array.from($('files').files));$('files').value=''};
let drag=0;
document.ondragover=e=>e.preventDefault();
document.ondragenter=e=>{e.preventDefault();if(!popup.open&&!busy&&++drag>0)document.body.classList.add('drag')};
document.ondragleave=()=>{if(--drag<=0){drag=0;document.body.classList.remove('drag')}};
document.ondrop=e=>{e.preventDefault();drag=0;document.body.classList.remove('drag');if(!popup.open)add([...e.dataTransfer.files])};
async function transcribe(f){
 try{
  lock('A transcrever localmente · '+f.name);error();
  const result=await api('listen/'+project.id+'/'+f.id,{});
  const text=el('textarea');text.value=result.text||'Não detetei fala.';text.readOnly=true;text.dir='auto';
  await reload(project.id);$('speech').checked=false;explain();lock();modal('Fala · '+result.language,text,el('p','A mensagem pode incluir até 2 000 caracteres por gravação, com tempos. Podes desmarcar a opção antes de copiar.','note'));
 }catch(e){fail(e)}
}
for(const field of document.querySelectorAll('input[name=mode],#brief,#target,#speech'))field.oninput=()=>{if(field.name==='mode')$('speech').checked=false;explain()};
function showPrompt(text){
 const request=draft(),t=el('textarea');t.readOnly=true;t.value=text;t.rows=12;t.setAttribute('aria-label','Pedido para a IA');
 modal('Pedido para a IA',el('p',mode()==='local'&&active().length?'Este pedido revela a pasta e os nomes dos ficheiros. Copia apenas para um agente local de confiança.':request.speech?'Este pedido inclui excertos de fala. Confirma que os podes partilhar.':'Confere o texto que vais partilhar.','note'),t,btn('Copiar',async()=>{try{await navigator.clipboard.writeText(text);popup.close();copied();if(project)await api('remember/'+project.id,request)}catch(e){if(t.isConnected)t.select();else error(e)}},'primary'));
 t.select();
}
function copied(){
 $('status').textContent=mode()==='local'?'Copiado. Cola na conversa com o agente. Podes acrescentar o que queres mudar.':'Copiado. Cola no chat e anexa as prévias que quiseres mostrar.';
}
async function promptText(copy){
 try{
  error();lock('A preparar o pedido…');
  const review=mode()==='local'||$('speech').checked;
  const {text}=project?await api('handoff/'+project.id,{...draft(),remember:copy&&!review}):await api('idea',{...draft(),direction:ideaDirection});lock();
  if(review)return showPrompt(text);
  if(copy){try{await navigator.clipboard.writeText(text);copied();return}catch{}}
  showPrompt(text);
 }catch(e){fail(e)}
}
$('copy').onclick=()=>promptText(true);$('show').onclick=()=>promptText(false);

async function sheet(items,offset){
 const canvas=el('canvas'),tiles=[];
 for(const [i,f] of items.entries()){
  if(f.samples.length){while(tiles.length%3)tiles.push(null)}
  const number=offset+i+1;
  if(f.samples.length)f.samples.forEach((at,idx)=>tiles.push({number,f,route:'sample'+idx,label:'@ '+duration(at)}));
  else tiles.push({number,f,route:'thumbnail',label:f.duration?duration(f.duration):''});
 }
 const cols=Math.min(tiles.length,3);
 canvas.width=cols*504;canvas.height=Math.ceil(tiles.length/cols)*340;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#111213';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='#f4f0ec';ctx.font='20px monospace';
 for(const [i,tile] of tiles.entries()){
  if(!tile)continue;
  const {f,number,route,label}=tile;
  const img=el('img'),x=(i%cols)*504+12,y=Math.floor(i/cols)*340+12;
  img.src=route+'/'+project.id+'/'+f.id;await img.decode();
  ctx.drawImage(img,x,y,480,270);
  ctx.fillText('#'+number+'  '+f.id+'   '+type[f.kind]+'  '+label,x,y+303,480);
 }
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Não foi possível guardar a folha.')),'image/jpeg',.93));
}
$('map').onclick=async()=>{
 const items=active(),links=[],urls=[];
 try{
  lock('A preparar as prévias…');error();
  for(let i=0;i<items.length;i+=8){
   const num=urls.length+1,url=URL.createObjectURL(await sheet(items.slice(i,i+8),i));
   urls.push(url);const a=el('a','Guardar folha '+num+' · JPEG','btn');
   a.href=url;a.download='Lume-'+project.id+'-'+num+'.jpg';links.push(a);
  }
  lock();modal('Prévias para o chat',el('p','Cada imagem leva o identificador usado no pedido. Revê o conteúdo antes de partilhar. A folha mostra até três momentos de cada vídeo e a onda de cada áudio.','note'),...links);
  popup.addEventListener('close',()=>urls.forEach(u=>URL.revokeObjectURL(u)),{once:true});
 }catch(e){urls.forEach(u=>URL.revokeObjectURL(u));fail(e)}
};
function pastePlan(initial=''){
 const t=el('textarea'),msg=el('p','','alert');
 t.rows=9;t.spellcheck=false;t.value=initial;t.placeholder='Cola aqui a resposta em JSON';t.setAttribute('aria-label','Plano da IA');
 const submit=btn('Verificar plano',async()=>{
  const text=t.value;
  try{
   submit.disabled=t.readOnly=true;
   const spec=await api('validate/'+project.id,{text});
   if(t.isConnected)reviewPlan(text,spec);
  }catch(e){msg.textContent=e.message;submit.disabled=t.readOnly=false}
 },'primary');
 modal('Colar plano da IA',el('p','O Lume vai conferir os ficheiros e os tempos. Vais poder rever a sequência primeiro.','note'),t,msg,submit);t.focus();
}
$('paste').onclick=()=>pastePlan();
function reviewPlan(text,spec){
 const name=id=>project.items.find(f=>f.id===id)?.name||'Sem som',list=el('ol'),msg=el('p','','alert');
 const format=library.targets.find(t=>t[0]===spec.target)?.[1]||spec.target;
 for(const s of spec.steps){
  const d=spec.designs[s.id],li=el('li');
  li.append(el('strong',name(s.source)+' · '+duration(s.frames/30)),el('div','Início em '+duration(s.start)+' · '+(s.audio?'Som de '+name(s.audio)+' a partir de '+duration(s.audioStart):'Sem som'),'small'));
  if(d.title||d.label)li.append(el('div',[d.label,d.title].filter(Boolean).join(' · ')));
  const details=[d.motion,d.effect,d.grade,d.captions?'Legendas':null,d.placement].filter(Boolean);
  if(details.length)li.append(el('div',details.join(' · '),'small'));
  list.append(li);
 }
 const back=btn('Editar plano',()=>pastePlan(text),'link');
 const go=btn('Criar montagem',async()=>{
  const id=project.id;
  try{
   go.disabled=back.disabled=true;lock('A criar a montagem…');error();msg.textContent='';
   go.textContent='A criar a montagem…';
   await api('assemble/'+id,{text});
   if(popup.open&&go.isConnected)popup.close();
   await reload(id);lock();$('out').scrollIntoView({block:'nearest'});
   $('status').textContent='A montagem está pronta. Revê o corte e o storyboard no editor.';
  }catch(e){lock();go.disabled=back.disabled=false;go.textContent='Criar montagem';if(go.isConnected)msg.textContent=e.message;else error(e)}
 },'primary');
 const notes=[];
 if(spec.music)notes.push('Música · '+name(spec.music)+' a partir de '+duration(spec.musicStart)+' · '+spec.musicGain+' dB');
 if(spec.transcribe)notes.push('Inclui transcrição local da montagem.');
 modal('Rever montagem',el('strong',format+' · '+duration(spec.seconds)),list,...notes.map(n=>el('p',n)),...spec.warnings.map(w=>el('p',w,'alert')),el('p','Cria uma versão separada. Os títulos e efeitos ficam no storyboard para aprovação.','note'),back,msg,go);
 popup.scrollTop=0;
}
async function refresh(){
 if(!project||busy||popup.open||document.hidden)return;
 const current=project;
 try{
  const p=await api('state/'+current.id);
  if(busy||popup.open||project!==current||p.busy)return;
  const changed=(p.versions[0]?.id||'')!==last;
  if(changed||p.revision!==project.revision||p.items.some((f,i)=>f.transcribed!==project.items[i]?.transcribed)){
   display(p);explain();
   if(changed){$('status').textContent='Há uma nova versão em Montagens.';$('out').scrollIntoView({block:'nearest'})}
  }
  if(stamp){error();stamp=''}
 }catch(e){stamp='offline';error('Perdi a ligação ao Lume. Confirma que continua aberto neste computador.')}
}
async function boot(){
 try{
  lock('A abrir o Lume…');await getLibrary();
  const id=location.hash.slice(1);
  await reload(library.collections.some(c=>c.id===id)?id:null);explain();lock();
  setInterval(refresh,3000);document.addEventListener('visibilitychange',refresh);
 }catch(e){fail(e)}
}
boot();
