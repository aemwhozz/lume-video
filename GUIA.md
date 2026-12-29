# Lume Video · Guia de montagem

Instala o motor uma vez por utilizador. Podes começar em qualquer projeto. O agente faz a interpretação do pedido e a direção criativa. O Lume transcreve, calcula uma primeira montagem reversível e executa o plano. Não há um modelo de conversa dentro do leitor.

## Experimentar

No Windows com o pacote ZIP, abre **Abrir.cmd** e escolhe uma gravação ou o ficheiro project.json de uma montagem. Também podes arrastar um vídeo para cima do atalho. O Lume cria uma pasta videos junto da gravação, preserva o ficheiro original, cria uma cópia de trabalho e abre o navegador. Mantém a janela de terminal aberta. Fecha-a para parar o leitor.

Em sessões novas, usa **$lume-video** no Codex, **/lume-video** no Claude Code ou menciona **lume-video** no Gemini CLI. Com um agente local sem descoberta automática, pede-lhe que leia o ficheiro lume-video/SKILL.md e corra lume.cmd doctor. Um serviço remoto sem acesso a este computador precisa da sua própria instalação ou de uma ponte autorizada.

### Pedido de exemplo

> Usa o Lume Video para editar entrevista.mp4. Conserva o início e a última toma completa. Segue o manual na pasta Marca e o ritmo de exemplo.mp4. Quando mencionar a câmara, mostra a demonstração em macro.mp4. Dá uma aproximação discreta à conclusão. Usa legendas curtas em português. Quero rever os cortes duvidosos e o storyboard antes da animação. Na entrega quero MP4 e master ProRes.

Especifica a pasta de destino, se preferires. Se tiveres vários vídeos, usa uma pasta para cada montagem. Cada projeto aceita uma gravação principal com som e vários planos de apoio. Para uma edição multicâmara, prepara primeiro uma faixa principal sincronizada.

## Escolher a direção e rever o texto

Abre um estudo para artista, músico, marketing, empresa, solo founder, criador de quotidiano, especialista ou profissional de saúde. A página funciona offline. Permite alterar o texto, o destino, a paleta e a tipografia e guardar um PNG ou um plano JSON. Os exemplos são aberturas ilustradas sem som. O filme completo usa as imagens, as provas e o som do projeto.

```sh
lume profiles
lume studio Estudos --profile art --target instagram-reels
lume fonts
lume copy guiao.json --profile health
lume guide audiences
```

Abre `Estudos/index.html`. Para trabalhar sobre uma gravação usa, por exemplo, `lume init Filme toma.mp4 --profile music --variation 2`. O perfil sugere direção, som, verificações e três pares tipográficos. Podes trocar cada fonte no editor. Um estilo explícito tem prioridade. As 20 famílias incluídas vêm do [Google Fonts](https://github.com/google/fonts) e são distribuídas com os avisos individuais da [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). Consulta o manifesto e a origem de cada ficheiro com `lume fonts`.

A revisão reconhece padrões em português e inglês. Para testar uma frase, guarda `{"text":"A fornada sai às quatro."}` em `guiao.json`. Em planos completos revê também as camadas por destino. Os avisos `revise` impedem aprovar o storyboard da gravação ou renderizar o plano. Os avisos `review` pedem confirmação humana. Confere sempre voz, contexto, fontes e factos. O revisor não determina autoria nem muda a transcrição. No MCP consulta `lume_profiles` e `lume_copy`.

## Criar movimento

O Atelier permite experimentar íris, dobras, persianas, uma passagem suave ou o cartaz original. Para ligar os planos usa uma forma que atravesse o corte, abre o vídeo dentro das letras ou acompanha uma ação da interface. Consulta os canais e os limites com `lume motion --json` ou com a ferramenta MCP `lume_motion`.

```sh
lume studio Estudos --profile art --treatment fold
lume motion Abertura lua.mp4 --title "ÓRBITA" --brand "Lume" --music som.wav
lume showcase Abertura Abertura/motion.json --capture
lume showcase Abertura Abertura/motion.json --target instagram-reels --preview
lume guide movement
```

O comando cria um estudo de 12 segundos com quatro segundos do vídeo. A opção `--offset` escolhe o início do excerto. A banda sonora é opcional e o excerto contribui apenas com imagem. O plano JSON fica ao lado das cópias. Ajusta-o à marca, à ação e à música. Para uma entrevista preserva o som direto na montagem principal. Revê os momentos de leitura, o movimento e as margens por destino antes de aprovar.

## Demonstrar uma app ou estudar uma referência

Pede ao agente que use a skill com o produto e o resultado que queres mostrar. A CLI cria os ficheiros na pasta desse filme. Basta uma pasta nova para uma demonstração de produto.

> Usa o Lume para mostrar como um cliente encontra e guarda uma encomenda. Abre com o resultado. Usa dados fictícios, mostra a interação real e confirma que ficou guardada. Segue o ritmo de referencia.mp4 e a nossa marca. Prepara voz portuguesa, uma versão para YouTube e outra para Reels. Mostra os storyboards antes de animar.

```sh
lume guide watch
lume watch lancamento referencia.mp4 --speech --lang pt --json
lume guide showcase
lume showcase lancamento --scan --url http://localhost:3000 --brief "Encontrar e guardar uma encomenda"
lume showcase lancamento lancamento/plano.json --target instagram-reels --dry-run
lume showcase lancamento lancamento/plano.json --capture
lume showcase lancamento lancamento/plano.json --target instagram-reels --preview
lume showcase lancamento lancamento/plano.json --target instagram-reels --render --approved REVISAO
```

O agente transforma o inventário e o esboço em `plano.json`, com seletores, ações, provas do resultado, narração e câmara. Também pode usar imagens ou gravações da aplicação. A locução e a música são ficheiros autorizados fornecidos à montagem. A geração é opcional, gerida pelo agente com o serviço escolhido. A captura usa um navegador isolado. Os passos são encenados no tempo da montagem. Para movimentos contínuos precisos, usa uma gravação da aplicação.

Revê o HTML de cada destino, substitui REVISAO pelo identificador que aprovaste e abre `review.html` para ver o vídeo e guardar notas. O Lume cria o MP4, a capa, as legendas SRT, a proposta de publicação e um relatório. Mantém os dados de clientes e as capturas fora do controlo de versões. Nunca publiques sem autorização.

Para analisar um vídeo num leitor público, usa `lume watch lancamento "URL" --allow-web`. Esta via requer um leitor visível e pesquisável. Uma página que exija sessão ou não exponha o vídeo pode falhar. Um ficheiro local autorizado permite medir o ritmo e transcrever. Existe também uma via opcional para YouTube público pelo Gemini. Consulta `lume guide watch` antes de autorizar custos. Por MCP, `lume_watch` analisa apenas vídeos locais na pasta references.

### Direção visual e comparação A/B

Em `lume guide direction-film` encontras as opções de composição. Escolhe `cinema`, `editorial` ou `impact` no campo `direction` do plano e personaliza cada cena com camadas. Podes mostrar a ação e a consequência em simultâneo, sincronizar duas gravações, animar um comparativo de cor e mudar a composição por destino. Revê os instantes de interação e a folha de cortes `joins.jpg`. Os avisos automáticos ajudam a localizar problemas de leitura e enquadramento.

Para comparar duas montagens equivalentes, executa `lume compare pasta filme1.mp4 filme2.mp4`. O leitor local alterna duas versões em H.264 no mesmo instante, oculta os nomes até à revelação e guarda os votos num JSON quando o pedires. O relatório verifica se os dados da primeira pista de áudio são iguais. A preferência é decidida por quem vê os filmes.

## Rever com o rato e o teclado

1. Em **Corte**, usa espaço para ouvir, clica numa palavra para retirar ou restaurar e no tempo para abrir o original. Arrasta as extremidades dos planos ou usa Dividir. Ctrl+Z desfaz e Ctrl+S guarda. A régua e a onda seguem o original. O relógio da montagem desconta o material removido. Confere o som de todas as junções no MP4. A pré-visualização interativa pode saltar entre excertos com alguma latência.
2. Em **Storyboard**, ajusta cada título, rótulo, cor, movimento, efeito e plano de apoio. Guarda para atualizar as imagens. As miniaturas são propostas estáticas. Os ficheiros em falta bloqueiam a aprovação do storyboard. Um pedido escrito na descrição comunica a intenção ao agente. Os parâmetros escolhidos determinam a renderização.
3. Em **Revisão**, escolhe HyperFrames ou Remotion e decide se precisas do master. Uma alteração de corte invalida as aprovações dependentes. As notas ficam ligadas ao tempo da gravação. Revê o resultado, aprova a versão final e exporta. O botão Exportar escreve ficheiros locais e nunca publica.

## Linha de comandos

Os exemplos usam PowerShell e a pasta do vídeo em $P. Se lume.cmd não estiver no PATH, substitui-o por `node "$HOME\AppData\Local\LumeVideo\app\lume.mjs"`. Cada comando status devolve a revisão para o passo seguinte. N deve ser substituído pelo número atual. Evita edições simultâneas da mesma montagem.

```powershell
$P = 'D:\Cliente\videos\episodio-01'
lume.cmd doctor
lume.cmd init $P 'D:\Cliente\take.mp4' --lang pt --fps 30 --size 1920x1080 --brief 'Uma entrevista com planos de demonstração'
lume.cmd status $P
lume.cmd rough $P
lume.cmd serve $P --open
```

A opção --model turbo privilegia precisão e --model base privilegia tempo. O Turbo é predefinido quando instalado. Sem --lang, o modelo tenta identificar a língua. Usa --hook "texto", --reference caminho, --silent ou --words ficheiro.json com uma lista de objetos text/start/end em segundos. Para orientação vertical usa --size 1080x1920. Tamanhos pares de 240 a 4096 por eixo e 24, 25, 30, 50 ou 60 fps. O enquadramento principal mantém a proporção com margens. O B-roll ocupa o quadro por recorte centrado e mantém o áudio da fala. Para planos falados, confirma que o rosto fica bem enquadrado.

### Plano editorial

Guarda um ficheiro plano.json com a revisão obtida em status. Copia o ID do storyboard ou uma âncora textual única. Não uses os IDs do exemplo sem os confirmar.

```json
{
  "revision": 1,
  "brief": "Mostrar o ajuste da lente no momento da explicação",
  "beats": [
    {"id":"b00001","title":"Ótica","label":"01","motion":"subir"},
    {"anchor":"lente","asset":"macro.mp4","offset":1.2,"effect":"aproximar","visual":"Mostrar a roda de foco","captions":true}
  ]
}
```

```powershell
lume.cmd plan $P .\plano.json
lume.cmd status $P
lume.cmd approve $P cut --revision N
lume.cmd approve $P board --revision N
lume.cmd render $P --engine hyperframes --master
lume.cmd approve $P final --revision N
lume.cmd export $P
```

Cada aprovação corresponde a uma decisão humana explícita. Se mudares um título, só o plano afetado precisa de nova renderização. A junção final e a verificação percorrem sempre o filme inteiro. Para outra versão usa plan, ou edit com um JSON que contenha revision e a lista clips completa. Para recuperar uma versão, usa `lume.cmd restore $P 2 --revision N`. Não alteres a transcrição original para corrigir palavras. Inclui corrections no plano, por exemplo `{"w00001":"Olá"}`.

### Identidade, referências e estilos

```powershell
lume.cmd brand $P 'D:\Cliente\Marca' --logo 'logos/principal.png' --font 'fontes/Titulo.woff2'
lume.cmd brand-preview $P
lume.cmd apply-brand $P --revision N
lume.cmd save-style $P 'Documental'
lume.cmd use-style $P 'Documental' --revision N
```

Logo e fonte são opcionais. Escolhe uma variante raster autorizada e uma fonte com permissão de incorporação. A prova usa uma fonte incorporada para títulos e legendas ou famílias do sistema distintas. A análise local lê PDF com texto, JSON, CSS, Markdown, SVG como texto, imagens, fontes e amostras dos primeiros 90 s de vídeos de referência. O agente também pode ler um site público indicado com Firecrawl e guardar o resultado em branding.json.

Cria brand.json no kit para declarar ink, paper, accent em #RRGGBB e, opcionalmente, titleFont e captionFont. Consulta edit/brand-evidence.json. As paletas de imagens são estimativas. Ajusta edit/brand-candidate.json e atualiza a prova edit/brand-preview.html com brand-preview. Confirma-a antes de aplicar. Valida separadamente a área livre do logo, dimensões, licenças, cores no formato de destino e fontes personalizadas. Um estilo partilhado guarda as definições comuns e exclui o logo, ficheiros de fontes, frases, imagens e notas.

### Música e ritmo

```powershell
lume.cmd music $P 'D:\Cliente\musica.wav' --gain=-16 --offset 0 --revision N
lume.cmd align $P --revision N
```

Usa ficheiros teus ou autorizados. Para criar música original, pede ao agente a integração Sound quando disponível. O analisador local mede BPM e batidas. A opção --bpm fixa uma grelha manual. Confirma o tempo forte e escuta o resultado. O editor marca as batidas, o alinhamento ajusta margens próximas sem cortar palavras conhecidas. O misturador reduz a música durante a fala, aplica entradas e saídas suaves e limita o pico. Uma faixa curta termina sem repetição automática. Para retirar música, usa edit com score igual a null e a revisão atual.

### Avatar opcional

Pede ao agente que prepare um avatar pessoal com imagem e voz autorizadas. A primeira instrução é uma prévia local. A alternativa de importação aceita o resultado de Higgsfield, MuseTalk, SadTalker ou outro gerador.

```powershell
lume.cmd avatar $P retrato.png voz.wav
lume.cmd avatar $P --import apresentador.mp4
```

A ligação externa implementada usa fal e Kling Avatar v2 Pro. Requer FAL_KEY no ambiente, ficheiros até 10 MB cada e a autorização explícita para a pessoa, envio e custo. Após aprovação, o agente pode repetir o comando de prévia acrescentando --submit ID --paid --consent, depois consultar com `lume.cmd avatar $P --job ID`. A prévia não envia nada. Se a resposta se perder, consulta o fornecedor antes de qualquer nova tentativa. A receção guarda o MP4 em B-roll. Para conservar a voz própria do avatar, inicia uma montagem com ele como gravação principal. Não incluí credenciais nem modelos faciais no instalador.

## Controlo por texto e MCP

Pede ao agente uma alteração concreta. Por exemplo, «quando digo lente, mostra o detalhe do produto, ilumina ligeiramente esse plano e limpa a voz. Preserva a primeira frase». O agente consulta a gravação e traduz o pedido para comandos. Para explorar, usa `lume capabilities`, `lume guide` e `lume guide operations`. Os guias internos para os agentes estão em inglês. A conversa pode decorrer em português.

- `lume inspect PASTA --query lente --include-words` procura planos e palavras. Usa o identificador exato quando a fala se repete.
- `lume hooks PASTA` procura excertos reais com perguntas, contrastes, demonstrações ou números. São sugestões a ouvir em contexto.
- `lume frame PASTA --asset macro.mp4 --at 0.8` examina B-roll. Para a gravação usa `--stage source --at 0.8`. Para uma composição estática usa `--beat ID --target instagram-reels`.
- `lume apply PASTA pedido.json --dry-run --json` simula cortes, divisões, correções, notas, estilo, cor, títulos e voz. Usa o mesmo comando sem --dry-run para guardar o lote. A revisão atual é obrigatória. Podes fornecer o JSON pela entrada padrão usando um hífen como nome de ficheiro.
- `lume audit PASTA --stage review` mede LUFS, pico real, diferença de duração e luminância média por amostra. Indica momentos a inspecionar. O resultado não avalia por si só a intenção, o sentido da fala ou o sincronismo labial.
- `lume connect PASTA` imprime o bloco mcpServers. Para clientes que pedem campos separados, usa o executável e os argumentos indicados. O comando que o cliente lança é `lume mcp PASTA`. Acrescenta --write apenas quando o agente deve guardar mudanças ou renderizar. O cliente tem de chamar lume_preview e devolver o changeToken com o mesmo lote a lume_apply. O servidor não inclui comandos de aprovação, publicação, instalação, execução arbitrária ou envio a fornecedores.

A opção --json para comandos de dados devolve ok e data ou ok e error com code, message e hint. Um erro termina com código diferente de zero. Em caso de STALE_REVISION, volta a consultar o projeto. A interface de linha de comandos funciona sem instalar MCP.

## Redes sociais

Inicia a composição principal com `lume init PASTA take.mp4 --target instagram-reels`. Consulta `lume formats` para escolher outro destino. No storyboard, posiciona o título e escolhe o ponto de foco no original em coordenadas de 0 a 1. Se a imagem perder o assunto, coloca um plano adequado em B-roll e seleciona-o. Preserva a faixa de voz. Um plano com o texto já embutido precisa de ser reconstruído para reposicionar as palavras.

Em **Revisão → Compor para redes**, depois da aprovação final, escolhe o destino e o plano. Usa **Ver guias**, edita, guarda e inspeciona a imagem estática. O motor conserva a montagem e regista decisões por destino em edit/social.json. Os ficheiros de uma nova exportação ficam numa pasta própria. A verificação de margens usa uma composição estática com espaço para o movimento. Revê em separado o movimento real, o conteúdo da filmagem e as diferenças entre motores.

```sh
lume social-plan PASTA
lume social-plan PASTA ficheiro.json
lume social PASTA --targets instagram-reels,instagram-stories --dry-run
lume social PASTA --targets instagram-reels,instagram-stories
lume check-update
lume update
```

O plano pode ter regras comuns em layouts e exceções em targets. O comando com ficheiro substitui o plano social completo. Conserva as entradas anteriores que queiras manter. Exemplo para um plano de abertura em Reels e uma variação nos Stories.

```json
{"layouts":{"reels":{"b00001":{"asset":"retrato.mp4","placement":"top","focus":[0.55,0.45]}}},"targets":{"instagram-stories":{"b00001":{"asset":"story.mp4","title":"A primeira toma"}}}}
```

Cada versão inclui MP4, capa e guia de margens. Os projetos incluem SRT e o lote traz manifest.json com dimensões, sincronismo e motivos de exclusão. O perfil Stories usa 60 segundos por peça, Shorts 180 segundos e X 140 segundos e 512 MB. Para vídeos maiores prepara um corte próprio. Confirma a prévia final no destino, especialmente em anúncios. A publicação fica a teu cargo.

## Pastas e cópias

```text
Projeto/videos/episodio-01/
  project.json
  raw/          cópia verificada da gravação
  references/   exemplos, música e elementos de identidade
  B-roll/       planos e imagens de apoio
  edit/         transcrição, onda, sugestões, cortes, storyboard e notas
  history/      revisões anteriores da montagem
  cache/        cópia leve, miniaturas e planos reutilizáveis
  exports/      rough, review e final com SRT e relatório técnico
```

O instalador para Windows x64 usa Node 22.19 ou superior, npm, Python 3.12, Chrome ou Edge. Instalar.cmd prepara o motor, modelos e skills por utilizador. É necessária rede para a instalação. A pasta do motor é %USERPROFILE%\AppData\Local\LumeVideo. Os agentes partilham um único motor. O modo `node install.mjs --lite` omite a transferência do Turbo. As versões npm e Python estão fixadas. O pacote de código não inclui binários nem pesos. Revê as condições do Remotion para o teu uso antes de o escolher.

## Limites

A transcrição pode errar nomes ou palavras. Os cortes são sugestões, especialmente em gravações com ruído, música ou várias vozes. Os efeitos integrados são aproximação, afastamento, contraste, monocromia e grafismos paramétricos. Para efeitos à medida, usa composições próprias e importa o plano resultante. A verificação de sincronização compara fotogramas, amostras, duração e descodificação. Não substitui escuta nem verificação de sincronismo labial. O modelo de entrega é SDR. Um master ProRes ocupa muito espaço e não recupera detalhe ausente na fonte.
