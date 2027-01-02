import {library} from './type.mjs';
function profile(id,name,swatches,pairs,label,title,line,direction,sound,verify){
 const [paper,ink,accent,secondary]=swatches.split(' ').map(v=>'#'+v);
 return {id,name,direction,sound,verify,paper,ink,accent,secondary,pairs:pairs.map(([a,b])=>[library[a].family,library[b].family]),sample:{label,title,line}};
}
// These fictional examples are for auditioning a look. They are never added to a person's recording.
export const audiences=[
 profile('art','Artista','f3ecdc 132643 e85631 e3b353',[[0,1],[6,13],[19,5]],
 'XILOGRAVURA   /   PROVA 03','A tinta\nque sobrou','Ontem deixei tinta no rolo. Hoje ainda deu para uma prova.',
 'Abre com um detalhe da matéria. Segue um gesto completo e deixa ver a obra inteira à escala.',
 'Grava o rolo, o papel e o silêncio da oficina. Dá tempo ao último plano.',
 'Confirma autoria, técnica, título, créditos e as cores da peça.'),
 profile('music','Músico','241d34 f8edd8 d6fa50 9e72ed',[[2,3],[14,7],[17,1]],
 'LADO B   /   TOMA 04','FICOU\nNA FITA','Esqueci-me de parar a gravação. É daí que vem o riso no fim.',
 'Abre no gesto que dá origem ao som. Alterna instrumento e rosto. Guarda um plano longo para a frase inteira.',
 'Trabalha sobre a faixa entregue. Marca entradas de voz e mudanças de frase à escuta. Preserva respirações.',
 'Regista autorização da faixa, dos intérpretes e das imagens. Confere a sincronia nos ataques.'),
 profile('marketing','Marketing','ffedc9 471c18 e67831 f5b62b',[[4,5],[15,16],[18,9]],
 'PADARIA   /   FORNADA DA TARDE','Às quatro\nsai a broa.','Guardo uma para ti? Liga até às três.',
 'Mostra o produto em uso logo na abertura. Se houver oferta, mostra as condições na mesma cena.',
 'Deixa ouvir a crosta a partir. Reserva espaço na mistura para a chamada final.',
 'Confirma horas, stock, preço, condições e destino. Escolhe uma única ação.'),
 profile('company','Empresa','eeeede 123566 729eca d2a25b',[[6,7],[19,1],[8,13]],
 'AZULEJARIA   /   OFICINA','Do barro\nao azul','O azul só aparece quando abrimos o forno pela segunda vez.',
 'Segue uma peça de mão em mão. Identifica quem executa a operação e mostra como verifica o resultado.',
 'Liga os planos pelo som da oficina. Usa uma explicação curta da pessoa que fez a peça.',
 'Valida o processo com a equipa. Retira nomes de clientes e documentos do enquadramento.'),
 profile('founder','Solo founder','131b20 f4f2ed 76e1bc 5488ff',[[8,9],[16,3],[2,5]],
 'NOONCUT   /   EDIÇÃO','Corta o vídeo\npelo texto.','Apaga uma palavra na transcrição e ouve o corte.',
 'Começa no resultado. Demonstra o percurso real, desde a primeira ação até à confirmação visível. Fecha no próximo passo.',
 'Encaixa o verbo no gesto. Deixa ouvir o antes e o depois à mesma intensidade.',
 'Grava a aplicação com dados de teste. Compara a ação e a confirmação no vídeo final. O cartaz só serve de abertura.'),
 profile('daily','Quotidiano','fae1d7 193d36 eb7859 f7b2a2',[[10,11],[18,5],[0,16]],
 'DIÁRIO   /   TERÇA-FEIRA','Hoje fui\na pé.','Ia comprar pão e voltei com dois livros.',
 'Procura o desvio do plano do dia. Abre com uma observação na voz da pessoa e volta ao detalhe no fim.',
 'Mantém hesitações com intenção e um pouco do som da rua entre as frases.',
 'Protege moradas, rotinas e rostos de terceiros. Não inventes uma experiência pessoal.'),
 profile('expert','Especialista','16223a e7f0f6 ff8b46 263958',[[14,16],[17,7],[3,13]],
 'FOTOGRAFIA   /   DISTÂNCIA FOCAL','A mesma rua,\noutra lente.','Fotografei da mesma janela com uma 35 mm e uma 85 mm.',
 'Mostra as duas imagens nas mesmas condições. Muda uma variável e nomeia-a quando a diferença se torna visível.',
 'Alterna explicação curta e tempo de observação. Evita efeitos por cima de palavras técnicas.',
 'Identifica as unidades, as condições e o limite da comparação. Mostra o caso em que a dica falha.'),
 profile('health','Saúde','e1f3ee 083f42 9bd9aa 419a8d',[[12,13],[16,13],[19,5]],
 'PREPARAR A VISITA','Antes da\nconsulta','Que pergunta quer mesmo fazer? Anote-a para levar consigo.',
 'Apresenta uma pergunta de cada vez. Usa linguagem corrente e dá tempo para reler. Termina com um passo claro.',
 'Privilegia dicção e pausas. Mantém as legendas legíveis sem depender da cor. Evita sons de alarme.',
 'Usa dados fictícios. Confirma fonte, atualidade e revisão clínica quando aplicável. Não prometas resultados.')
];
export function audience(id){
 const item=audiences.find(a=>a.id===id);
 if(!item)throw Error('Perfil desconhecido. Consulta nooncut profiles.');
 return item;
}
export function look(id,variation=1){
 const {paper,ink,accent,pairs}=audience(id);
 if(!/^[123]$/.test(String(variation)))throw Error('Escolhe a combinação 1, 2 ou 3.');
 const [titleFont,captionFont]=pairs[+variation-1];
 return {paper,ink,accent,titleFont,captionFont};
}
