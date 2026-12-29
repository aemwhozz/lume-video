import path from 'node:path';
import fs from 'node:fs';
import {defaults,nameOK,fonts,validStyle,hash,check,home,read,write,mkdir} from './core.mjs';
import {scoped} from './privacy.mjs';

// Only these structured choices travel between projects. No free-form brief or media.
export const choices={
 subject:['Assunto',{object:'Produto físico',screen:'Aplicação ou site',human:'Pessoas e histórias',stage:'Arte e performance',concept:'Ideia ou universo visual'}],
 source:['Matéria visual',{real:'Imagens reais',geometry:'Cena em 3D',mixed:'Filmagem e 3D',graphics:'Motion design',screen:'Captura fiel da aplicação'}],
 light:['Luz',{softbox:'Estúdio com luz suave',strip:'Luz lateral em movimento',natural:'Luz natural',practical:'Luzes do cenário',contrast:'Contraste forte'}],
 camera:['Câmara',{macro:'Macro e revelação',orbit:'Órbita com paralaxe',hand:'À mão',follow:'Acompanhar o gesto',locked:'Enquadramento fixo'}],
 rhythm:['Ritmo',{speech:'Guiado pela fala',beat:'Guiado pela música',action:'Guiado pela ação',quiet:'Pausas e planos longos'}],
 sound:['Som',{original:'Música original e efeitos',voice:'Narração em primeiro plano',live:'Som direto e ambiente',provided:'Faixa fornecida',silent:'Sem som'}],
 grade:['Cor',{original:'Manter a imagem',natural:'Natural',soft:'Suave',warm:'Quente',cool:'Fria',silver:'Prateada'}],
 motion:['Entrada dos títulos',{fixo:'Fixa',subir:'Subida',deslizar:'Deslize',dissolver:'Dissolução'}],
 captions:['Legendas',{on:'Ativas',off:'Desativadas'}],
 titleFont:['Fonte dos títulos',Object.fromEntries(fonts.map(v=>[v,v]))],
 captionFont:['Fonte das legendas',Object.fromEntries(fonts.map(v=>[v,v]))]
};
export const colors={ink:'Texto',paper:'Fundo',accent:'Destaque'};
const subjects={
 object:['Que detalhe distingue este produto e conseguimos vê-lo em uso?','Prove the silhouette, controls, surface finish and physical scale. Choose a macro interaction, show its consequence and reveal the whole object.'],
 screen:['Que tarefa real deve ficar concluída no ecrã?','Capture a working flow in a safe demo. Keep real content legible. Follow the gesture through the result and hold the evidence.'],
 human:['Qual é a fala ou o gesto da pessoa que não podemos perder?','Use authorized takes. Preserve intention and gesture continuity. Match eye lines, skin tones, room tone and word boundaries.'],
 stage:['Onde muda a energia da atuação?','Listen for a physical attack or breath. Relate moving light or particles to that moment. Retain the performer and natural space.'],
 concept:['O que deve mudar entre o primeiro e o último segundo?','Prove an actual transformation. Keep consistent geometry, direction of light, scale and time across close and wide views.']
};
export function treatment(input={}){
 check(input&&typeof input==='object'&&!Array.isArray(input),'Direção inválida.');
 const result={};
 for(const [k,v] of Object.entries(input)){
  const valid=typeof v==='string'&&(Object.hasOwn(choices,k)?Object.hasOwn(choices[k][1],v):Object.hasOwn(colors,k)&&/^#[0-9a-fA-F]{6}$/.test(v));
  check(valid,'Escolhe apenas opções de direção disponíveis.');result[k]=v;
 }
 return result;
}
export function editStyle(config,base=defaults){
 const v=treatment(config),style={...base};
 for(const k of Object.keys(defaults))if(v[k]!==undefined)style[k]=k==='captions'?v[k]==='on':v[k];
 return validStyle(style);
}
export function creativePlan(request={}){
 const {direction={},brief='',target='',seconds,subjectKnown=false}=request;
 check(typeof brief==='string'&&brief.length<=5000&&typeof target==='string'&&target.length<=100,'Pedido inválido.');
 if(seconds!==undefined)check(Number.isFinite(seconds)&&seconds>0&&seconds<=86400,'Duração inválida.');
 const d=treatment(direction),q=[];
 check(typeof subjectKnown==='boolean','Indica se a ação está definida.');
 if(!brief.trim()&&!subjectKnown)q.push('Quem vai ver o vídeo e o que queremos que perceba ou faça?');
 const subject=subjects[d.subject]||subjects.concept;
 if(!subjectKnown)q.push(subject[0]);
 if(!target.trim()||!seconds)q.push(!target.trim()&&!seconds?'Onde vai passar e quanto tempo temos?':!target.trim()?'Onde vai passar?':'Quanto tempo temos?');
 if(!d.source)q.push('Que elementos precisam de ser reais e onde posso inventar?');
 if(!d.sound)q.push('O que conduz o vídeo, a voz, a música, o som do espaço ou o silêncio?');
 if(!d.light&&!d.camera)q.push('Tens uma referência do ambiente, da luz ou do movimento que procuras?');
 if(d.sound==='silent'&&['speech','beat'].includes(d.rhythm))q.unshift('Queres usar a fala ou música só como guia de montagem e entregar em silêncio?');
 if(d.subject==='human'&&d.source==='geometry')q.unshift('Queres uma personagem inventada ou tens uma referência autorizada para representar a pessoa?');
 const geometry=['mixed','geometry'].includes(d.source);
 return {direction:d,questions:q.slice(0,3),rule:'Skip decisions the user has already made, including in the brief and references. Ask only consequential questions, in their language.',
  intent:subject[1],picture:geometry?'Use real geometry, camera and lights with WebGL, Blender or equivalent. Keep a model sheet, set material roughness and contact shadows. For a changing scene animate physical state over time.':d.source==='screen'||d.subject==='screen'?'Use authorized capture, then animate camera and callouts around the real result.':'Use supplied sources and the host’s available creation tools. Confirm which parts are observed, reconstructed or conceptual.',
  sound:d.sound==='voice'?'Protect the words and breathing. Measure dialogue first, let the picture lead the cut by the gesture, then duck music under speech.':d.sound==='silent'?'Keep silent.':d.sound==='provided'?'Use the supplied track with permission. Measure the actual transients.':d.sound==='live'?'Preserve location sound, dialogue, breathing and ambience.':'Check native audio tools first. Use Sound where available for original music and effects. Keep narration, score and effects separate. Time each cue against the actual recording.',
  execution:{camera:d.camera&&choices.camera[1][d.camera],light:d.light&&choices.light[1][d.light],rhythm:d.rhythm&&choices.rhythm[1][d.rhythm],
   action:{object:'Match the moment of contact to a real change in the mechanism and sound.',screen:'Follow the pointer to one action. Hold the resulting state long enough to verify.',human:'Protect the full spoken thought. Cut to what the person refers to on the key word.',stage:'Build a light or movement cue around a documented change in energy.',concept:'Keep one element in view while its material, scale or state changes.'}[d.subject||'concept'],
   check:d.source==='geometry'?'Inspect shadows, grazing reflections, scale and occlusion at both camera extremes.':'Compare against the source at the moment of the cut. Verify fidelity and rights.',
   tools:['lume guide creative',...(geometry?['lume scene NEW_DIRECTORY (fictional study only)']:[]),...(d.sound!=='silent'?['lume cues AUDIO --duration 8 --json']:[])]},
  proof:{seconds:Math.min(seconds??8,8),stage:'style_review',check:['subject and brand fidelity','light, scale, edge and motion continuity','sound against the gesture','full frame and destination safe areas'],next:'Ask what to keep and what to change. Never call the proof a finished film or approve it on the user’s behalf.'},
  route:'host-first',external:false};
}
export function directionPrompt(direction={},provider='native'){
 const d=treatment(direction);
 check(['native','higgsfield','other'].includes(provider),'Fornecedor desconhecido.');
 const values=Object.entries(d).map(([k,v])=>Object.hasOwn(choices,k)?choices[k][0]+' — '+choices[k][1][v]:colors[k]+' '+v);
 return [
  'Trabalha como realizador e montador na minha língua. Confere o que o teu agente consegue fazer com os recursos disponíveis. Usa primeiro material autorizado, código, composição e ferramentas de imagem e som já disponíveis. Distingue o que consegues executar do que estás a propor.',
  ...(values.length?['Direção escolhida · '+values.join(' · ')+'.']:[]),
  'Lê as minhas indicações e referências. Se faltarem decisões, faz no máximo três perguntas juntas sobre a ação decisiva, o que tem de ser real, o destino ou o ritmo. Evita perguntar de novo o que já sabes. Propõe uma ideia filmável, com ação, câmara, luz e som sincronizados. Para 3D usa volume e perspetiva reais. Para apps mostra o fluxo real.',
  ...(d.subject?['Se a resposta ainda não estiver clara, adapta esta pergunta ao meu caso e à minha língua. '+subjects[d.subject][0]]:[]),
  ...(d.rhythm==='beat'&&d.sound!=='silent'?['Mede os ataques da faixa e confirma ao ouvido quais justificam um corte ou gesto. Mantém espaço entre os acentos.']:[]),
  ...(['mixed','geometry'].includes(d.source)?['Cria uma cena com geometria, materiais e sombras de contacto. Mantém o objeto consistente ao mover a luz e a câmara. Indica qualquer reconstrução.']:[]),
  ...(d.sound==='silent'?['Entrega sem áudio. Omite voz, música e transcrição do plano de montagem.']:d.sound==='original'?['Cria música original e efeitos com as ferramentas de som disponíveis. Escuta o resultado antes de sincronizar os cortes.']:[]),
  'Antes de produzir tudo, mostra o momento mais difícil numa prova curta, se autorizado. Se eu rejeitar a prova, pergunta qual o momento e o que falhou. Preserva o que funcionou e testa uma mudança de cada vez. Pede-me uma avaliação concreta. Se só puderes devolver texto, dá o plano e identifica o que falta. Mantém separados o corte, storyboard e revisão final. No fim oferece guardar a direção por projeto ou marca.',
  provider==='native'?'Sem serviços externos adicionais, compras ou envios.':'Quero avaliar '+(provider==='higgsfield'?'o Higgsfield':'um fornecedor à minha escolha')+'. Mostra o modelo real e o que será partilhado. Pede autorização antes de enviar dados para estimativas. Confirma a conta e o custo total antes de pedir autorização para uma geração. Esta preferência não autoriza nenhum envio ou despesa.'
 ].join('\n\n');
}
export function startPrompt({direction,provider,brief='',target=''}={}){
 check(typeof brief==='string'&&brief.length<=5000&&typeof target==='string'&&target.length<=100,'Pedido inválido.');
 return ['Quero criar um vídeo no Lume a partir de uma ideia.',brief.trim(),target?'Destino · '+target:'',directionPrompt(direction,provider),'Ainda não te dei imagens nem ficheiros. Não inventes IDs. Quando houver materiais reais posso enviar a seleção do Lume.'].filter(Boolean).join('\n\n');
}
function area(root){
 const collection=fs.existsSync(scoped(root,'lume-inbox.json'));
 check(collection||fs.existsSync(scoped(root,'project.json')),'Abre uma coleção ou montagem do Lume.');
 return collection?path.resolve(root):scoped(root,'edit');
}
export function directionState(root){
 const file=scoped(area(root),'direction.json');
 const direction=fs.existsSync(file)?treatment(read(file)):{};
 return {direction,revision:hash(direction).slice(0,16)};
}
export function setDirection(root,v,revision){
 const old=directionState(root);
 check(revision===old.revision,'A direção mudou. Volta a abrir as opções.');
 const direction=treatment(v);
 write(scoped(area(root),'direction.json'),direction);
 return directionState(root);
}
function library(root,scope,store){
 check(['brand','project'].includes(scope),'Escolhe brand ou project.');
 return scope==='brand'?scoped(store,'brand-directions'):scoped(area(root),'templates');
}
export function templates(root,store=home){
 return ['project','brand'].flatMap(scope=>{
  const dir=library(root,scope,store);
  if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&nameOK(f.slice(0,-5))).map(f=>({scope,name:f.slice(0,-5)}));
 });
}
export function template(root,op,scope,name,options={},store=home){
 check(nameOK(name)&&name.trim()===name&&name.length<=64,'Usa um nome simples, até 64 caracteres.');
 const dir=library(root,scope,store),file=scoped(dir,name+'.json');
 if(op==='save'){
  const state=directionState(root);
  check(options.revision===state.revision,'A direção mudou. Atualiza antes de guardar.');
  const data=treatment(Object.hasOwn(options,'direction')?options.direction:state.direction);
  check(Object.keys(data).length,'Seleciona uma direção antes de a guardar.');
  mkdir(dir);
  check(!fs.existsSync(file),'Já existe um modelo com este nome. Escolhe outro.');
  fs.writeFileSync(file,JSON.stringify({version:1,direction:data},null,2)+'\n',{flag:'wx',mode:0o600});
  return {scope,name,direction:data};
 }
 check(op==='load'&&fs.existsSync(file),'Modelo não encontrado.');
 const data=read(file);check(data.version===1,'Versão de modelo desconhecida.');
 return treatment(data.direction);
}
