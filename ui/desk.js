'use strict';
const $=id=>document.getElementById(id),popup=$('popup');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
let library,agent='',project=null,busy=false,excluded=false,stamp='',last='';
let ideaDirection={},provider='native';
const active=()=>project?.items.filter(i=>!i.removed)||[];
const duration=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})+' s';
const size=bytes=>bytes>=1e9?(bytes/1e9).toFixed(2)+' GB':bytes>=1e6?(bytes/1e6).toFixed(1)+' MB':Math.ceil(bytes/1e3)+' KB';
const type={image:T('Image'),video:T('Video'),audio:T('Audio')};
const mode=()=>document.querySelector('[name=mode]:checked').value;
const draft=()=>({mode:mode(),agent,provider,brief:$('brief').value,target:$('target').value,speech:$('speech').checked});
function error(e){$('error').textContent=e?.message||e||'';$('error').hidden=!$('error').textContent}
function refreshDirection(){
 if(!library?.creative)return;
 const d=project?.direction||ideaDirection;
 const summary=['subject','source','light','camera','sound'].flatMap(k=>d[k]?[T(library.creative.choices[k][1][d[k]])]:[]);
 if(provider!=='native')summary.push(provider==='higgsfield'?T('Evaluate Higgsfield'):T('Evaluate another service'));
 $('lookSummary').textContent=summary.join(' · ')||(Object.keys(d).length?T('Custom direction'):T('AI can help you choose.'));
 const idea=!active().length,canStart=!idea||!!$('brief').value.trim()||!!Object.keys(d).length;
 $('send').disabled=$('show').disabled=$('copy').disabled=!canStart;
 if(idea){
  $('modehelp').textContent=T('Start with just an idea. Add videos, photos, or audio here when ready to assemble.');
  $('returnHelp').textContent=T('Add media files before asking AI for an edit plan.');
 }
}
// Guided start. The server owns the questions and the plan, this only draws them.
let guided=null;
$('guide').onclick=()=>{
 if(!library||busy)return;
 let pt=T.pt;
 const say=(en,p)=>pt?p:en,current=project;
 const typed=$('brief').value.trim(),again=!!guided&&typed===guided.text;
 const original=again?guided.original:typed,kinds=new Set(active().map(i=>i.kind));
 let answers=again?{...guided.answers}:{
  ...(typed&&typed.length<=300?{subject:typed}:{}),
  ...($('target').value?{target:$('target').value}:{}),
  ...(kinds.has('video')?{material:'footage'}:kinds.size?{material:'stills'}:{})};
 const trail=[];
 let draftSubject='';
 const box=el('div',null,'guide'),msg=el('p','','alert');msg.setAttribute('role','alert');
 const show=(title,step,...nodes)=>{
  const bar=el('div',null,'guideTop');
  if(trail.length)bar.append(btn('← '+say('Back','Voltar'),()=>{answers=trail.pop();go()},'link'));
  const swap=btn(pt?'English':'Português',()=>{const text=$('guideSubject')?.value.trim();if(text)draftSubject=text;pt=!pt;go()},'link');
  swap.lang=pt?'en':'pt';bar.append(el('span',step?step+' / 3':''),swap);box.lang=pt?'pt':'en';
  msg.textContent='';box.replaceChildren(bar,...nodes,msg);
  modal(title,box);popup.scrollTop=0;
  const heading=$('dialogue').querySelector('h2');heading.tabIndex=-1;heading.focus();
 };
 const advance=next=>{trail.push(answers);answers=next;return go()};
 async function go(){
  for(const b of box.querySelectorAll('button'))b.disabled=true;
  try{
   const step=await api('brief',{answers,lang:pt?'pt':'en'});
   answers=step.answers;
   (step.stage==='ask'?ask:step.stage==='choose'?choose:ready)(step);
  }catch(e){
   msg.textContent=e.message;
   if(!popup.open)modal(say('Start a video','Começar um vídeo'),box);
   box.append(msg);for(const b of box.querySelectorAll('button'))b.disabled=false;
  }
 }
 function ask(step){
  const picked={},nodes=[];
  let subject;
  if(step.open){
   const l=el('label',step.open.question);subject=el('textarea');subject.id='guideSubject';subject.rows=2;subject.maxLength=300;subject.value=answers.subject||draftSubject;
   subject.placeholder=say('A neighbourhood bakery that bakes through the night','Uma padaria de bairro que coze durante a noite');
   l.append(subject);nodes.push(l);
  }
  const ok=btn(say('Continue','Continuar'),()=>{
   const text=subject?.value.trim();
   if(subject&&!text){msg.textContent=say('Write one sentence about the video.','Escreve uma frase sobre o vídeo.');return subject.focus()}
   // Anything left blank is delegated. The last step lists it as an assumption.
   advance({...answers,...(text?{subject:text}:{}),...Object.fromEntries(step.questions.map(q=>[q.id,picked[q.id]||'auto']))});
  },'primary');
  for(const q of step.questions){
   const set=el('fieldset',null,'choices');set.append(el('legend',q.question));
   for(const o of q.options.concat({id:'auto',label:say('Decide for me','Decide por mim'),description:''})){
    const l=el('label'),r=el('input');r.type='radio';r.name='guide-'+q.id;r.value=o.id;r.onchange=()=>{picked[q.id]=o.id};
    const t=el('span');t.append(el('strong',o.label));
    if(o.recommended)t.append(el('em',say('Suggested','Sugestão')));
    if(o.description)t.append(el('small',o.description));else l.className='auto';
    l.append(r,t);set.append(l);
   }
   nodes.push(set);
  }
  show(step.round===1?say('Start a video','Começar um vídeo'):say('Find the tone','Encontrar o tom'),step.round,...nodes,ok);
 }
 function choose(step){
  const cards=step.ideas.map((idea,i)=>{
   const card=el('section',null,'idea'),list=el('dl');
   const name=el('h3',idea.name);if(!i)name.append(el('em',say('I would start here','Eu começava por aqui')));
   for(const [k,v] of [[say('Opens','Abre'),idea.opening],[say('Turns','Muda'),idea.turn],[say('Ends','Acaba'),idea.ending]])list.append(el('dt',k),el('dd',v));
   card.append(name,el('p',idea.idea),list,btn(say('Choose this idea','Escolher esta ideia'),()=>advance({...answers,concept:idea.id}),i?'':'primary'));
   card.querySelector('button').setAttribute('aria-label',say('Choose: ','Escolher: ')+idea.name);
   return card;
  });
  show(say('Three ways to tell it','Três formas de contar'),3,...cards);
 }
 function ready(plan){
  const clock=n=>n.toLocaleString(pt?'pt-PT':'en-US',{maximumFractionDigits:1})+' s';
  const beats=el('ol',null,'beats');
  for(const b of plan.beats){const li=el('li');li.append(el('span',clock(b.start)),el('strong',b.job));if(b.picture)li.append(el('small',b.picture));beats.append(li)}
  const swatches=el('div',null,'swatches');
  for(const c of Object.values(plan.look.colors)){const s=el('span');s.style.background=c;s.title=c;swatches.append(s)}
  swatches.append(el('span',plan.look.name+' · '+[...new Set(plan.look.fonts)].join(' + ')));
  const saved=current?.direction||ideaDirection,brandKeys=['ink','paper','accent','titleFont','captionFont'].filter(k=>saved[k]&&saved[k]!==guided?.direction[k]&&saved[k]!==plan.direction[k]);
  const keep=el('label',null,'keep'),tick=el('input');tick.type='checkbox';tick.checked=true;
  keep.append(tick,say(' Keep the fonts and colours I already chose',' Manter as letras e cores que já escolhi'));
  const names={type:say('kind of film','tipo de filme'),look:say('feeling','ambiente'),sound:say('sound','som'),concept:say('idea','ideia'),goal:say('goal','objetivo'),material:'material',place:say('destination','destino')};
  const use=btn(say('Use this direction','Usar esta direção'),async()=>{
   use.disabled=true;msg.textContent='';
   try{
    const direction={...plan.direction,...(brandKeys.length&&tick.checked?Object.fromEntries(brandKeys.map(k=>[k,saved[k]])):{})};
    if(current){await api('direction/'+current.id,{direction,revision:current.directionRevision});await reload(current.id)}
    else{await api('idea',{direction});ideaDirection=direction}
    const text=(original&&original!==plan.answers.subject?original+'\n\n':'').concat(plan.text).slice(0,5000);
    guided={text:text.trim(),answers:plan.answers,original,direction};
    $('brief').value=text;$('target').value=plan.target;explain();popup.close();
    $('status').textContent=say('Direction ready. Send it to your agent.','Direção pronta. Envia-a ao agente.');
    $('send').focus();
   }catch(e){msg.textContent=e.message;use.disabled=false}
  },'primary');
  const again=(label,key)=>btn(label,()=>{const next={...answers};delete next[key];if(key==='look')delete next.concept;advance(next)});
  const row=el('div',null,'guideActions');
  row.append(use,again(say('Another idea','Outra ideia'),'concept'),again(say('Another feeling','Outro ambiente'),'look'));
  show(plan.idea.name,0,el('p',plan.summary),swatches,beats,
   ...(plan.assumed.length?[el('p',say('I decided for you: ','Decidi por ti: ')+plan.assumed.map(k=>names[k]).join(', ')+'.','note')]:[]),
   el('p',say('You will need: ','Vais precisar de: ')+plan.needs.join(' '),'note'),
   ...(brandKeys.length?[keep]:[]),row);
 }
 go();
};
$('creative').onclick=async()=>{
 if(!library?.creative||busy)return error(T('Reopen Nooncut to use this option.'));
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
  fields[k]=pick('look-'+k,Object.fromEntries(Object.entries(options).map(([id,text])=>[id,T(text)])),T('Decide with AI'));
  (['subject','source','light','camera','rhythm','sound'].includes(k)?main:styling).append(label(T(title),fields[k]));
 }
 for(const [k,title] of Object.entries(colors)){
  const field=el('input');field.id='look-'+k;field.placeholder='#RRGGBB';field.maxLength=7;
  fields[k]=field;styling.append(label(T(title),field));
 }
 const fill=d=>{for(const [k,node] of Object.entries(fields))node.value=d[k]||''};
 const values=()=>Object.fromEntries(Object.entries(fields).map(([k,node])=>[k,node.value.trim()]).filter(([,v])=>v));
 fill(current?.direction||ideaDirection);
 details.append(el('summary',T('Colour, type and captions')),styling);
 const external=pick('provider',{native:T('The agent’s own tools'),higgsfield:T('Evaluate Higgsfield'),other:T('Evaluate another service')});
 external.value=provider;
 const notice=el('p',null,'note');
 external.onchange=()=>{notice.textContent=external.value==='native'?T('The agent starts with what it already has.'):T('Only in this session of the project. Ask the agent for an estimate on your account. This choice does not authorize uploads or spending.')};
 external.onchange();
 const existing=el('div',null,'lookGrid'),saveArea=el('details',null,'lookMore');
 const scope=pick('look-scope',{project:T('Only in this project'),brand:T('Brand · every project')}),name=el('input');
 name.id='look-name';name.placeholder=T('E.g. Silver studio');name.maxLength=64;
 const saveFields=el('div',null,'lookGrid');
 saveFields.append(label(T('Available in'),scope),label(T('Template name'),name));
 const apply=btn(T('Apply direction'),()=>commit(false),'primary'),save=btn(T('Apply and save template'),()=>commit(true));
 apply.id='applyLook';save.id='saveLook';
 saveArea.append(el('summary',T('Save as template')),el('p',T('Keeps only the visual and sound choices. Text, files, notes and services are left out.'),'note'),saveFields,save);
 async function commit(asTemplate){
  msg.textContent='';apply.disabled=save.disabled=true;
  try{
   const direction=values();
   if(asTemplate&&!name.value.trim())throw Error(T('Name the template.'));
   if(current){
    if(asTemplate)await api('template/'+current.id,{op:'save',scope:scope.value,name:name.value.trim(),direction,revision:current.directionRevision});
    const state=await api('direction/'+current.id,{direction,revision:current.directionRevision});
    current.directionRevision=state.revision;current.direction=state.direction;
    await reload(current.id);
   }else{
    await api('idea',{direction});ideaDirection=direction;
   }
   provider=external.value;explain();popup.close();
   $('status').textContent=asTemplate?T('Template saved. The next edit will use this direction.'):T('Direction included in the next prompt.');
  }catch(e){msg.textContent=e.message;msg.scrollIntoView({block:'nearest'})}
  finally{apply.disabled=save.disabled=false}
 }
 modal(T('Direction & sound'),el('p',T('Choose only what you already know. The agent uses these hints to propose a short proof before the edit.'),'note'),existing,main,details,
  label(T('Tools to create with'),external),notice,current?saveArea:el('p',T('Create a project to save or open templates.'),'note'),msg,apply);
 popup.scrollTop=0;
 if(!current)return;
 try{
  const list=await api('templates/'+current.id,{});
  if(!list.length)return;
  const choose=pick('look-templates',Object.fromEntries(list.map((item,i)=>[i,(item.scope==='brand'?T('Brand'):T('Project'))+' · '+item.name])),T('Open template…'));
  const load=btn(T('Load'),async()=>{
   if(!choose.value)return;
   try{fill(await api('template/'+current.id,{op:'load',...list[+choose.value]}));msg.textContent=T('Check the choices and apply the direction.')}catch(e){msg.textContent=e.message}
  });load.id='loadLook';
  existing.append(label(T('Saved templates'),choose),load);
 }catch(e){msg.textContent=e.message}
};

function assistantDialog(){
 if(!library||busy)return;
 if(!library.assistants)return error(T('Reopen Nooncut to use the updated version.'));
 const select=el('select'),help=el('p','','note'),text=el('textarea'),status=el('p','','note');
 select.id='assistantSelect';select.setAttribute('aria-label',T('Choose assistant'));
 select.replaceChildren(...library.assistants.map(p=>new Option(T(p.name),p.id)));
 select.value=agent||'dot';text.rows=7;text.readOnly=true;text.setAttribute('aria-label',T('Preference for the AI'));
 const docs=el('a',T('See the official instructions'),'link'),download=el('a',T('Download the light skill'),'link'),links=el('div',null,'row agentLinks');
 docs.target='_blank';docs.rel='noreferrer noopener';download.href='skill.zip';download.download='nooncut-planner.zip';
 const plain=el('a',T('Guide for the chat (.txt)'),'link');
 plain.href='planner.txt';plain.download='Nooncut-para-IA.txt';
 links.append(docs,plain,download);
 const copy=btn(T('Copy preference'),async()=>{
  try{await navigator.clipboard.writeText(text.value);status.textContent=T('Copied. Paste it in the chat or in the assistant’s preferences, if available.')}
  catch{text.select();status.textContent=T('Copy the selected text.')}
 });
 const extra=el('details',null,'agentMore'),summary=el('summary',T('Optional · Check releases in Muse'));
 const connector=el('textarea'),more=el('a',T('How connectors work'),'link');
 connector.readOnly=true;connector.setAttribute('aria-label',T('Connector request for Muse'));connector.rows=6;
 more.target='_blank';more.rel='noreferrer noopener';
 const copyConnector=btn(T('Copy connector request'),async()=>{
  try{await navigator.clipboard.writeText(connector.value);copyConnector.textContent=T('Copied to paste in Muse')}
  catch{connector.select();copyConnector.textContent=T('Copy the selected text')}
 });
 extra.append(summary,el('p',T('Ask Muse to check the latest public version on GitHub. This check does not use your GitHub account or reach your videos.'),'note'),connector,copyConnector,more);
 const apply=btn(T('Use in this project'),()=>{
  agent=select.value;
  document.querySelector('[name=mode][value=chat]').checked=true;
  $('speech').checked=false;explain();popup.close();
 },'primary');
 function selectAgent(){
  const p=library.assistants.find(p=>p.id===select.value);
  extra.hidden=!p.connector;extra.open=false;connector.value=p.connector||'';more.href=p.connectorHelp||p.docs;
  copyConnector.textContent=T('Copy connector request');
  help.textContent=T(p.help);text.value=p.preference;docs.href=p.docs;
  download.hidden=!['duet','other'].includes(p.id);
  status.textContent='';apply.textContent=p.id==='other'?T('Use another agent'):T('Use ')+p.name;
 }
 select.onchange=selectAgent;selectAgent();
 modal(T('Choose assistant'),select,help,links,el('h3',T('How to suggest Nooncut')),el('p',T('You can copy this preference even without a project. Nooncut does not change your account settings.'),'note'),text,copy,status,extra,apply);
 popup.scrollTop=0;
}
$('assistant').onclick=assistantDialog;
$('endSession').onclick=()=>{
 const close=btn(T('End local session'),async()=>{
  close.disabled=true;
  try{
   await api('close',{});
   location.replace('about:blank');
  }catch(e){close.disabled=false;msg.textContent=e.message}
 },'primary');
 const msg=el('p','','alert');
 modal(T('Privacy & session'),
  el('p',T('Nooncut keeps copies, previews, transcripts and versions in the project folder. Excluding a file from the selection keeps its copy.'),'privateInfo'),
  el('h3',T('Before sharing')),
  el('p',T('Use View prompt to check the text. The chat gets what you paste or attach. For sensitive material, also check the clipboard history and the syncing of the folder.'),'note'),
  el('h3',T('When you finish')),
  el('p',T('Save your changes and close the editing tabs. Ending turns off this session and the editors it opened. The files stay on disk. Other sessions and agents carry on.'),'note'),
  msg,close);
};
function assistantUI(){
 const selected=library?.assistants?.find(a=>a.id===agent);
 const local=document.querySelector('[name=mode][value=local]');
 $('assistant').textContent=selected?T(selected.name):T('Choose assistant');
 local.disabled=!!selected&&!selected.local;
 if(local.disabled)document.querySelector('[name=mode][value=chat]').checked=true;
 return selected;
}
function explain(){
 if(!library)return;
 const selected=assistantUI(),local=mode()==='local';
 $('modehelp').textContent=local?T('For a local AI agent with file access. The prompt includes folder path and filenames.'):T('For a web chat without folder access. The prompt shares IDs and timings, without filenames. Attach previews only if you choose.');
 if(selected&&local)$('modehelp').textContent=(selected.id==='dot'?T('Requires authorized computer access in Dot. '):selected.id==='duet'?T('For an authorized local Claude Code session. '):'')+$('modehelp').textContent;
 if(selected?.id==='muse')$('modehelp').textContent=T('Paste the prompt into Muse. Filenames and paths stay private. Share only the previews and speech excerpts you choose.');
 $('returnHelp').textContent=local?T('The rough cut appears under Edits. If the AI cannot access the folder, switch to Web chat mode.'):T('Ask chat for the JSON plan. Review the shot order before assembling.');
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
 const j=await r.json();if(!r.ok)throw Error(T(j.error||T('Could not finish.')));return j;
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
  const mark=btn(T('Mark here'),()=>{field.value=v.currentTime.toFixed(3);playing=false;output.replaceChildren()},'link');
  field.oninput=()=>{playing=false;output.replaceChildren()};
  mark.setAttribute('aria-label',T('Mark ')+caption.toLowerCase()+T(' at the current position'));
  const wrap=el('div');label.append(field);wrap.append(label,mark);fields.append(wrap);return field;
 };
 const start=input(T('Start in seconds'),0,'clipStart'),end=input(T('End in seconds'),Math.min(4,f.duration),'clipEnd');
 const query=el('input');query.type='search';query.placeholder=T('Search a sentence of the transcript');query.maxLength=300;
 query.setAttribute('aria-label',T('Sentence of the transcript'));query.hidden=!f.transcribed;
 const lockPanel=on=>{for(const n of panel.querySelectorAll('button,input'))n.disabled=on};
 const request=async(route,data)=>api(route+'/'+p.id+'/'+f.id,{revision:p.revision,...data});
 const find=btn(T('Suggest moments'),async()=>{
  message.textContent=T('Analysing the recording…');results.replaceChildren();lockPanel(true);
  try{
   const r=await request('moments',{query:query.value});
   for(const c of r.candidates){
    const why=c.reasons.map(k=>T({visual_change:'picture',sound_attack:'sound',speech:'speech',question:'question',number:'number',phrase:'sentence'}[k])).join(' · ');
    const choice=btn(c.start.toFixed(3)+' – '+c.end.toFixed(3)+' s  ·  '+(c.text||why),()=>{
     for(const b of results.children)b.setAttribute('aria-pressed',String(b===choice));
     playing=false;v.pause();start.value=c.start;end.value=c.end;v.currentTime=c.start;output.replaceChildren();
     message.textContent=T('Check the start and the end with Play cut.');
    });
    results.append(choice);
   }
   message.textContent=r.candidates.length?T('Pick a moment and check the context.'):T('I did not find that moment. Try another sentence or mark the times.');
  }catch(e){message.textContent=e.message}finally{lockPanel(false)}
 });
 find.id='findMoments';query.oninput=()=>{find.textContent=query.value.trim()?T('Search sentence'):T('Suggest moments')};
 query.onkeydown=e=>{if(e.key==='Enter')find.click()};
 const range=()=>{
  if(!v.paused)v.pause();
  const a=start.valueAsNumber,b=end.valueAsNumber;
  if(!(a>=0&&b>a&&b<=f.duration+.0005))throw Error(T('Check the range between 0 and ')+f.duration+T(' seconds.'));
  return {start:a,end:b};
 };
 const preview=btn(T('Play cut'),async()=>{
  try{v.currentTime=range().start;playing=true;await v.play();tick()}catch(e){playing=false;message.textContent=e.message}
 });
 function tick(){
  if(!playing||!v.isConnected)return;
  if(v.currentTime>=end.valueAsNumber){v.pause();v.currentTime=end.valueAsNumber;playing=false}
  else requestAnimationFrame(tick);
 }
 // A pause queued by range() can arrive after playback has restarted.
 v.onpause=()=>{if(v.paused)playing=false};
 const save=async format=>{
  lockPanel(true);v.pause();output.replaceChildren();
  try{
   const times=range();message.textContent=T('Creating the clip…');
   const r=await request('excerpt',{...times,format});
   const link=el('a',T('Download ')+format.toUpperCase()+' · '+size(r.bytes),'btn');
   link.href='excerpt/'+p.id+'/'+r.file;link.download=r.file;
   const media=el(format==='gif'?'img':'video');media.src=link.href;
   if(format==='gif')media.alt=T('GIF created');else{media.controls=true;media.playsInline=true}
   message.textContent=T('Saved in exports · ')+r.width+' × '+r.height+' · '+duration(r.seconds);
   output.append(link,media);
  }catch(e){message.textContent=e.message}finally{lockPanel(false)}
 };
 buttons.append(preview,btn(T('Create MP4'),()=>save('mp4')),btn(T('Create GIF'),()=>save('gif'),'warmCut'));
 panel.append(v,fields,buttons,el('p',T('GIF without sound · 540 px wide · 20 fps · up to 60 s. The MP4 keeps the sound when there is one.'),'note'),query,find,message,results,output);
 modal(T('Cut video'),panel);popup.scrollTop=0;
}

function previewMedia(p,f){
 const media=el(f.kind==='image'?'img':f.kind),message=el('p','','note');
 media.src='media/'+p.id+'/'+f.id;
 if(f.kind!=='image'){
  media.controls=true;media.playsInline=true;media.preload='metadata';
  media.ontimeupdate=()=>{message.textContent=duration(media.currentTime)+' / '+duration(f.duration)};
 }else media.alt=f.name;
 media.onerror=()=>{message.textContent=T('The browser could not open this format. The preview is still available in the project.')};
 modal(f.name,media,message);
}
function fail(err){lock();error(err)}
async function getLibrary(){
 library=await api('library');$('files').accept=library.accept;
 $('projects').replaceChildren(new Option(T('Untitled collection'),''),...library.collections.map(c=>new Option(c.name,c.id)));
 $('target').replaceChildren(new Option(T('Decide with AI'),''),...library.targets.map(([id,name])=>new Option(name,id)));
}
function display(p){
 const change=p?.id!==project?.id;
 project=p;
 if(change){provider='native';ideaDirection={};excluded=false;$('brief').value=p?.request?.brief||'';$('target').value=p?.request?.target||'';explain()}
 $('projects').value=p?.id||'';
 $('where').textContent=T('Local files  ·  ')+library.parent+(p?'  /  '+p.id:'');
 const selected=active(),removed=p?.items.filter(f=>f.removed)||[];
 $('count').textContent=selected.length?selected.length+(selected.length===1?T(' file'):T(' files')):'';
 $('size').textContent=selected.length?size(selected.reduce((n,x)=>n+x.bytes,0))+T(' in local copies'):T('Originals stay untouched.');
 $('drop').hidden=!!p?.items.length&&(!!selected.length||excluded);
 $('excluded').hidden=!removed.length;
 $('excluded').textContent=excluded?T('Hide excluded'):T('Show excluded (')+removed.length+')';
 $('withSpeech').hidden=!selected.some(f=>f.transcribed);
 if(change||!selected.some(f=>f.transcribed))$('speech').checked=false;
 $('grid').replaceChildren();
 for(const f of p?.items||[]){
  if(f.removed&&!excluded)continue;
  const item=el('figure',null,f.removed?'muted':''),img=el('img'),cap=el('figcaption'),name=el('strong',f.name),meta=el('div',null,'row aux');
  img.src='thumbnail/'+p.id+'/'+f.id;img.alt=f.kind==='audio'?T('Waveform'):T('Preview of ')+f.name;
  if(!f.removed)cap.append(el('span',String(selected.indexOf(f)+1).padStart(2,'0'),'small'));
  name.dir='auto';name.title=f.name;
  const remove=btn(f.removed?'＋':'×',async()=>{
   lock(T('Updating the selection…'));
   try{await api('include/'+p.id+'/'+f.id,{keep:f.removed});await reload(p.id);lock();explain()}catch(e){fail(e)}
  },'square');
  remove.title=f.removed?T('Include again'):T('Exclude from the selection');remove.setAttribute('aria-label',remove.title+' · '+f.name);
  cap.append(name,remove);
  meta.append(el('span',type[f.kind]+' · '+(f.duration?duration(f.duration):f.width+' × '+f.height)));
  if(f.hasAudio&&!f.removed)meta.append(btn(f.transcribed?T('View transcript'):T('Transcribe'),()=>transcribe(f),'link'));
  const thumb=btn('',()=>previewMedia(p,f),'thumb');
  thumb.setAttribute('aria-label',T('Open preview · ')+f.name);thumb.append(img);thumb.disabled=f.removed;
  item.append(thumb,cap,meta);
  if(!f.removed&&f.kind==='video')item.append(btn(T('Cut · MP4 or GIF'),()=>excerptDialog(p,f),'link cutVideo'));
  $('grid').append(item);
 }
 for(const key of ['copy','show','map','paste'])$(key).disabled=!selected.length;
 refreshDirection();versions(p?.versions||[]);
}
function versions(list){
 $('out').hidden=!list.length;$('versions').replaceChildren();$('nversions').textContent=list.length||'';
 for(const [index,v] of list.entries()){
  const div=el('div',null,'version'),info=el('div'),review=el('a',T('Open editor'),'btn');
  const name=library.targets.find(t=>t[0]===v.target)?.[1]||v.target;
  info.append(el('strong',T('Version ')+(list.length-index)+' · '+name),el('span',duration(v.seconds)+' · '+v.shots+(v.shots===1?T(' shot'):T(' shots')),'small'));
  review.href='editor/'+project.id+'/'+v.id;review.target='_blank';review.rel='noopener';
  div.append(info,btn(T('Preview cut'),()=>{
   const player=el('video');player.src='rough/'+project.id+'/'+v.id;player.controls=true;player.playsInline=true;
   modal(T('Rough cut'),player,el('p',T('Review pacing and sound. Titles and effects are staged in the storyboard for approval.'),'note'));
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
$('projects').onchange=async()=>{lock(T('Opening…'));try{error();await reload($('projects').value);explain();lock()}catch(e){$('projects').value=project?.id||'';fail(e)}};
$('new').onclick=()=>{
 const field=el('input'),msg=el('p','','alert');field.placeholder=T('Collection name');field.setAttribute('aria-label',T('Collection name'));field.maxLength=90;
 const action=btn(T('Create collection'),async()=>{try{action.disabled=true;await create(field.value.trim());popup.close();error()}catch(e){msg.textContent=e.message;action.disabled=false}},'primary');
 field.onkeydown=e=>{if(e.key==='Enter')action.click()};modal(T('New collection'),field,msg,action);field.focus();
};
$('excluded').onclick=()=>{excluded=!excluded;display(project)};
function send(file){
 return new Promise((yes,no)=>{
  const req=new XMLHttpRequest();req.open('POST','upload/'+project.id);req.responseType='json';
  req.setRequestHeader('X-Lume','studio');req.setRequestHeader('X-Name',encodeURIComponent(file.name));
  req.upload.onprogress=e=>{if(e.lengthComputable)$('progress').querySelector('progress').value=e.loaded/e.total};
  req.onload=()=>req.status===200?yes(req.response):no(Error(T(req.response?.error||T('Unsupported format.'))));
  req.onerror=()=>no(Error(T('The copy was interrupted.')));req.send(file);
 });
}
async function add(files){
 if(busy||!files.length)return;
 const errors=[];let same=0;
 try{
  lock(T('Preparing the project…'));error();
  if(!project){
   const saved=draft(),title=files[0].name.replace(/\.[^.]+$/,'').slice(0,75).trim()||T('Edited film');
   await create(title);$('brief').value=saved.brief;$('target').value=saved.target;
  }
  for(const [i,f] of files.entries()){
   lock(T('Importing ')+(i+1)+T(' of ')+files.length+' · '+f.name);
   try{const r=await send(f);if(r.duplicate)same++}catch(e){errors.push(f.name+' · '+e.message)}
  }
  await reload(project.id);explain();lock();
  if(same)$('status').textContent=same+(same===1?T(' file was already in the project.'):T(' files were already in the project.'));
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
  lock(T('Transcribing locally · ')+f.name);error();
  const result=await api('listen/'+project.id+'/'+f.id,{});
  const text=el('textarea');text.value=result.text||T('No speech found.');text.readOnly=true;text.dir='auto';
  await reload(project.id);$('speech').checked=false;explain();lock();modal(T('Speech · ')+result.language,text,el('p',T('The message can include up to 2,000 characters per recording, with times. You can turn this off before copying.'),'note'));
 }catch(e){fail(e)}
}
for(const field of document.querySelectorAll('input[name=mode],#brief,#target,#speech'))field.oninput=()=>{sentAt=0;if(field.name==='mode')$('speech').checked=false;explain()};
function showPrompt(text){
 const request=draft(),t=el('textarea');t.readOnly=true;t.value=text;t.rows=12;t.setAttribute('aria-label',T('Prompt for the AI'));
 modal(T('Prompt for the AI'),el('p',mode()==='local'&&active().length?T('This prompt shows the folder and the file names. Copy it only to a local agent you trust.'):request.speech?T('This prompt includes speech excerpts. Make sure you may share them.'):T('Check the text you are about to share.'),'note'),t,btn(T('Copy'),async()=>{try{await navigator.clipboard.writeText(text);popup.close();copied();if(project)await api('remember/'+project.id,request)}catch(e){if(t.isConnected)t.select();else error(e)}},'primary'));
 t.select();
}
function copied(){
 $('status').textContent=mode()==='local'?T('Copied. Paste it in the chat with your agent. You can add what you want to change.'):T('Copied. Paste it in the chat and attach the previews you want to show.');
}
async function promptText(copy){
 try{
  error();lock(T('Preparing the prompt…'));
  const review=mode()==='local'||$('speech').checked;
  const {text}=project?await api('handoff/'+project.id,{...draft(),remember:copy&&!review}):await api('idea',{...draft(),direction:ideaDirection});lock();
  if(review)return showPrompt(text);
  if(copy){try{await navigator.clipboard.writeText(text);copied();return}catch{}}
  showPrompt(text);
 }catch(e){fail(e)}
}
// Straight to the agent on this computer. Nothing to copy or paste.
$('send').onclick=async()=>{
 try{
  error();lock(T('Sending to the agent…'));
  const state=await api('send'+(project?'/'+project.id:''),{...draft(),direction:project?undefined:ideaDirection});
  lock();sentAt=Date.now();$('status').textContent='';drawLive(state);
 }catch(e){fail(e)}
};
let sentAt=0;
const ptUI=T.pt;
const steps={inbox:['Looking at your files','A ver os teus ficheiros'],listen:['Transcribing speech','A transcrever a fala'],assemble:['Assembling the cut','A montar o corte'],init:['Preparing the project','A preparar o projeto'],apply:['Editing the shots','A editar os planos'],reframe:['Following faces','A seguir os rostos'],index:['Looking through the images','A analisar as imagens'],audit:['Checking picture and sound','A verificar imagem e som'],rough:['Rendering the rough cut','A criar o primeiro corte'],render:['Rendering the video','A renderizar o vídeo'],social:['Preparing the formats','A preparar os formatos'],export:['Exporting','A exportar'],timeline:['Preparing the timeline','A preparar a timeline'],showcase:['Building the demo','A criar a demonstração'],music:['Adding music','A juntar a música'],align:['Aligning to the music','A alinhar com a música']};
function drawLive({listening,pending,activity}){
 const say=(en,pt)=>ptUI?pt:en;
 $('send').classList.toggle('linked',listening);
 $('agentState').textContent=pending?listening?say('Sending…','A enviar…'):say('Sent. Your agent gets it the next time it checks the app. Write “check Nooncut” in the chat to speed it up.','Enviado. O agente recebe quando voltar a ver a aplicação. Escreve “vê o Nooncut” no chat para acelerar.')
  :sentAt?say('Your agent received it.','O agente recebeu.'):listening?say('Your agent is connected and waiting.','O agente está ligado e à espera.'):say('No agent is listening yet. Ask yours to “open Nooncut”.','Ainda nenhum agente está a ouvir. Pede ao teu para “abrir o Nooncut”.');
 const text=activity&&(activity.text||steps[activity.cmd]&&steps[activity.cmd][ptUI?1:0]+(activity.state==='done'?' · '+say('done','feito'):activity.state==='failed'?' · '+say('failed','falhou'):'…'));
 $('live').hidden=!text;$('live').dataset.state=activity?.state||'working';
 if(text&&$('liveText').textContent!==text)$('liveText').textContent=text;
}
async function pollLive(){
 if(document.hidden)return;
 try{drawLive(await api('live'))}catch{}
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
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error(T('Could not save the sheet.'))),'image/jpeg',.93));
}
$('map').onclick=async()=>{
 const items=active(),links=[],urls=[];
 try{
  lock(T('Preparing the previews…'));error();
  for(let i=0;i<items.length;i+=8){
   const num=urls.length+1,url=URL.createObjectURL(await sheet(items.slice(i,i+8),i));
   urls.push(url);const a=el('a',T('Save sheet ')+num+' · JPEG','btn');
   a.href=url;a.download='Nooncut-'+project.id+'-'+num+'.jpg';links.push(a);
  }
  lock();modal(T('Previews for the chat'),el('p',T('Each picture carries the identifier used in the prompt. Check the content before sharing. The sheet shows up to three moments of each video and the waveform of each audio file.'),'note'),...links);
  popup.addEventListener('close',()=>urls.forEach(u=>URL.revokeObjectURL(u)),{once:true});
 }catch(e){urls.forEach(u=>URL.revokeObjectURL(u));fail(e)}
};
function pastePlan(initial=''){
 const t=el('textarea'),msg=el('p','','alert');
 t.rows=9;t.spellcheck=false;t.value=initial;t.placeholder=T('Paste the JSON answer here');t.setAttribute('aria-label',T('AI plan'));
 const submit=btn(T('Check plan'),async()=>{
  const text=t.value;
  try{
   submit.disabled=t.readOnly=true;
   const spec=await api('validate/'+project.id,{text});
   if(t.isConnected)reviewPlan(text,spec);
  }catch(e){msg.textContent=e.message;submit.disabled=t.readOnly=false}
 },'primary');
 modal(T('Paste AI plan'),el('p',T('Nooncut will check the files and the times. You can look at the sequence first.'),'note'),t,msg,submit);t.focus();
}
$('paste').onclick=()=>pastePlan();
function reviewPlan(text,spec){
 const name=id=>project.items.find(f=>f.id===id)?.name||T('No sound'),list=el('ol'),msg=el('p','','alert');
 const format=library.targets.find(t=>t[0]===spec.target)?.[1]||spec.target;
 for(const s of spec.steps){
  const d=spec.designs[s.id],li=el('li');
  li.append(el('strong',name(s.source)+' · '+duration(s.frames/30)),el('div',T('Starts at ')+duration(s.start)+' · '+(s.audio?T('Sound from ')+name(s.audio)+T(' from ')+duration(s.audioStart):T('No sound')),'small'));
  if(d.title||d.label)li.append(el('div',[d.label,d.title].filter(Boolean).join(' · ')));
  const details=[d.motion,d.effect,d.grade,d.captions?T('Captions'):null,d.placement].filter(Boolean);
  if(details.length)li.append(el('div',details.map(T).join(' · '),'small'));
  list.append(li);
 }
 const back=btn(T('Edit plan'),()=>pastePlan(text),'link');
 const go=btn(T('Create edit'),async()=>{
  const id=project.id;
  try{
   go.disabled=back.disabled=true;lock(T('Creating the edit…'));error();msg.textContent='';
   go.textContent=T('Creating the edit…');
   await api('assemble/'+id,{text});
   if(popup.open&&go.isConnected)popup.close();
   await reload(id);lock();$('out').scrollIntoView({block:'nearest'});
   $('status').textContent=T('The edit is ready. Review the cut and the storyboard in the editor.');
  }catch(e){lock();go.disabled=back.disabled=false;go.textContent=T('Create edit');if(go.isConnected)msg.textContent=e.message;else error(e)}
 },'primary');
 const notes=[];
 if(spec.music)notes.push(T('Music · ')+name(spec.music)+T(' from ')+duration(spec.musicStart)+' · '+spec.musicGain+' dB');
 if(spec.transcribe)notes.push(T('Includes a local transcript of the edit.'));
 modal(T('Review edit'),el('strong',format+' · '+duration(spec.seconds)),list,...notes.map(n=>el('p',n)),...spec.warnings.map(w=>el('p',T(w),'alert')),el('p',T('Creates a separate version. Titles and effects wait in the storyboard for approval.'),'note'),back,msg,go);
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
   if(changed){$('status').textContent=T('There is a new version under Edits.');$('out').scrollIntoView({block:'nearest'})}
  }
  if(stamp){error();stamp=''}
 }catch(e){stamp='offline';error(T('I lost the connection to Nooncut. Check that it is still open on this computer.'))}
}
// Every film on this computer, wherever its folder is.
let films=[],showArchived=false;
const shape=f=>f.width>f.height?T('Landscape'):f.width<f.height?T('Portrait'):T('Square');
const states={editing:'Editing',review:'Waiting for your approval',approved:'Approved',exported:'Exported'};
const when=ms=>new Date(ms).toLocaleDateString(T.pt?'pt-PT':'en-GB',{day:'numeric',month:'short',year:'numeric'});
function drawFilms(){
 const old=films.filter(f=>f.archived),list=films.filter(f=>!!f.archived===showArchived);
 $('filmsTitle').textContent=showArchived?T('Archived films'):T('All films');
 $('filmsCount').textContent=list.length?list.length+(list.length===1?T(' film'):T(' films'))+' · '+size(list.reduce((n,f)=>n+(f.space?.total||0),0)):'';
 $('filmsArchived').hidden=!old.length&&!showArchived;$('filmsArchived').textContent=showArchived?T('Back to all films'):T('Archived (')+old.length+')';
 $('filmsEmpty').hidden=!!list.length;$('filmsEmpty').textContent=showArchived?T('No archived films.'):T('No films yet. They show up here as soon as the first edit is ready.');
 $('filmsGrid').replaceChildren(...list.map(f=>{
  const item=el('figure',null,'film'),open=el('a',null,'thumb'),name=el('strong',f.name),cap=el('figcaption');
  name.dir='auto';name.title=f.root;
  if(f.broken){open.append(el('span',T('This project could not be read.'),'small'))}
  else{
   open.href='film/'+f.id+'/open';open.target='_blank';open.rel='noopener';open.setAttribute('aria-label',T('Open editor')+' · '+f.name);
   if(f.picture){const img=el('img');img.src='film/'+f.id+'/picture?'+f.revision;img.alt='';img.loading='lazy';open.append(img)}
  }
  cap.append(name);
  if(!f.broken){const more=btn('⋯',()=>filmDialog(f),'square');more.title=T('Options');more.setAttribute('aria-label',T('Options')+' · '+f.name);cap.append(more)}
  item.append(open,cap);
  if(!f.broken){
   const state=el('span',T(states[f.state]),'state');state.dataset.state=f.state;
   item.append(el('div',[...(f.version?[T('Version ')+f.version]:[]),duration(f.seconds),shape(f),when(f.updated)].join(' · '),'aux'));
   const row=el('div',null,'row aux');row.append(state,el('span',size(f.space.total)));item.append(row);
  }
  return item;
 }));
}
async function loadFilms(){films=await api('films');drawFilms()}
function filmDialog(f){
 const field=el('input'),msg=el('p','','alert'),label=el('label',T('Name'),'dialoglabel'),actions=el('div',null,'filmActions');
 field.value=f.name;field.maxLength=90;field.dir='auto';field.id='filmName';label.htmlFor='filmName';
 const run=(text,work,cls)=>{
  const b=btn(text,async()=>{
   const all=[...popup.querySelectorAll('#dialogue button')];all.forEach(x=>x.disabled=true);msg.textContent='';
   try{const keep=await work();await loadFilms();if(keep!==true)popup.close()}catch(e){msg.textContent=e.message}
   all.forEach(x=>x.disabled=false);
  },cls);return b;
 };
 const post=(op,data)=>api('film/'+f.id+'/'+op,data),s=f.space;
 const info=el('p',!s.spare?T('Takes up {}. There is nothing to clean.').replace('{}',size(s.total)):T('Takes up {}. Cleaning frees {}. The next export may take a little longer.').replace('{}',size(s.total)).replace('{}',size(s.spare)),'note');
 const cleanUp=run(T('Free space'),async()=>{const r=await post('clean',{});info.textContent=T('{} freed.').replace('{}',size(r.freed));cleanUp.hidden=true;return true});
 cleanUp.hidden=!s.spare;
 actions.append(run(T('Duplicate'),()=>post('duplicate',{name:f.name.slice(0,80)+' · '+T('copy')})),run(f.archived?T('Take out of the archive'):T('Archive'),()=>post('archive',{archived:!f.archived})),cleanUp,btn(T('Delete…'),()=>deleteDialog(f),'danger'));
 const saveName=run(T('Save name'),()=>post('rename',{name:field.value}));field.onkeydown=e=>{if(e.key==='Enter')saveName.click()};
 modal(f.name,label,field,saveName,el('div',null,'divider'),info,actions,el('p',f.root,'note'),msg);
}
function deleteDialog(f){
 const msg=el('p','','alert'),back=btn(T('Back'),()=>filmDialog(f));
 const go=btn(T('Move to the recycle bin'),async()=>{
  go.disabled=back.disabled=true;
  try{await api('film/'+f.id+'/delete',{confirm:true});await loadFilms();popup.close()}catch(e){msg.textContent=e.message;go.disabled=back.disabled=false}
 },'danger');
 const row=el('div',null,'filmActions');row.append(back,go);
 modal(T('Delete this film?'),el('strong',f.name),el('p',T('The whole folder goes to the recycle bin of the computer, with the original copies, the history and the exported videos. If it does not fit there, the system may delete it for good.'),'note'),el('p',f.root,'note'),msg,row);back.focus();
}
async function showFilms(on){
 error();
 if(on)try{await loadFilms()}catch(e){return error(e)}
 document.body.classList.toggle('films',on);$('films').hidden=!on;document.querySelector('main').hidden=on;$('filmsOpen').setAttribute('aria-pressed',on);
 $('filmsOpen').lastChild.textContent=on?T('Back to media'):T('All films');
}
$('filmsOpen').onclick=()=>showFilms($('films').hidden);
$('filmsArchived').onclick=()=>{showArchived=!showArchived;drawFilms()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('films').hidden&&!popup.open)loadFilms().catch(()=>{})});
async function boot(){
 try{
  lock(T('Opening Nooncut…'));await getLibrary();
  const id=location.hash.slice(1);
  await reload(library.collections.some(c=>c.id===id)?id:null);explain();lock();
  pollLive();setInterval(pollLive,1500);setInterval(refresh,3000);document.addEventListener('visibilitychange',refresh);
 }catch(e){fail(e)}
}
boot();
