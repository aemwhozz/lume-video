// Guided start. Turns "I want a video" into a directed film in at most three rounds of choices.
// Pure data and pure functions. Nothing is read, saved, uploaded or approved here.
import readline from 'node:readline/promises';
import {check} from './core.mjs';
import {profiles} from './layouts.mjs';
import {treatment} from './creative.mjs';
import {kinds as effects} from './sfx.mjs';

const t=(en,pt)=>({en,pt});
const all=['footage','screen','stills','none'];

export const goals={
 sell:t(['Show or sell','Make people want a product, service or offer'],['Mostrar ou vender','Dar vontade de um produto, serviço ou oferta']),
 explain:t(['Explain something','Make an idea, process or number easy to get'],['Explicar algo','Tornar fácil uma ideia, um processo ou um número']),
 story:t(['Tell a story','A person, a team, an event or a memory'],['Contar uma história','Uma pessoa, uma equipa, um evento ou uma memória']),
 feel:t(['Create a mood','Art, music, brand atmosphere or an experiment'],['Criar um ambiente','Arte, música, atmosfera de marca ou uma experiência'])
};
export const materials={
 footage:t(['Filmed video','Recordings from a phone or camera'],['Vídeo filmado','Gravações de telemóvel ou câmara']),
 screen:t(['An app or website','We capture the real screen'],['App ou site','Gravamos o ecrã verdadeiro']),
 stills:t(['Photos, logo or voice','Still images or an audio recording'],['Fotos, logo ou voz','Imagens paradas ou uma gravação de áudio']),
 none:t(['Nothing yet','Nooncut builds it from type, shapes and sound'],['Ainda nada','O Nooncut cria com letras, formas e som'])
};
export const places={
 vertical:t(['Reels, TikTok, Shorts','Full-screen vertical, 9:16'],['Reels, TikTok, Shorts','Vertical em ecrã inteiro, 9:16']),
 feed:t(['Feed post','Portrait 4:5 for Instagram or LinkedIn'],['Publicação no feed','Retrato 4:5 para Instagram ou LinkedIn']),
 wide:t(['YouTube or website','Horizontal, 16:9'],['YouTube ou site','Horizontal, 16:9']),
 stage:t(['Event or presentation','Big screen, 16:9, readable from far away'],['Evento ou apresentação','Ecrã grande, 16:9, legível ao longe'])
};
const targets={vertical:'instagram-reels',feed:'instagram-feed',wide:'youtube',stage:'youtube'};
export const sounds={
 voice:t(['A voice leads','Speech sets the pace, music stays underneath'],['Uma voz conduz','A fala marca o ritmo, a música fica por baixo']),
 original:t(['Music and effects','A recorded track, free to use, drives the cuts'],['Música e efeitos','Uma faixa gravada, livre de direitos, conduz os cortes']),
 live:t(['The real sound','Hands, rooms, machines and breath'],['O som real','Mãos, salas, máquinas e respiração']),
 silent:t(['Works on mute','Everything is clear without sound'],['Funciona sem som','Percebe-se tudo sem áudio'])
};

// beats: [share of the film, job]. turn is the beat where the film changes.
const B=(share,en,pt)=>({share,job:t(en,pt)});
export const types={
 launch:{goals:['sell'],materials:all,seconds:[20,45],turn:2,name:t('Launch film','Filme de lançamento'),why:t('One striking idea, then "it is here"','Uma ideia forte e depois "já chegou"'),avoid:t('A list of features','Uma lista de funcionalidades'),
  beats:[B(.12,'Striking first image','Primeira imagem forte'),B(.28,'Build desire, keep the product partly hidden','Criar desejo com o produto meio escondido'),B(.3,'Reveal it in use','Revelar em uso'),B(.18,'One concrete proof','Uma prova concreta'),B(.12,'Name and where to get it','Nome e onde encontrar')]},
 demo:{goals:['sell','explain'],materials:['screen','footage'],seconds:[30,90],turn:2,name:t('Product demo','Demonstração'),why:t('One real task from start to result','Uma tarefa real, do início ao resultado'),avoid:t('A tour of every menu','Uma visita a todos os menus'),
  beats:[B(.12,'Show the finished result','Mostrar o resultado final'),B(.18,'The annoying way today','Como se faz hoje e porque custa'),B(.4,'The real steps, one gesture each','Os passos reais, um gesto de cada vez'),B(.2,'Hold the result long enough to check it','Segurar o resultado até se poder confirmar'),B(.1,'Next step','Próximo passo')]},
 ad:{goals:['sell'],materials:all,seconds:[15,30],turn:1,name:t('Short ad','Anúncio curto'),why:t('Problem, proof and one request','Problema, prova e um pedido'),avoid:t('A logo intro before the point','Uma abertura com logo antes do assunto'),
  beats:[B(.2,'The problem, already happening','O problema já a acontecer'),B(.35,'The product solves it on screen','O produto resolve-o à vista'),B(.28,'Proof the viewer can check','Prova que se pode confirmar'),B(.17,'One clear request','Um pedido claro')]},
 beforeafter:{goals:['sell','story'],materials:['footage','stills','screen'],seconds:[15,40],turn:2,name:t('Before and after','Antes e depois'),why:t('The change is the argument','A mudança é o argumento'),avoid:t('Different light or angle on each side','Luz ou ângulo diferentes em cada lado'),
  beats:[B(.15,'Glimpse of the after','Um vislumbre do depois'),B(.25,'The before, honestly','O antes, com honestidade'),B(.35,'The work that changes it','O trabalho que muda tudo'),B(.25,'The after, same framing, held','O depois, mesmo enquadramento, com tempo')]},
 explainer:{goals:['explain'],materials:all,seconds:[45,90],turn:2,name:t('Explainer','Vídeo explicativo'),why:t('One question answered with one picture per idea','Uma pergunta respondida com uma imagem por ideia'),avoid:t('Three ideas in one sentence','Três ideias numa frase'),
  beats:[B(.1,'The question people really have','A pergunta que as pessoas têm mesmo'),B(.2,'Why the usual answer fails','Porque falha a resposta habitual'),B(.4,'The mechanism, one visible cause at a time','O mecanismo, uma causa visível de cada vez'),B(.2,'A real example','Um exemplo real'),B(.1,'The one thing to remember','A única coisa a reter')]},
 tutorial:{goals:['explain'],materials:['footage','screen'],seconds:[45,120],turn:1,name:t('Tutorial','Tutorial'),why:t('The viewer can repeat it afterwards','Quem vê consegue repetir'),avoid:t('Hiding the hard step in a cut','Esconder o passo difícil num corte'),
  beats:[B(.1,'The finished result','O resultado final'),B(.6,'Steps in order, hands or pointer visible','Passos por ordem, mãos ou cursor visíveis'),B(.18,'The mistake everyone makes','O erro que toda a gente faz'),B(.12,'Result again and recap','Resultado outra vez e resumo')]},
 data:{goals:['explain'],materials:['stills','none','screen'],seconds:[20,45],turn:2,name:t('Data story','História com dados'),why:t('One number becomes something you can picture','Um número passa a ser algo que se vê'),avoid:t('A chart with no conclusion','Um gráfico sem conclusão'),
  beats:[B(.15,'The surprising number','O número surpreendente'),B(.25,'Give it a human scale','Dar-lhe escala humana'),B(.35,'The shape changes and shows why','A forma muda e mostra porquê'),B(.25,'Conclusion and source','Conclusão e fonte')]},
 testimonial:{goals:['sell','story'],materials:['footage'],seconds:[30,90],turn:2,name:t('Testimonial','Testemunho'),why:t('A real person describes a real change','Uma pessoa real descreve uma mudança real'),avoid:t('Scripted praise','Elogios ensaiados'),
  beats:[B(.15,'The strongest true sentence','A frase verdadeira mais forte'),B(.25,'Life before','Como era antes'),B(.35,'The moment it changed','O momento em que mudou'),B(.15,'Concrete result','Resultado concreto'),B(.1,'Name and quiet ending','Nome e final sereno')]},
 portrait:{goals:['story'],materials:['footage'],seconds:[45,120],turn:2,name:t('Portrait','Retrato'),why:t('Someone is understood through what they do','Percebe-se alguém pelo que faz'),avoid:t('A biography in order','Uma biografia por ordem'),
  beats:[B(.15,'Hands or face in the middle of something','Mãos ou rosto a meio de algo'),B(.3,'The world they live in','O mundo onde vive'),B(.3,'What is at stake','O que está em jogo'),B(.25,'Return to the gesture, now it means more','Voltar ao gesto, agora com outro sentido')]},
 recap:{goals:['story'],materials:['footage','stills'],seconds:[30,75],turn:2,name:t('Event recap','Resumo de evento'),why:t('What it felt like to be there','Como foi estar lá'),avoid:t('Everything in the order it happened','Tudo pela ordem em que aconteceu'),
  beats:[B(.12,'The peak for one second','O auge durante um segundo'),B(.25,'Arrival and anticipation','Chegada e expectativa'),B(.43,'Energy builds from detail to crowd','A energia cresce do detalhe para a multidão'),B(.2,'The calm after','A calma depois')]},
 memory:{goals:['story','feel'],materials:['stills','footage'],seconds:[30,90],turn:2,name:t('Memory film','Filme de memórias'),why:t('Photos and fragments become one feeling','Fotos e fragmentos tornam-se uma emoção'),avoid:t('The same zoom on every photo','O mesmo zoom em todas as fotos'),
  beats:[B(.2,'One detail, not the whole photo','Um detalhe, não a foto toda'),B(.35,'Fragments grouped by feeling','Fragmentos agrupados por emoção'),B(.25,'The image everything led to','A imagem para onde tudo caminhava'),B(.2,'Long hold and silence','Plano longo e silêncio')]},
 voice:{goals:['story','explain'],materials:['stills','none'],seconds:[30,60],turn:2,name:t('Voice with graphics','Voz com grafismo'),why:t('A voice you can see, without filming','Uma voz que se vê, sem filmar'),avoid:t('Words on screen repeating the voice','Letras a repetir tudo o que a voz diz'),
  beats:[B(.15,'The line that makes you stay','A frase que nos faz ficar'),B(.35,'One drawn image per thought','Uma imagem desenhada por pensamento'),B(.3,'The image transforms at the key word','A imagem transforma-se na palavra-chave'),B(.2,'Let the last word breathe','Deixar respirar a última palavra')]},
 brand:{goals:['feel','sell'],materials:['footage','stills'],seconds:[30,75],turn:2,name:t('Brand film','Filme de marca'),why:t('What you believe, shown through real work','Aquilo em que acreditas, visto no trabalho real'),avoid:t('A line any competitor could sign','Uma frase que qualquer concorrente assinaria'),
  beats:[B(.18,'An image only this brand could own','Uma imagem que só esta marca podia ter'),B(.3,'The tension it exists to solve','A tensão que justifica a marca'),B(.34,'The work, close and honest','O trabalho, de perto e com honestidade'),B(.18,'One line and the mark','Uma frase e a marca')]},
 music:{goals:['feel'],materials:all,seconds:[20,60],turn:2,name:t('Music visual','Visual para música'),why:t('The picture moves because the sound does','A imagem move-se porque o som se move'),avoid:t('A cut on every single beat','Um corte em todas as batidas'),
  beats:[B(.2,'Near stillness','Quase imobilidade'),B(.3,'One element answers the rhythm','Um elemento responde ao ritmo'),B(.3,'The drop changes the whole world','O drop muda o mundo inteiro'),B(.2,'Return, transformed','Regresso, já transformado')]},
 titles:{goals:['feel','sell','story'],materials:['none','stills'],seconds:[10,25],turn:1,name:t('Type film','Filme de letras'),why:t('The words are the actors','As palavras são os atores'),avoid:t('More words than anyone can read','Mais palavras do que se consegue ler'),
  beats:[B(.25,'One word takes the frame','Uma palavra ocupa o ecrã'),B(.45,'The words behave like their meaning','As palavras comportam-se como o que dizem'),B(.3,'Final phrase, still and readable','Frase final, parada e legível')]},
 loop:{goals:['feel'],materials:all,seconds:[6,12],turn:1,name:t('Endless loop','Loop infinito'),why:t('The end is the beginning','O fim é o princípio'),avoid:t('A visible jump when it restarts','Um salto visível ao recomeçar'),
  beats:[B(.35,'A simple motion begins','Começa um movimento simples'),B(.35,'It becomes something else','Transforma-se noutra coisa'),B(.3,'It lands exactly where it began','Chega exatamente onde começou')]}
};

const P=(ink,paper,accent)=>({ink,paper,accent});
export const looks={
 quiet:{name:t('Quiet and refined','Calmo e refinado'),about:t('Space, soft light, slow confidence','Espaço, luz suave, confiança sem pressa'),picture:t('Large empty areas, one subject, one slow move per shot. Hold longer than feels comfortable.','Grandes vazios, um assunto, um só movimento lento por plano. Segura mais tempo do que parece natural.'),
  light:'softbox',camera:'macro',grade:'soft',motion:'dissolve',font:'Bacasime Antique',body:'Hanken Grotesk',colors:P('#F4EFE6','#1B1A18','#C9A574'),join:'fade',joinSeconds:.6,pace:3.2},
 electric:{name:t('Bold and electric','Ousado e elétrico'),about:t('Huge type, hard cuts, strong colour','Letras enormes, cortes secos, cor forte'),picture:t('Fill the frame. Contrast a very fast passage with one complete stop.','Enche o enquadramento. Contrasta uma passagem muito rápida com uma paragem total.'),
  light:'contrast',camera:'follow',grade:'natural',motion:'slide',font:'Big Shoulders',body:'Hanken Grotesk',colors:P('#FFFFFF','#0B0B0F','#FF4D2E'),join:'smoothleft',joinSeconds:.25,pace:1.1},
 human:{name:t('Warm and human','Quente e humano'),about:t('Real faces, daylight, small imperfections','Rostos reais, luz do dia, pequenas imperfeições'),picture:t('Stay at eye level. Keep the breath before the sentence and the look after it.','Fica à altura dos olhos. Guarda a respiração antes da frase e o olhar depois.'),
  light:'natural',camera:'hand',grade:'warm',motion:'rise',font:'Literata',body:'Commissioner',colors:P('#FFF6EA','#2A1D16','#F0A35E'),join:'none',joinSeconds:0,pace:2.8},
 precise:{name:t('Clean and precise','Limpo e preciso'),about:t('Clear grid, close detail, exact motion','Grelha clara, detalhe próximo, movimento exato'),picture:t('One action per shot. Camera moves only to follow a cause or reveal its effect.','Uma ação por plano. A câmara só se move para seguir uma causa ou revelar o efeito.'),
  light:'strip',camera:'follow',grade:'cool',motion:'rise',font:'Onest',body:'Onest',colors:P('#F2F6FA','#10151C','#5AB0FF'),join:'none',joinSeconds:0,pace:2.2},
 cinema:{name:t('Dark and cinematic','Escuro e cinematográfico'),about:t('Shadow, anticipation, one source of light','Sombra, antecipação, uma só fonte de luz'),picture:t('Hide before you show. Let one light travel across the subject and keep detail in the blacks.','Esconde antes de mostrar. Faz uma luz atravessar o assunto e guarda detalhe nos pretos.'),
  light:'practical',camera:'orbit',grade:'cool',motion:'dissolve',font:'Yrsa',body:'Hedvig Letters Sans',colors:P('#EDE8DF','#0C0D10','#D99A4E'),join:'fadeblack',joinSeconds:.7,pace:3},
 playful:{name:t('Playful','Divertido'),about:t('Bouncy shapes, surprise, bright colour','Formas com ressalto, surpresa, cor viva'),picture:t('Give objects a personality. Anticipate, overshoot once, then rest.','Dá personalidade aos objetos. Antecipa, passa um pouco do ponto uma vez e descansa.'),
  light:'softbox',camera:'locked',grade:'natural',motion:'slide',font:'Gabarito',body:'Gabarito',colors:P('#FFF8E7','#3A1B5B','#FFC93C'),join:'circleopen',joinSeconds:.45,pace:1.6},
 nostalgic:{name:t('Nostalgic','Nostálgico'),about:t('Faded colour, texture, time passing','Cor desbotada, textura, tempo a passar'),picture:t('Lower contrast, real texture, static frames. Use the texture as material, not as a filter on everything.','Menos contraste, textura real, planos fixos. Usa a textura como matéria e não como filtro em tudo.'),
  light:'natural',camera:'locked',grade:'warm',motion:'dissolve',font:'Andada Pro',body:'Andada Pro',colors:P('#F5E9D3','#33261D','#D98E5F'),join:'dissolve',joinSeconds:.7,pace:3},
 dream:{name:t('Dreamlike','Onírico'),about:t('Impossible scale, shapes that transform','Escala impossível, formas que se transformam'),picture:t('Change only one law of the world, such as gravity, scale or time, and keep all the others.','Muda só uma lei do mundo, como a gravidade, a escala ou o tempo, e mantém as outras.'),
  light:'strip',camera:'orbit',grade:'soft',motion:'dissolve',font:'Unica One',body:'Familjen Grotesk',colors:P('#F1ECFF','#17122B','#9F8CFF'),join:'hblur',joinSeconds:.6,pace:2.8}
};
const tones={sell:['precise','electric','human','quiet'],explain:['precise','playful','human','electric'],story:['human','cinema','nostalgic','quiet'],feel:['cinema','dream','electric','nostalgic']};

// What is in the picture matters as much as the goal: people lead with warmth, pure graphics with energy.
const looksFor=(goal,material)=>{
 const first=goal==='sell'?{footage:'human',none:'electric',stills:'quiet'}[material]:goal==='explain'&&material==='none'?'playful':null;
 return first?[first,...tones[goal].filter(k=>k!==first)]:tones[goal];
};

// family keeps the three suggestions genuinely different. The assistant rewrites each line for the actual subject.
export const concepts={
 result:{family:'time',goals:['sell','explain','story'],materials:['footage','screen','stills'],looks:['precise','human','electric'],join:'none',sfx:[['reverse','open'],['impact','turn']],
  name:t('Start at the end','Começar pelo fim'),line:t('We see the result first, then how it got there.','Vemos primeiro o resultado e só depois como lá se chegou.'),
  open:t('The finished result, already in use, no introduction','O resultado final, já em uso, sem introdução'),middle:t('Step back to the decisive gesture','Recuar até ao gesto decisivo'),end:t('The same image as the opening, now understood','A mesma imagem do início, agora compreendida'),carry:t('First and last frame share the same composition','O primeiro e o último fotograma têm a mesma composição')},
 thread:{family:'object',goals:['sell','explain','story','feel'],materials:all,looks:['precise','playful','quiet','dream'],join:'smoothleft',sfx:[['whoosh','turn'],['pop','end']],
  name:t('Follow one object','Seguir um objeto'),line:t('One object crosses every scene and changes in each of them.','Um objeto atravessa todas as cenas e muda em cada uma.'),
  open:t('The object alone, centred','O objeto sozinho, ao centro'),middle:t('It leaves one world and lands in the next in the same place on screen','Sai de um mundo e aterra no seguinte, no mesmo ponto do ecrã'),end:t('It rests in its final form','Repousa na forma final'),carry:t('Match position, size and direction at every cut','Igualar posição, tamanho e direção em cada corte')},
 detail:{family:'scale',goals:['sell','feel','story'],materials:['footage','stills','none'],looks:['quiet','cinema','electric'],join:'none',sfx:[['riser','turn'],['sub','turn']],
  name:t('From detail to whole','Do detalhe ao todo'),line:t('So close that you cannot tell what it is, until it opens up.','Tão perto que não se percebe o que é, até se abrir.'),
  open:t('An extreme close-up of a texture or edge','Um plano muito próximo de uma textura ou aresta'),middle:t('The full shape is revealed in one move','A forma inteira revela-se num só movimento'),end:t('The whole, still, with space around it','O todo, parado, com espaço à volta'),carry:t('The same line or colour survives from macro to wide','A mesma linha ou cor mantém-se do macro ao plano geral')},
 worlds:{family:'contrast',goals:['sell','explain','story'],materials:['footage','screen','stills'],looks:['electric','precise','playful'],join:'wipeleft',sfx:[['whoosh','turn'],['click','end']],
  name:t('Two worlds','Dois mundos'),line:t('The same scene with it and without it, in the same frame.','A mesma cena, com e sem, no mesmo enquadramento.'),
  open:t('The world without it, in motion','O mundo sem isso, em movimento'),middle:t('A moving edge turns one world into the other','Uma aresta em movimento transforma um mundo no outro'),end:t('Only the better world remains','Fica só o mundo melhor'),carry:t('Identical framing and light on both sides of the edge','Enquadramento e luz iguais dos dois lados')},
 rhythm:{family:'sound',goals:['sell','story','feel'],materials:['footage','screen'],looks:['electric','precise','human'],join:'none',sfx:[['tick','open'],['impact','turn']],
  name:t('The process is the music','O processo é a música'),line:t('The real sounds of the work build a rhythm and the picture follows.','Os sons reais do trabalho criam um ritmo e a imagem segue-o.'),
  open:t('One sound, one gesture, black around it','Um som, um gesto, e mais nada'),middle:t('The sounds lock together and the cuts speed up','Os sons encaixam e os cortes aceleram'),end:t('Everything stops on the finished thing','Tudo pára na coisa pronta'),carry:t('Each cut lands on a real attack in the recording','Cada corte cai num ataque real da gravação')},
 sentence:{family:'voice',goals:['story','sell','explain'],materials:['footage','stills'],looks:['human','cinema','nostalgic','quiet'],join:'none',sfx:[['swell','open']],
  name:t('One true sentence','Uma frase verdadeira'),line:t('A single honest sentence, and images that deepen it.','Uma só frase honesta e imagens que lhe dão peso.'),
  open:t('The sentence begins before we see who speaks','A frase começa antes de vermos quem fala'),middle:t('The image contradicts or completes the words','A imagem contraria ou completa as palavras'),end:t('The face after the last word','O rosto depois da última palavra'),carry:t('Voice crosses the cuts, picture changes underneath','A voz atravessa os cortes e a imagem muda por baixo')},
 question:{family:'question',goals:['explain','sell'],materials:all,looks:['precise','playful','human','electric'],join:'none',sfx:[['tick','open'],['pop','turn']],
  name:t('The open question','A pergunta em aberto'),line:t('A question that bothers you until the picture answers it.','Uma pergunta que incomoda até a imagem responder.'),
  open:t('Something does not add up, and the film says so','Algo não bate certo e o filme assume-o'),middle:t('The answer appears as an action, not as text','A resposta aparece como ação e não como texto'),end:t('The first image again, with the missing piece','A primeira imagem outra vez, com a peça que faltava'),carry:t('The gap in the first frame has the exact shape of the answer','O vazio do primeiro fotograma tem a forma exata da resposta')},
 morph:{family:'morph',goals:['feel','explain','sell'],materials:['none','stills','screen'],looks:['dream','playful','precise','electric'],join:'circleopen',sfx:[['shimmer','turn'],['sub','end']],
  name:t('One shape becomes everything','Uma forma torna-se tudo'),line:t('A single shape turns into each idea without ever leaving the screen.','Uma única forma transforma-se em cada ideia sem nunca sair do ecrã.'),
  open:t('A dot or a line, alive','Um ponto ou uma linha, com vida'),middle:t('It unfolds and becomes the window to the real thing','Desdobra-se e torna-se a janela para a coisa real'),end:t('It folds back into the mark or the first dot','Recolhe-se na marca ou no ponto inicial'),carry:t('Same centre, mass and colour through every change','O mesmo centro, massa e cor em todas as mudanças')},
 window:{family:'type',goals:['feel','sell','story'],materials:all,looks:['electric','cinema','nostalgic','dream'],join:'none',sfx:[['impact','open'],['whoosh','turn']],
  name:t('The word is a window','A palavra é uma janela'),line:t('One word fills the screen and the film lives inside the letters.','Uma palavra enche o ecrã e o filme vive dentro das letras.'),
  open:t('The word, enormous, cropped by the frame','A palavra, enorme, cortada pelo ecrã'),middle:t('We pass through a letter into the full image','Atravessamos uma letra até à imagem inteira'),end:t('The word returns, small and calm','A palavra regressa, pequena e calma'),carry:t('The picture inside the letters keeps moving through the cut','A imagem dentro das letras continua a mover-se no corte')},
 take:{family:'take',goals:['story','sell','explain'],materials:['footage','screen'],looks:['human','quiet','cinema'],join:'none',sfx:[],
  name:t('One unbroken gesture','Um gesto sem cortes'),line:t('We watch it happen in real time. Nothing is hidden.','Vemos acontecer em tempo real. Nada fica escondido.'),
  open:t('Hands ready, one breath','Mãos prontas, uma respiração'),middle:t('The difficult part, seen from start to finish','A parte difícil, vista do princípio ao fim'),end:t('The result, and the person looking at it','O resultado e a pessoa a olhar para ele'),carry:t('Real time and natural sound are the proof','O tempo real e o som natural são a prova')},
 universe:{family:'scale',goals:['explain','feel','sell'],materials:['none','stills','screen'],looks:['dream','cinema','precise'],join:'zoomin',sfx:[['riser','turn'],['impact','turn']],
  name:t('Change of scale','Mudança de escala'),line:t('Something tiny ends up containing a whole world.','Uma coisa minúscula acaba por conter um mundo inteiro.'),
  open:t('Something small in a large empty frame','Algo pequeno num grande vazio'),middle:t('We fall inside it','Caímos lá para dentro'),end:t('Pull back and the scale has changed meaning','Recuamos e a escala ganhou outro sentido'),carry:t('One continuous zoom with the same vanishing point','Um zoom contínuo com o mesmo ponto de fuga')},
 fragments:{family:'memory',goals:['story','feel'],materials:['footage','stills'],looks:['nostalgic','dream','human','cinema'],join:'dissolve',sfx:[['shimmer','open'],['swell','turn']],
  name:t('Fragments of memory','Fragmentos de memória'),line:t('Small pieces, out of order, until one image gathers them all.','Pequenos pedaços, fora de ordem, até uma imagem os juntar.'),
  open:t('A detail nobody else would notice','Um detalhe em que mais ninguém repararia'),middle:t('Fragments overlap and share shapes','Os fragmentos sobrepõem-se e partilham formas'),end:t('The complete image, held in silence','A imagem completa, em silêncio'),carry:t('Join images by shape, colour or gaze','Ligar imagens pela forma, pela cor ou pelo olhar')},
 absence:{family:'absence',goals:['sell','explain','story','feel'],materials:['none','stills','footage'],looks:['cinema','playful','quiet','human','nostalgic'],join:'fadeblack',sfx:[['reverse','turn'],['sub','end']],
  name:t('What if it were gone','E se não existisse'),line:t('Take it out of the picture and let people feel the gap.','Tira isso da imagem e deixa as pessoas sentirem a falta.'),
  open:t('A familiar scene with a hole in it','Uma cena familiar com um vazio'),middle:t('Sound and movement drop out','O som e o movimento desaparecem'),end:t('It returns and everything starts again','Regressa e tudo recomeça'),carry:t('The empty space stays in the same place until it is filled','O vazio fica no mesmo sítio até ser preenchido')}
};

const words={
 header:{goal:t('Goal','Objetivo'),material:t('Material','Material'),place:t('Where','Onde'),type:t('Format','Formato'),look:t('Feeling','Ambiente'),sound:t('Sound','Som'),concept:t('Idea','Ideia'),next:t('Next','Seguinte')},
 ask:{subject:t('In one sentence, what is the video about?','Numa frase, sobre o que é o vídeo?'),goal:t('What should the video do?','O que deve o vídeo fazer?'),material:t('What do we have to work with?','Com que material podemos trabalhar?'),place:t('Where will people watch it?','Onde é que as pessoas o vão ver?'),
  type:t('Which kind of film fits best?','Que tipo de filme faz mais sentido?'),look:t('How should it feel?','Que sensação deve deixar?'),sound:t('What should carry the film?','O que deve conduzir o filme?'),concept:t('Which idea would you like to see first?','Que ideia queres ver primeiro?'),next:t('Shall we test this direction?','Testamos esta direção?')}
};
const fields=['subject','goal','material','place','target','type','look','sound','concept','seconds'];
const locale=value=>/^pt\b/i.test(value||'')?'pt':'en';
const seconds=n=>Math.round(n*100)/100;

export function typesFor(goal,material){return Object.keys(types).filter(k=>types[k].goals.includes(goal)&&types[k].materials.includes(material))}
const soundsFor=(material,type)=>{
 const order=type==='music'?['original','live','silent']:['testimonial','portrait','voice','explainer','tutorial'].includes(type)?['voice','original','live','silent']:['original','voice','live','silent'];
 return order.filter(k=>k!=='live'||material==='footage');
};
export function ideas({goal,material,look}){
 const list=Object.entries(concepts).filter(([,c])=>c.goals.includes(goal)&&c.materials.includes(material))
  .map(([id,c],i)=>({id,c,rank:(c.looks.includes(look)?10-c.looks.indexOf(look):0)-c.goals.indexOf(goal)-i/100})).sort((a,b)=>b.rank-a.rank);
 const picked=[];
 for(const item of list)if(picked.length<3&&!picked.some(p=>p.c.family===item.c.family))picked.push(item);
 return picked.map(p=>p.id);
}
function valid(input){
 check(input&&typeof input==='object'&&!Array.isArray(input),'Answers must be a JSON object.');
 const a={};
 for(const [k,v] of Object.entries(input)){
  check(fields.includes(k),'Unknown answer: '+k+'. Use '+fields.join(', ')+'.');
  if(v===undefined||v===null||v==='')continue;
  a[k]=v;
 }
 const pick=(k,set)=>{if(a[k]!==undefined)check(a[k]==='auto'||typeof a[k]==='string'&&Object.hasOwn(set,a[k]),'Choose a valid '+k+': '+Object.keys(set).join(', ')+' or auto.')};
 for(const [k,set] of [['goal',goals],['material',materials],['place',places],['type',types],['look',looks],['sound',sounds],['concept',concepts]])pick(k,set);
 if(a.subject!==undefined){check(typeof a.subject==='string'&&a.subject.length<=300,'Describe the subject in up to 300 characters.');a.subject=a.subject.trim().replace(/[.!\s]+$/,'');if(!a.subject)delete a.subject}
 if(a.target!==undefined){
  const p=profiles().find(x=>x.id===a.target);check(p,'Unknown target format.');
  a.place??=p.width>p.height?'wide':p.height/p.width>1.6?'vertical':'feed';
 }
 if(a.seconds!==undefined)check(Number.isFinite(a.seconds)&&a.seconds>=4&&a.seconds<=600,'Choose between 4 and 600 seconds.');
 return a;
}
// Only the director's choices carry a recommendation. The goal, the material and the place are facts about the person.
function question(id,list,l,make,suggest=true){
 return {id,header:words.header[id][l],question:words.ask[id][l],multiSelect:false,options:list.map((key,i)=>({id:key,...make(key),...(i===0&&suggest?{recommended:true}:{})}))};
}
const how='Use your button or multiple-choice tool when you have one (AskUserQuestion takes these questions as they are: label and description per option, recommended first). Without one, print a short numbered list and accept "1, 3, 2". Translate into the language of the user. Send one round per message. Skip what the request, files or brand already answer and say what you assumed. "You decide" is a valid answer: send auto. Free text always wins over an option.';

/** One step of the guided start. Returns the next questions, the ideas to choose from, or the directed film. */
export function interview(input={},lang='en'){
 const l=locale(lang),a=valid(input),assumed=[];
 // Delegated answers stay "auto" between rounds, so the last step can say what was assumed.
 const kept={...a},drop=k=>{delete a[k];delete kept[k]};
 const pair=set=>key=>({label:set[key][l][0],description:set[key][l][1]});
 const step=(stage,round,questions,extra={})=>({stage,round,rounds:3,questions,answers:kept,how,...extra});
 const first=[['goal',goals],['material',materials],['place',places]].filter(([k])=>a[k]===undefined);
 const open=a.subject?{}:{open:{id:'subject',question:words.ask.subject[l]}};
 if(first.length||!a.subject)return step('ask',1,first.map(([k,set])=>question(k,Object.keys(set),l,pair(set),false)),open);

 const settle=(k,value)=>{if(a[k]===undefined||a[k]==='auto'){a[k]=value;assumed.push(k)}};
 const resolved=k=>a[k]!==undefined;
 if(a.goal==='auto')settle('goal','sell');
 if(a.material==='auto')settle('material','none');
 if(a.place==='auto')settle('place','vertical');
 const kinds=typesFor(a.goal,a.material);
 // An earlier choice may no longer fit after someone changes the goal or the material.
 if(a.type&&a.type!=='auto'&&!kinds.includes(a.type))drop('type');
 if(a.type==='auto'||!a.type&&kinds.length===1)settle('type',kinds.find(k=>soundsFor(a.material,k).includes(a.sound))||kinds[0]);
 const voices=soundsFor(a.material,a.type);
 if(a.sound&&a.sound!=='auto'&&!voices.includes(a.sound))drop('sound');
 const tone=looksFor(a.goal,a.material);
 const second=[];
 if(!resolved('type'))second.push(question('type',kinds.slice(0,4),l,k=>({label:types[k].name[l],description:types[k].why[l]})));
 if(!resolved('look'))second.push(question('look',tone,l,k=>({label:looks[k].name[l],description:looks[k].about[l]})));
 if(!resolved('sound'))second.push(question('sound',voices,l,pair(sounds)));
 if(second.length)return step('ask',2,second);
 if(a.look==='auto')settle('look',tone[0]);
 if(a.sound==='auto')settle('sound',soundsFor(a.material,a.type)[0]);

 const routes=ideas(a);
 if(a.concept&&a.concept!=='auto'&&!(concepts[a.concept].goals.includes(a.goal)&&concepts[a.concept].materials.includes(a.material)))drop('concept');
 const card=id=>{const c=concepts[id];return {id,name:c.name[l],idea:c.line[l],opening:c.open[l],turn:c.middle[l],ending:c.end[l],continuity:c.carry[l]}};
 if(!a.concept)return step('choose',3,[question('concept',routes,l,k=>({label:concepts[k].name[l],description:concepts[k].line[l]}))],{assumed,ideas:routes.map(card),
  adapt:'Before showing these, rewrite each one with a concrete image from this subject. Keep the three genuinely different and keep the recommendation first. Use only facts and material the user really has.'});
 if(a.concept==='auto')settle('concept',routes[0]);
 return film(a,kept,l,assumed,card(a.concept));
}
function film(a,kept,l,assumed,idea){
 const type=types[a.type],look=looks[a.look],c=concepts[a.concept],target=a.target||targets[a.place];
 const total=a.seconds??type.seconds[['vertical','feed'].includes(a.place)?0:1];
 const last=type.beats.length-1;
 let at=0;
 const beats=type.beats.map((b,i)=>{
  const start=at,end=i===last?total:seconds(at+b.share*total);at=end;
  const picture=i===0?c.open[l]:i===type.turn?c.middle[l]:i===last?c.end[l]:null;
  // Hard cuts by default. The one visible transition belongs to the turn.
  let join='none';
  if(i===type.turn)join=c.join!=='none'?c.join:look.join;
  return {start,end,job:b.job[l],...(picture?{picture}:{}),shots:Math.max(1,Math.round((end-start)/look.pace)),transition:join,...(join!=='none'?{transitionDuration:c.join===look.join||c.join==='none'?look.joinSeconds:.45}:{})};
 });
 // A sound that builds up needs room before its moment, so an opening one lands on the first change.
 const sfx=a.sound==='silent'?[]:c.sfx.map(([kind,when])=>{
  const {peak,seconds:usual}=effects[kind],hit=when==='turn'?beats[type.turn].start:when==='end'?beats[last].start:peak?beats[1].start:0;
  const length=peak?Math.min(usual,hit/peak):usual;
  return {kind,hit,duration:seconds(Math.floor(length*100)/100),at:Math.max(0,seconds(hit-peak*length))};
 });
 const direction=treatment({
  subject:a.material==='screen'?'screen':{sell:'object',explain:'concept',story:'human',feel:'concept'}[a.goal],
  source:{footage:'real',screen:'screen',stills:'graphics',none:'graphics'}[a.material],
  light:look.light,camera:look.camera,grade:look.grade,motion:look.motion,titleFont:look.font,captionFont:look.body,...look.colors,
  rhythm:{voice:'speech',original:'beat',live:'action',silent:'action'}[a.sound],sound:a.sound,captions:a.sound==='voice'?'on':'off'});
 const proof=Math.min(6,total);
 const pt=l==='pt';
 const summary=pt
  ?`${type.name.pt}, ${total} segundos. Tema: ${a.subject}. Ideia: ${idea.name}. ${idea.idea} Ambiente: ${look.name.pt.toLowerCase()}.`
  :`${type.name.en}, ${total} seconds. Subject: ${a.subject}. Idea: ${idea.name}. ${idea.idea} Feeling: ${look.name.en.toLowerCase()}.`;
 const need={footage:pt?'As gravações originais, com som.':'The original recordings, with sound.',screen:pt?'Endereço ou gravação do ecrã com dados de demonstração.':'An address or screen recording with safe demo data.',stills:pt?'As imagens no maior tamanho possível, o logo ou o áudio.':'The images at full size, the logo or the audio.',none:pt?'Nada obrigatório. Cores e logo da marca, se existirem.':'Nothing required. Brand colours and logo if they exist.'}[a.material];
 const route={footage:['nooncut start --open','nooncut guide inbox'],screen:['nooncut guide showcase','nooncut guide direction-film'],stills:['nooncut start --open','nooncut guide movement'],none:['nooncut guide direction-film','nooncut guide movement']}[a.material];
 const choice=(id,en,pte,den,dpt)=>({id,label:pt?pte:en,description:pt?dpt:den});
 return {stage:'ready',answers:kept,decisions:a,assumed,summary,target,seconds:total,
  idea,type:{id:a.type,name:type.name[l],avoid:type.avoid[l]},look:{id:a.look,name:look.name[l],picture:look.picture[l],colors:look.colors,fonts:[look.font,look.body]},
  beats,sfx,sfxRule:'First the real sound: write what is seen in each beat and run nooncut sounds match PROJECT FILE. Every sound needs its source on screen. The effects here are only for movement without a real sound. Create each with nooncut sfx KIND --duration SECONDS and place it at "at". If the picture changes, use the new moment minus the peakAt it returned. Delete any effect the picture does not need.',
  direction,needs:[need],brand:'An approved brand kit, font or colour always replaces the suggested look.',
  proof:{seconds:proof,from:Math.max(0,seconds(Math.min(total-proof,beats[type.turn].start-proof/2))),rule:'Build only this passage first, at the final size and with sound. It contains the turn, which is the hardest moment.'},
  questions:[{id:'next',header:words.header.next[l],question:words.ask.next[l],multiSelect:false,options:[
   {...choice('proof','Make the test','Fazer o teste','Build the key seconds and show me','Criar os segundos decisivos e mostrar-me'),recommended:true},
   choice('idea','Another idea','Outra ideia','Keep the answers, change the concept','Manter as respostas e mudar o conceito'),
   choice('look','Another feeling','Outro ambiente','Keep the idea, change light, colour and pace','Manter a ideia e mudar luz, cor e ritmo')]}],
  how,guides:['craft','concept','transitions','effects',...(a.sound==='silent'?[]:['soundscape'])],next:route,approval:'This is a proposal. It approves no cut, storyboard or spend.'};
}
/** Plain text for a web chat or the brief field of the desktop app. */
export function briefText(plan,lang='en'){
 check(plan?.stage==='ready','Finish the questions first.');
 const pt=locale(lang)==='pt',join=x=>x.transition!=='none'?' · '+x.transition+' '+x.transitionDuration+' s':'';
 return [plan.summary,
  (pt?'Continuidade: ':'Continuity: ')+plan.idea.continuity+'.',
  (pt?'Imagem: ':'Picture: ')+plan.look.picture,
  (pt?'Sequência':'Sequence')+'\n'+plan.beats.map(b=>`${b.start}–${b.end} s · ${b.job}${b.picture?' · '+b.picture:''}${join(b)}`).join('\n'),
  ...(plan.sfx.length?[(pt?'Efeitos sonoros: ':'Sound effects: ')+plan.sfx.map(s=>s.kind+' @ '+s.hit+' s').join(', ')+'.']:[]),
  pt?'Enquadramento: usar o quadro inteiro. Nada de texto de um lado e imagem do outro. A palavra faz parte da imagem, a escala muda e uma coisa transforma-se na seguinte.':'Framing: use the whole frame. No text on one side and image on the other. The word is part of the picture, the scale changes and one thing turns into the next.',
  (pt?'Evitar: ':'Avoid: ')+plan.type.avoid+'.',
  pt?`Começa por um teste de ${plan.proof.seconds} segundos a partir dos ${plan.proof.from} s no projeto do Nooncut, para eu o ver na timeline, e pergunta-me o que manter e o que mudar. Continua sempre no mesmo projeto e exporta só quando eu pedir.`:`Start with a ${plan.proof.seconds}-second test from ${plan.proof.from} s in the Nooncut project, so I can play it in the timeline, and ask me what to keep and what to change. Keep working in that same project and export only when I ask.`
 ].join('\n\n');
}
/** The same interview for a person at a terminal. Numbers, free text for the subject, Enter for the suggestion. */
export async function terminal(given={},lang='en'){
 const l=locale(lang),pt=l==='pt',io=readline.createInterface({input:process.stdin,output:process.stdout});
 let answers={...given},result=interview(answers,l);
 try{
  while(result.stage!=='ready'){
   if(result.open){
    answers.subject=(await io.question('\n'+result.open.question+'\n> ')).trim().slice(0,300);
    if(!answers.subject)continue;
   }
   for(const q of result.questions){
    console.log('\n'+q.question);
    q.options.forEach((o,i)=>console.log('  '+(i+1)+'  '+o.label+' · '+o.description+(o.recommended?(pt?' (sugestão)':' (suggested)'):'')));
    for(;;){
     const reply=(await io.question(pt?'Número, ou Enter para eu decidir: ':'Number, or Enter to let Nooncut decide: ')).trim(),n=Number(reply);
     if(!reply){answers[q.id]='auto';break}
     if(Number.isInteger(n)&&q.options[n-1]){answers[q.id]=q.options[n-1].id;break}
    }
   }
   result=interview(answers,l);answers={...result.answers};
  }
 }finally{io.close()}
 return '\n'+briefText(result,l)+'\n\n'+(pt?'Cola este texto na tua IA ou no campo do pedido em: nooncut start --open':'Paste this into your AI or the request field in: nooncut start --open');
}
