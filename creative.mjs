import path from 'node:path';
import fs from 'node:fs';
import {defaults,nameOK,fonts,validStyle,normalizeMotion,hash,check,home,read,write,mkdir} from './core.mjs';
import {scoped} from './privacy.mjs';

// Only these structured choices travel between projects. No free-form brief or media.
export const choices={
 subject:['Subject',{object:'Physical product',screen:'App or website',human:'People & stories',stage:'Art & performance',concept:'Idea or visual world'}],
 source:['Visual source',{real:'Real footage',geometry:'3D scene',mixed:'Footage & 3D',graphics:'Motion design',screen:'Authentic screen capture'}],
 light:['Lighting',{softbox:'Soft studio light',strip:'Moving edge light',natural:'Natural daylight',practical:'Practical set lights',contrast:'High contrast'}],
 camera:['Camera',{macro:'Macro & reveal',orbit:'Parallax orbit',hand:'Handheld',follow:'Follow gesture',locked:'Locked frame'}],
 rhythm:['Rhythm',{speech:'Speech-led',beat:'Music-led',action:'Action-led',quiet:'Pauses & long takes'}],
 sound:['Sound',{original:'Music & effects',voice:'Voiceover-led',live:'Live location sound',provided:'Supplied track',silent:'Silent'}],
 grade:['Color grade',{original:'Keep original',natural:'Natural',soft:'Soft',warm:'Warm',cool:'Cool',silver:'Silver'}],
 motion:['Title motion',{static:'Static',rise:'Rise',slide:'Slide',dissolve:'Dissolve'}],
 captions:['Captions',{on:'On',off:'Off'}],
 titleFont:['Title font',Object.fromEntries(fonts.map(v=>[v,v]))],
 captionFont:['Caption font',Object.fromEntries(fonts.map(v=>[v,v]))]
};
export const colors={ink:'Text',paper:'Background',accent:'Accent'};
const subjects={
 object:['What detail distinguishes this product and can we show it in use?','Prove the silhouette, controls, surface finish and physical scale. Choose a macro interaction, show its consequence and reveal the whole object.'],
 screen:['What real task should be completed on screen?','Capture a working flow in a safe demo. Keep real content legible. Follow the gesture through the result and hold the evidence.'],
 human:['Which spoken line or gesture cannot be missed?','Use authorized takes. Preserve intention and gesture continuity. Match eye lines, skin tones, room tone and word boundaries.'],
 stage:['Where does the energy of the performance shift?','Listen for a physical attack or breath. Relate moving light or particles to that moment. Retain the performer and natural space.'],
 concept:['What should transform between the first and last second?','Prove an actual transformation. Keep consistent geometry, direction of light, scale and time across close and wide views.']
};
export function treatment(input={}){
 check(input&&typeof input==='object'&&!Array.isArray(input),'Invalid direction.');
 const result={};
 for(const [k,raw] of Object.entries(input)){
  const v=k==='motion'?normalizeMotion(raw):raw;
  const valid=typeof v==='string'&&(Object.hasOwn(choices,k)?Object.hasOwn(choices[k][1],v):Object.hasOwn(colors,k)&&/^#[0-9a-fA-F]{6}$/.test(v));
  check(valid,'Choose only supported direction options.');result[k]=v;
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
 if(!brief.trim()&&!subjectKnown)q.push('Who is the audience and what should they understand or do?');
 const subject=subjects[d.subject]||subjects.concept;
 if(!subjectKnown)q.push(subject[0]);
 if(!target.trim()||!seconds)q.push(!target.trim()&&!seconds?'Where will this be published and how long should it be?':!target.trim()?'Where will this be published?':'How long should it be?');
 if(!d.source)q.push('Which elements must be real footage and where can we design or synthesize?');
 if(!d.sound)q.push('What drives the cut: voice, music, location sound, or silence?');
 if(!d.light&&!d.camera)q.push('Do you have a reference for the lighting, mood, or camera movement?');
 if(d.sound==='silent'&&['speech','beat'].includes(d.rhythm))q.unshift('Should speech or music guide the edit rhythm while delivering a silent video?');
 if(d.subject==='human'&&d.source==='geometry')q.unshift('Do you want an original character or do you have an authorized reference?');
 const geometry=['mixed','geometry'].includes(d.source);
 return {direction:d,questions:q.slice(0,3),rule:'Skip decisions the user has already made, including in the brief and references. Ask only consequential questions, in their language.',
  intent:subject[1],picture:geometry?'Use real geometry, camera and lights with WebGL, Blender or equivalent. Keep a model sheet, set material roughness and contact shadows. For a changing scene animate physical state over time.':d.source==='screen'||d.subject==='screen'?'Use authorized capture, then animate camera and callouts around the real result.':'Use supplied sources and the host’s available creation tools. Confirm which parts are observed, reconstructed or conceptual.',
  sound:d.sound==='voice'?'Protect the words and breathing. Measure dialogue first, let the picture lead the cut by the gesture, then duck music under speech.':d.sound==='silent'?'Keep silent.':d.sound==='provided'?'Use the supplied track with permission. Measure the actual transients.':d.sound==='live'?'Preserve location sound, dialogue, breathing and ambience.':'Check native audio tools first. Use Sound where available for original music and effects. Keep narration, score and effects separate. Time each cue against the actual recording.',
  execution:{camera:d.camera&&choices.camera[1][d.camera],light:d.light&&choices.light[1][d.light],rhythm:d.rhythm&&choices.rhythm[1][d.rhythm],
   action:{object:'Match the moment of contact to a real change in the mechanism and sound.',screen:'Follow the pointer to one action. Hold the resulting state long enough to verify.',human:'Protect the full spoken thought. Cut to what the person refers to on the key word.',stage:'Build a light or movement cue around a documented change in energy.',concept:'Keep one element in view while its material, scale or state changes.'}[d.subject||'concept'],
   check:d.source==='geometry'?'Inspect shadows, grazing reflections, scale and occlusion at both camera extremes.':'Compare against the source at the moment of the cut. Verify fidelity and rights.',
   tools:['nooncut guide creative',...(geometry?['nooncut scene NEW_DIRECTORY (fictional study only)']:[]),...(d.sound!=='silent'?['nooncut cues AUDIO --duration 8 --json']:[])]},
  proof:{seconds:Math.min(seconds??8,8),stage:'style_review',check:['subject and brand fidelity','light, scale, edge and motion continuity','sound against the gesture','full frame and destination safe areas'],next:'Ask what to keep and what to change. Never call the proof a finished film or approve it on the user’s behalf.'},
  route:'host-first',external:false};
}
export function directionPrompt(direction={},provider='native'){
 const d=treatment(direction);
 check(['native','higgsfield','other'].includes(provider),'Unknown provider.');
 const values=Object.entries(d).map(([k,v])=>Object.hasOwn(choices,k)?choices[k][0]+' — '+choices[k][1][v]:colors[k]+' '+v);
 return [
  'Work as a director and editor. Check your available tools first. Prefer authorized media, code, compositing, and built-in audio/image tools. Clearly separate what you executed from what you are proposing.',
  ...(values.length?['Selected direction · '+values.join(' · ')+'.']:[]),
  ...(values.length?[]:['I have not chosen a visual direction yet. Guide me: if you have a question tool with buttons or options, use it, otherwise number the options so I can answer “1, 3, 2”. Ask at most three short questions, always recommend one option and accept “you decide”. Then show three ideas that differ in concept, say which you would make and why, and adapt them to my subject.']),
  'Read my brief and references. Ask at most three consequential questions together if key decisions are missing. Avoid repeating answered choices. Propose a filmable shot plan with synchronized action, camera, light, and sound.',
  ...(d.subject?['If still unclear, adapt this question to my case: '+subjects[d.subject][0]]:[]),
  ...(d.rhythm==='beat'&&d.sound!=='silent'?['Measure audio transients and confirm by ear which beats justify a cut or motion accent.']:[]),
  ...(['mixed','geometry'].includes(d.source)?['Build a 3D scene with real geometry, materials, and contact shadows. Keep object scale consistent across camera moves.']:[]),
  ...(d.sound==='silent'?['Deliver silent. Omit voice, music, and transcription from the edit plan.']:d.sound==='original'?['For music, use a recorded track that is free to use. Run nooncut tracks (or nooncut_tracks) for the libraries and licence rules, offer me two or three links to listen to, and ask before downloading. Do not compose a song in code. Listen before locking cuts.']:[]),
  'Prove the hardest moment in a short test before expanding when helpful. Keep cut, storyboard, and final review clear. Offer to save approved direction as a project or brand template.',
  provider==='native'?'No external paid services, purchases, or uploads.':'I want to evaluate '+(provider==='higgsfield'?'Higgsfield':'another external provider')+'. Show the exact model and data to be shared. Ask permission before sending data for estimates and confirm account and total cost before any generation. This preference does not authorize any upload or spend.'
 ].join('\n\n');
}
export function startPrompt({direction,provider,brief='',target=''}={}){
 check(typeof brief==='string'&&brief.length<=5000&&typeof target==='string'&&target.length<=100,'Invalid request.');
 return ['I want to create a video in Nooncut from an idea.',brief.trim(),target?'Target · '+target:'',directionPrompt(direction,provider),'No media files have been attached yet. Do not invent media IDs. Once real assets are added, I will share the Nooncut collection selection.'].filter(Boolean).join('\n\n');
}
function area(root){
 const collection=fs.existsSync(scoped(root,'lume-inbox.json'));
 check(collection||fs.existsSync(scoped(root,'project.json')),'Abre uma coleção ou montagem do Nooncut.');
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
