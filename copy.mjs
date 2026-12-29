// Editorial prompts are deterministic. They do not identify who wrote a line.
export function checkCopy(plan){
 const rules=[
  ['generic-opening',/\b(num mundo (?:cada vez|em que|onde)|bem[- ]vind[oa]s? ao futuro|no mundo acelerado|in (?:a world|today.s fast.paced)|welcome to the future)\b/iu,'Começa com uma ação, um objeto ou uma pergunta que só faça sentido neste filme.'],
  ['empty-promise',/\b(desbloque(?:ia|ie|ar) (?:todo )?(?:(?:o )?(?:seu|teu) )?potencial|(?:leva|leve|levar|eleva|eleve|elevar).{0,52}(?:próximo nível|outro patamar)|(?:pronto|preparad[oa]) para transformar|game[ -]changer|unlock (?:your |the )?(?:full )?potential|take .{1,46}to the next level|elevate your|seamlessly transform)\b/iu,'Diz o que muda para quem vê e mostra a diferença no ecrã.'],
  ['filler',/(?:\b(?:mergulha(?:r|mos)? (?:neste|num|no) (?:universo|mundo)|num cenário em constante (?:mudança|evolução)|prepare(?:-se)? para (?:uma|embarcar)|juntos constru[ií]mos o futuro|faz(?:er)? a diferença|descobre o poder d[aeo]|uma experiência memorável|a tua melhor versão|dive into (?:a|the) world|discover the power of|in an ever.evolving (?:landscape|world))\b)/iu,'Corta a introdução e começa onde acontece alguma coisa.'],
  ['stock-copy',/\b(a solução definitiva|uma jornada (?:única|de transformação|inesquecível)|experiência (?:única|sem igual|inigualável)|o futuro (?:é agora|começa aqui)|o melhor dos dois mundos|a magia acontece|paixão (?:pela|por) excelência|mais do que uma? [^.!?]{1,55}, (?:é|somos)|revoluciona(?:r|mos)? a (?:forma|maneira)|cutting[ -]edge solutions?|a world of possibilities|join us on (?:this|a) journey|the ultimate solution)(?![\p{L}\p{N}_])/iu,'Substitui o slogan por um pormenor do trabalho, da pessoa ou do produto.'],
  ['formula',/(?:não (?:é (?:só|apenas)|se trata (?:só |apenas )?de) [^.!?\n]{1,68}[.,…]\s*(?:mas |é |trata-se)|it.s not (?:just |only )?.{1,54}[.,]\s*it.s )/iu,'Escreve a ideia principal numa frase direta.'],
  ['draft',/(?:\[(?:marca|título|resultado concreto|próximo passo|uma ação observável|prova no produto|categoria|inserir[^\]]*)\]|lorem ipsum|como (?:um )?modelo de (?:ia|linguagem)|as an ai language model)/iu,'Substitui o marcador por texto confirmado.'],
  ['unsupported-hype',/\b(revolucionári[oa]s?|inovador[ae]?s?|disruptiv[oa]s?|imperdível|incomparável|effortlessly|revolutionary|groundbreaking|unparalleled|transformative|delve into)\b/iu,'Lê em voz alta. Se o adjetivo sair, que facto fica?','review'],
  ['verify',/(?:\d[\d.,]*\s*(?:%|por cento|vezes (?:mais|menos)|x (?:mais|menos))|(?:n[.º°]*\s*1|o melhor|a melhor|líder) (?:do|de|em)\s|resultados garantidos|sempre funciona|100 percent|guaranteed results)/iu,'Confirma o número, o contexto e a fonte antes de o afirmar.','review'],
  ['punctuation',/(?:!{2,}|\?{3,}|(?:🔥|🚀|✨){2,})/u,'Experimenta ler esta frase sem a pontuação repetida.','review']
 ];
 if(plan.profile==='health'){
  rules.unshift(['unsafe-promise',/(?:\b(?:cura garantida|sem (?:qualquer )?risco|sem efeitos secundários|substitui (?:a |uma )?consulta|nunca falha|guaranteed cure|risk.free)\b|100\s*%\s*(?:segur|eficaz))/iu,'Retira a garantia clínica. Pede revisão a um profissional responsável.']);
  rules.push(['clinical-review',/\b(diagn[oó]stic\w*|tratamento|dose|mg|vacina|doença|sintoma\w*|medicação|treatment|diagnosis)\b/iu,'Confere a orientação e a fonte com o responsável clínico. Protege a identidade dos doentes.','review']);
 }
 const findings=[],seen=new Set(),repeated=new Map();
 const inspect=(where,raw)=>{
  if(typeof raw!=='string'||!raw.trim())return;
  const text=raw.normalize('NFC').trim().replace(/\s+/g,' '),key=text.toLocaleLowerCase();
  if(seen.has(key))return;
  seen.add(key);
  for(const [code,rx,advice,severity='revise'] of rules){
   const m=text.match(rx);
   if(m)findings.push({where,code,severity,excerpt:m[0].slice(0,120),advice});
  }
  if(text.split(/[.!?]/u).some(s=>s.trim().split(/\s+/).length>32))findings.push({where,code:'breath',severity:'review',advice:'Lê a passagem em voz alta. Procura um ponto natural para respirar.'});
  if(text.split(' ').length>=6){
   const first=key.split(' ').slice(0,3).join(' ');
   const n=1+(repeated.get(first)||0);repeated.set(first,n);
   if(n===3)findings.push({where,code:'repeated-start',severity:'review',excerpt:first,advice:'Três passagens começam da mesma forma. Mantém a repetição se fizer parte da voz.'});
  }
 };
 for(const key of ['title','text','line','voiceover','script','hook','share','tag','cta','destination'])inspect(key,plan[key]);
 const scenes=plan.overlays?[...(plan.scenes||[]),{id:'overlays',layers:plan.overlays}]:plan.scenes||[];
 for(const [i,s] of scenes.entries()){
  const id=s.id||String(i+1);
  for(const key of ['title','label','line','subtitle','voiceover','script'])inspect(id+'.'+key,s[key]);
  for(const [k,l] of (s.layers||[]).entries()){
   const location=id+'.layers['+k+']';
   inspect(location,l.text);inspect(location+'.portrait',l.portrait?.text);inspect(location+'.wide',l.wide?.text);
   for(const [name,v] of Object.entries(l.targets||{}))inspect(location+'.'+name,v?.text);
  }
 }
 return {pass:!findings.some(f=>f.severity==='revise'),checked:seen.size,findings,scope:'Texto de edição. A revisão humana continua necessária para confirmar voz, contexto e factos.'};
}
export function boardCopy(beats,profile){
 return checkCopy({profile,scenes:beats.map(({id,title,label})=>({id,title,label}))});
}
export function requireCopy(result){
 const issue=result.findings.find(f=>f.severity==='revise');
 if(issue)throw Error('Revê '+issue.where+' · «'+issue.excerpt+'». '+issue.advice);
}
