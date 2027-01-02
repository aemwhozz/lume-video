<p align="center">
  <a href="https://nooncut.eu/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/promo.jpg"><img src="docs/films/promo.gif" width="100%" alt="Um pedido escrito transforma-se num sol. Os clips passam pelo cursor, duas palavras de enchimento são cortadas, um pôr do sol muda de cor e o filme acaba no logótipo do Nooncut."></picture></a><br>
  <a href="https://nooncut.eu/"><strong>Ver o filme com som</strong></a> &nbsp; · &nbsp; 68 s, montado no Nooncut, em inglês &nbsp; · &nbsp; <a href="examples/promo.mjs">Ver como foi feito</a>
</p>

[English](README.md) · [Instalar](#instalar-a-skill-a-cli-e-o-editor) · [Galeria](docs/GALLERY.md) · [Contribuir](CONTRIBUTING.md) · [Atualizar](#atualizar)

# Nooncut

Monta uma gravação a partir da fala e de um pedido criativo. Revê os cortes, dirige o storyboard e exporta versões próprias para cada rede. O editor funciona no navegador local. A CLI e a skill partilham o mesmo motor em todos os projetos.

<p align="center">
<a href="docs/GALLERY.md#model-01"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/model-01.jpg"><img src="docs/films/model-01.gif" alt="Close-up of a brushed metal audio player as the dial turns and the sound meter responds." width="16%"></picture></a>
<a href="docs/GALLERY.md#vira"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/vira.jpg"><img src="docs/films/vira.gif" alt="Four letters change scale, split into lines and turn into a rotating record sleeve." width="28.5%"></picture></a>
<a href="docs/GALLERY.md#orbita"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/orbita.jpg"><img src="docs/films/orbita.gif" alt="A copper ribbon folds around two points of light against a dark sky." width="50.7%"></picture></a>
</p>

[Ver onze filmes](https://nooncut.eu/) · [Galeria para ver offline](https://github.com/aemwhozz/nooncut/releases/download/v2.6.1/nooncut-films.zip) · [Descarregar o editor](https://github.com/aemwhozz/nooncut/releases/latest/download/nooncut.zip)

## Um filme, uma Timeline ao vivo

<p align="center">
  <img src="docs/timeline.jpg" width="100%" alt="A Timeline do Nooncut com um filme de 23 planos. Vê-se uma coruja, o som dela está selecionado e o painel diz o que o causa.">
</p>

- **Vê o filme sem exportar.** O Nooncut abre na Timeline, com os planos, as transições, as legendas, a música e os sons no lugar. Os títulos e as legendas mostram aqui o texto, a posição e o tempo. A animação deles aparece no vídeo exportado.
- **Muda sempre o mesmo filme.** Pede uma alteração no momento que estás a ver e ela entra no mesmo projeto. `nooncut replace PROJETO NOVA_VERSAO.mp4` troca as imagens e mantém os cortes, as transições e os sons. O ficheiro de vídeo só é criado quando exportas.
- **Volta a qualquer versão.** O **Histórico** mostra o que mudou, quando, e se foste tu ou o agente. Podes recuperar qualquer versão, e Anular volta ao que tinhas.
- **Encontra todos os filmes num só sítio.** **Todos os filmes** mostra cada um com a imagem, a duração, o estado e o tamanho. Depois de exportar, o Nooncut limpa os ficheiros temporários de que já não precisa. Os originais, as exportações e o histórico ficam.
- **Dá a cada som uma causa na imagem.** `nooncut sounds match` parte do que se vê e encontra gravações que servem, ou escreve um pedido para um assistente que saiba gerar áudio. `nooncut sounds check` mostra a imagem no momento mais forte de cada som. Se algum não combinar, seleciona-o e carrega em **Não combina com a imagem**.

## O que podes pedir

<table>
<tr>
<td width="50%" valign="top" align="center"><a href="docs/GALLERY.md#passagens"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/passagens.jpg"><img src="docs/films/passagens.gif" width="100%" alt="Words as tall as the frame bend and break apart. A round picture in front shows a bell, a camera, a van, a knife and an owl in turn."></picture></a><br><strong>22 transições</strong><br><sub>«Mostra-me todas as transições num filme curto para eu escolher.»</sub></td>
<td width="50%" valign="top" align="center"><a href="docs/GALLERY.md#sons"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/sons.jpg"><img src="docs/films/sons.gif" width="100%" alt="The word knife is sliced in two, a shutter opens, a bell rings and a wave swallows its own name."></picture></a><br><strong>Som real</strong><br><sub>«Quero ver cada som. Usa gravações reais e deixa-as mexer nas letras.»</sub></td>
</tr>
<tr>
<td width="50%" valign="top" align="center"><a href="docs/GALLERY.md#metamorfose"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/metamorfose.jpg"><img src="docs/films/metamorfose.gif" width="270" alt="A sun becomes a lemon, a fish, a leaf and a moon while each word folds into the next across the whole frame."></picture></a><br><strong>Morfismos</strong><br><sub>«Transforma uma forma em cinco coisas. Usa o quadro inteiro e dá a cada uma o som que lhe pertence.»</sub></td>
<td width="50%" valign="top" align="center"><a href="docs/GALLERY.md#luz"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/luz.jpg"><img src="docs/films/luz.gif" width="200" alt="A band of daylight swells through the year with the hours written inside it, beside a tree that changes with the seasons, then closes into a flower."></picture></a><br><strong>Filmes com dados</strong><br><sub>«Transforma um ano de dados num filme vertical com uma imagem clara.»</sub></td>
</tr>
<tr>
<td colspan="2" align="center"><a href="docs/GALLERY.md#legendas"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/legendas.jpg"><img src="docs/films/legendas.gif" width="100%" alt="One sea from sunrise to moonlight in a single shot, with captions that change style along the way."></picture></a><br><strong>Quatro estilos de legenda</strong><br><sub>«Leva-me por um dia no mar, num só plano, e muda o estilo da legenda com a luz.»</sub></td>
</tr>
</table>

Os cinco foram desenhados com código e montados no Nooncut, num computador local. Os sons são [gravações reais](examples/sounds/SOURCES.md) em domínio público. [Ver com som](https://nooncut.eu/#metamorfose) ou [correr o script que os cria](examples/studies.mjs).

## Cortar um vídeo ou criar um GIF

1. Abre o Nooncut com `nooncut start --open` ou **Abrir.cmd**. Arrasta um vídeo para **Material**. Para pesquisar a fala, escolhe **Transcrever**.
2. Abre **Cortar · MP4 ou GIF** nesse vídeo. Marca o início e o fim em segundos, usa a posição do leitor, procura uma frase ou carrega em **Sugerir momentos**.
3. Revê o intervalo em **Ver corte**. Cria o MP4 com som ou o GIF animado sem som. O ficheiro fica também em `exports` no projeto.

```sh
nooncut moments video.mp4 --duration 4 --limit 3 --json
nooncut clip video.mp4 --from-frame 74 --to-frame 122 --output detalhe.mp4
nooncut gif detalhe.mp4 --width 480 --fps 20 --output detalhe.gif
```

O exemplo inclui os fotogramas 74 a 121, a contar do zero. Os destaques são sugestões calculadas a partir de alterações da imagem, ataques do som e frases disponíveis. Confirma o contexto. Para incluir grafismos e legendas, usa a versão renderizada como origem. [Guia de cortes](nooncut/references/moments.md).

## Editar com a tua IA

Abre **Abrir.cmd** ou usa `nooncut start --open`. Mantém o terminal aberto enquanto editas. Podes indicar uma pasta de projetos com `nooncut start "D:\Filmes" --open`. Por omissão o Nooncut guarda as cópias em Videos/Nooncut na tua conta.

1. Arrasta vídeos, fotos, gravações e música para **Material** em qualquer ordem. Podes dar um nome ao projeto antes de começar. Abre cada miniatura para rever a cópia local. Excluir retira o ficheiro da seleção e podes voltar a incluí-lo.
2. Indica o destino e o pedido aqui ou acrescenta-os na conversa. **Transcrever** analisa a fala localmente. Revê a opção de incluir excertos antes de copiar. **Ver pedido** mostra exatamente o texto que vais levar para o chat.
3. Escolhe **Agente local** se o teu agente pode ler a pasta e executar a CLI. Clica em **Copiar pedido para a IA** e cola na conversa. O agente verifica o material, reúne até três perguntas quando faltam decisões e cria uma versão que aparece em **Montagens**.
4. Para um **Chat na web**, copia o pedido sem nomes nem caminhos dos ficheiros. Se for útil, usa **Guardar prévias** e anexa as folhas que decidires partilhar. Cada vídeo tem até três amostras com tempos. Uma onda sonora não revela o que foi dito. Anexa excertos autorizados ou inclui a transcrição quando precisares de maior precisão.
5. Com o plano JSON devolvido pelo chat, escolhe **Colar plano da IA**, **Verificar plano** e **Criar montagem**. Se a seleção mudou, volta a copiar o pedido. Cada proposta cria uma versão própria. Em **Ver corte** confirma a sequência e o som. Com **Abrir editor**, revê o corte e o storyboard antes da animação e a versão final antes de exportar.

O Nooncut não envia ficheiros ao chat. O texto e os anexos que partilhares passam a ficar disponíveis para o serviço escolhido. O pedido local contém o caminho da pasta e os nomes. Usa dados fictícios ou anonimizados para testar projetos sensíveis. Consulta `nooncut guide inbox` para o formato dos planos.

### O resultado depende dos modelos que usas

O Nooncut é o editor. Corta, junta, legenda, mistura e exporta, e fá-lo da mesma forma com qualquer assistente. O resto vem dos modelos à volta:

- **O modelo que dirige a montagem** escolhe a ideia, os planos, o ritmo e o som. Um modelo mais forte, com um pedido claro e boas referências, costuma fazer um filme melhor.
- **O modelo que gera vídeo, imagem, voz ou música** define a qualidade desse material. O Nooncut pode contornar um plano fraco na montagem. Não consegue acrescentar detalhe nem movimento credível que o modelo não tenha criado.

O Nooncut não inclui um modelo de geração de vídeo. Usa as tuas filmagens ou o serviço de geração que preferires, na tua conta, e testa um plano curto antes de pagares um filme inteiro. Os cinco filmes acima não usaram nenhum modelo de geração de vídeo: um assistente escreveu o código que os desenha e o Nooncut montou o resultado.

## Começar com uma ideia ou rever uma prova

Escreve o que queres mostrar, mesmo sem ficheiros. Em **Direção e som** escolhe apenas as opções que já tens decididas. Por exemplo, «Quando a roda gira, a luz percorre o alumínio. Só no último plano vemos o leitor inteiro. Quero ouvir cada clique.» Usa **Ver pedido** e envia-o ao teu agente. Ele deve observar as referências, esclarecer até três decisões em conjunto e mostrar uma prova curta do momento mais difícil. Se alguma coisa falhar, indica o segundo, o que queres manter e o que deve mudar. Confirma a direção antes de fazer o resto.

Uma conversa só com texto pode preparar o guião e os planos. Um agente com acesso às ferramentas certas pode criar imagens, áudio, cenas 3D, animação e composições. Para a montagem, junta os ficheiros criados à seleção e copia o novo pedido. Uma referência visual orienta o trabalho. Não fornece a geometria oculta nem prova o funcionamento de um produto.

Em **Novo projeto → Direção e som → Guardar como modelo**, escolhe **Só neste projeto** ou **Marca**. A biblioteca de marca fica disponível nos outros projetos desta conta local. Não inclui o pedido, o nome do projeto, ficheiros, vozes, notas, contas, autorizações ou fornecedores. Em **Abrir modelo**, carrega as opções, revê e aplica. As fontes, as cores, a entrada de títulos, as legendas e o tratamento de cor passam para as próximas montagens. Uma indicação específica de um plano tem prioridade. A luz, a câmara e o som orientam o agente. As versões antigas continuam intactas.

### Ferramentas do agente

- **Send to agent**, na aplicação e no editor, entrega as tuas escolhas ao agente sem copiar e colar. O agente abre o Nooncut no início, espera com `nooncut wait` e mostra na aplicação o que está a fazer. Tudo fica no computador.
- `nooncut brief` guia quem ainda não tem uma direção. Faz no máximo três rondas de escolhas, propõe três ideias com uma recomendação e devolve um plano com ambiente, transições e sons. Na aplicação usa **Not sure what to make?**. Num agente, basta dizer que queres fazer um vídeo com o Nooncut.
- `nooncut tracks funk` indica onde há música gravada e livre de direitos, com ligações já filtradas e as regras das licenças. `nooncut music` põe a faixa por baixo do filme e `nooncut align` acerta os cortes com as batidas.
- `nooncut sounds ondas` procura nas 43 gravações reais que vêm com o Nooncut, em português ou inglês. `nooncut sounds add PROJETO sea-dawn` põe uma no projeto.
- `nooncut sounds match PROJETO momentos.json` parte do que se vê em cada momento e devolve gravações que servem, com um pedido pronto para um modelo que gere som. `nooncut sounds bring PROJETO ficheiro.mp3` prepara o som gerado ou gravado. `nooncut sounds check PROJETO` mostra a imagem no instante de cada som, para confirmar que combinam.
- `nooncut guide craft` é o mapa de tudo o que o Nooncut faz e a verificação que os agentes fazem antes de te mostrar um filme.
- `nooncut sfx whoosh --output som.wav` cria efeitos sonoros originais no computador. `nooncut sfx` lista os dez tipos. O valor `peakAt` indica onde cai o momento forte.
- `nooncut guide concept`, `look`, `transitions`, `effects` e `soundscape` explicam conceito, direção visual, transições e morfismos, efeitos e som.
- `nooncut guide creative` explica a prova, a revisão e a opção de guardar. `nooncut direct --json` lista as escolhas. O MCP oferece `nooncut_direct` para planear sem ler ficheiros.
- `nooncut direct PASTA --json` mostra a direção e a revisão. `nooncut direct PASTA escolhas.json --revision HASH --json` define as escolhas. Exemplo de ficheiro `{"subject":"object","source":"geometry","light":"strip","camera":"macro","sound":"original","rhythm":"beat"}`. Volta a ler a revisão após cada alteração.
- `nooncut template PASTA save "Estúdio" --scope brand --revision HASH` guarda um modelo. Troca `brand` por `project` para uso local ao projeto. Lista com `nooncut template PASTA list`. Para carregar, troca `save` por `load` e usa a revisão atual da direção. Numa montagem existente a direção orienta o agente. Para mudar o vídeo revê e aplica uma edição.
- `nooncut cues som.wav --start 0 --duration 10 --fps 30 --json` devolve 47 bandas por fotograma e possíveis ataques. Confirma os acentos ao ouvido. Aceita excertos até 60 segundos.
- `nooncut scene Estudo --music som.wav --title Nooncut` cria uma pasta nova com uma cena 3D de estudo, o leitor fictício Model 01. Omite `--music` para silêncio. Com o Nooncut instalado e WebGL 2, entra na pasta e executa `node render.mjs test` para imagens, `node render.mjs draft` para uma prova ou `node render.mjs master` para o MP4 vertical de dez segundos. Adapta geometria, câmara e luz em cada trabalho. Esta cena demonstra uma técnica.

### Serviços opcionais

`nooncut provider higgsfield --json` descreve o percurso sem contactar o serviço. A app permite pedir uma avaliação do Higgsfield ou de outro serviço ligado ao agente. Indica o fornecedor e o modelo que preferes no pedido. Confirma a conta e o conteúdo antes de partilhar qualquer informação. A geração é contratada pelo utilizador na sua conta e requer autorização própria para o custo apresentado.

Para estimar um vídeo só com texto, usa a [CLI oficial do Higgsfield](https://higgsfield.ai/blog/higgsfield-cli) autenticada. Consulta o catálogo e os parâmetros com `higgsfield model list` e `higgsfield model get MODELO`. Prepara um JSON com `model`, `prompt` numa linha e `duration` em segundos inteiros. `resolution` e `mode` são opcionais. Depois de autorizar o envio do texto, usa `nooncut provider higgsfield quote pedido.json --cli CAMINHO_ABSOLUTO_DA_CLI --allow-web --consent --json`. Fornece apenas o executável oficial verificado. Este comando consulta o preço. O agente pode fazer uma geração pela integração do fornecedor após confirmação do modelo, dados, conta e custo. Importa o resultado para o projeto. A seleção no Nooncut não faz pagamentos.

## Privacidade e permissões

Começa com `nooncut privacy --json`. A aplicação abre só neste computador. O modo inicial é **Chat na web**. O pedido inclui o teu texto, os identificadores e os tempos. Ao escolher **Agente local** partilhas também o caminho e os nomes dos ficheiros. As transcrições só entram quando as selecionas. Em ambos os casos lê o texto antes de o partilhar. A área de transferência e o serviço para onde colares conteúdo têm regras próprias.

No rodapé de Material, **Privacidade e sessão → Terminar sessão local** desliga esta aplicação e os editores abertos através dela. Guarda primeiro o trabalho. A cópia dos originais, o histórico, as transcrições, as prévias e as versões ficam no disco. Uma pasta sincronizada pode enviar cópias para outro serviço. O fecho não afeta terminais independentes, outros agentes nem material já partilhado.

| Comando | O que disponibiliza ao cliente MCP |
| --- | --- |
| `nooncut connect` | Catálogo sem acesso a projetos |
| `nooncut connect PASTA` | Identificadores e tempos, mais as escolhas de direção da coleção, sem fala, notas, nomes de modelos ou imagens |
| `nooncut connect PASTA --share-text` | Texto, nomes dos recursos, notas e transcrições da montagem |
| `nooncut connect PASTA --share-media` | Pré-visualizações, incluindo o que estiver visível nas imagens |
| `nooncut connect PASTA --write` | Criar ou alterar uma montagem. A escrita não autoriza o envio de imagens ou transcrições ao cliente |

Combina opções apenas quando fizer sentido. Para retirar permissões, desliga a sessão no cliente MCP e volta a ligar com as opções pretendidas. Um agente com acesso independente ao terminal ou ao disco pode ler mais do que o MCP permite. Para material confidencial limita também essas permissões no agente. A skill por si só não isola o computador.

## Escolher um assistente

Em **Editar com IA → Escolher assistente** podes copiar uma preferência mesmo antes de teres um projeto. Cola-a no chat ou guarda-a nas preferências do teu assistente, caso existam. Assim o agente sabe quando vale a pena sugerir o Nooncut. A conta continua sob o teu controlo.

- **[Dot da OpenAI](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot)**. Para trabalhar localmente, liga o computador a esse Dot na aplicação ChatGPT e autoriza a tarefa. Confirma que tem acesso à pasta.
- **[Claude Duet](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet)**. Usa **Descarregar skill leve** e [carrega o ZIP na tua conta Claude](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills). Ativa a skill. Para edição local, autoriza uma sessão do Claude Code com acesso ao projeto.
- **[Muse da Meta](https://www.meta.com/help/superintelligence/2797651547267109/)**. Usa **Chat na web**. Cola o pedido, acrescenta apenas as prévias que quiseres e traz o plano JSON para verificação. O Nooncut faz a montagem quando a confirmares. Se quiseres consultar atualizações, abre **Consultar versões no Muse**. Podes copiar um pedido para criar um [conector personalizado](https://www.meta.com/en-gb/help/superintelligence/1687253048996149/) de leitura. A consulta usa apenas a [versão pública no GitHub](https://docs.github.com/en/rest/releases/releases#get-the-latest-release). A disponibilidade depende da conta.
- **Outro agente**. O pedido em texto serve para chats sem acesso local. Um agente com terminal pode usar a CLI. Para clientes MCP, `nooncut connect` mostra a configuração de consulta sem projetos, `nooncut connect PASTA` limita a ligação a uma coleção ou montagem e `--write` permite criar alterações. Configura apenas o acesso que pretendes dar.

Em **Guia para o chat (.txt)** podes obter um único ficheiro com instruções e o formato dos planos. Anexa-o ao chat quando não puderes instalar uma skill. A preferência não leva informação de projetos. O pedido para o chat inclui o que escreveres, os identificadores e os tempos. Os excertos da fala são opcionais. Verifica o texto antes de o partilhar. A skill leve ajuda a planear. A execução depende da aplicação local. Consulta `nooncut discovery --json` e `nooncut guide assistants` para conhecer as opções instaladas.

## Continuar a montagem noutro editor

No editor, escolhe **Projeto editável**, seleciona o programa e carrega em **Criar projeto editável**. É possível continuar a trabalhar a partir de um rascunho. A exportação cria uma pasta nova em `exports` e conserva as aprovações e as versões anteriores.

| Destino | Ficheiro a abrir | O que transportar |
| --- | --- | --- |
| DaVinci Resolve | Nooncut.otioz em File › Import › Timeline | Arquivo com os ficheiros incluídos |
| Adobe Premiere Pro | Nooncut.xml em File › Import | Pasta completa com media |
| Final Cut Pro | Nooncut.fcpxml em File › Import › XML | Pasta completa com media |
| OpenTimelineIO | Nooncut.otio | Pasta completa com media |

Quando existir, leva também **Captions.srt** e importa-o no início da sequência. Para atualizar os caminhos ao mudar de computador, usa `nooncut relink PASTA` ou a opção de religar ficheiros no editor. Guarda o projeto no formato nativo desse programa depois de conferir as pistas.

O Nooncut cria planos em ProRes 422 HQ, preserva os cortes, mantém o B-roll numa pista acima da imagem principal e separa a música do som direto quando são fontes distintas. O áudio segue em WAV estéreo a 48 kHz e 24 bits. A duração coincide com a da renderização do Nooncut. As dissolvências entre planos simples são nativas e editáveis. Os varrimentos, os deslizes e as transições com B-roll ou grafismo seguem renderizados numa pista própria, por cima de um corte simples. As sobreposições mantêm a posição, o tamanho e a opacidade. As margens de zero a dois segundos permitem ajustar os cortes. Revê a imagem por baixo do B-roll e o material extra antes de partilhar. As notas ficam de fora por omissão.

Os títulos seguem como marcadores. Com o storyboard aprovado, podes incluir o grafismo com transparência. O texto nessa camada fica renderizado. Revê a cor, os movimentos de câmara, os níveis e a mistura dinâmica no destino. Em showcases já renderizados, cada cena mantém o grafismo incorporado e o som vem da mistura de revisão.

```sh
nooncut timeline Projeto --format resolve --dry-run --json
nooncut timeline Projeto --format premiere --handles 1
nooncut timeline Projeto --format finalcut --graphics
nooncut timeline Projeto --format all
nooncut guide timeline
```

A opção `all` inclui uma cópia adicional dos ficheiros no OTIOZ. Reserva espaço para os ficheiros de alta qualidade. A CLI também aceita a pasta de revisão de um showcase com report.json e review.mp4. Os agentes MCP com acesso de escrita podem usar `nooncut_timeline`.

## Idiomas e escrita

Indica a língua e a variante com `--lang pt-PT`, `--lang ar`, `--lang zh-Hant` ou outra etiqueta BCP 47. A deteção de fala é automática por omissão e depende do modelo instalado. Para fala em várias línguas ou sem reconhecimento automático, usa `--words` com texto e tempos em UTF-8. O editor conserva a escrita original. O idioma dos comandos e dos menus é independente do conteúdo do vídeo.

Ao instalar, o Nooncut verifica a integridade das fontes maiores, cerca de 76 MB adicionais na primeira instalação. A biblioteca local inclui 154 famílias de apoio com os respetivos avisos. O texto dos projetos fica no computador. Verifica a cobertura em `nooncut fonts texto.txt --lang ja --json` ou `nooncut_fonts` via MCP. Consulta `nooncut guide languages` antes de preparar uma entrega.

## Instalar a skill, a CLI e o editor

Windows x64 com Node.js 22.19+ e npm, Python 3.12 x64 com o lançador `py` e Chrome ou Edge. Abre um terminal e executa uma vez por computador e utilizador.

```sh
npx --yes --allow-remote=root --package=https://github.com/aemwhozz/nooncut/releases/latest/download/nooncut.tgz nooncut setup
```

Já usavas o **Lume Video**? É o mesmo editor, com outro nome. Os teus projetos e o comando `lume` continuam a funcionar.

O pacote vem de [GitHub Releases](https://github.com/aemwhozz/nooncut/releases/latest). Não precisas de conta npm, de sessão no GitHub ou de copiar código para cada projeto. No PowerShell, se os scripts estiverem bloqueados, usa `npx.cmd`. Podes também [descarregar o ZIP](https://github.com/aemwhozz/nooncut/releases/latest/download/nooncut.zip), extrair e abrir **Instalar.cmd**. Os ficheiros SHA256SUMS.txt permitem conferir os downloads.

A instalação inclui HyperFrames, Remotion, FFmpeg no Windows, Playwright, análise musical e faster-whisper. Conta com vários GB livres. Acrescenta `--lite` para omitir o modelo Turbo de 1,62 GB. Confirma as [condições do Remotion](https://www.remotion.dev/license) antes de o usar. Os serviços opcionais de avatar podem cobrar. A instalação não ativa nenhum serviço pago.

Linux x64 e macOS Apple Silicon têm instalação experimental. Requerem `python3.12` com venv, FFmpeg com libx264, ffprobe, curl, Chrome ou Chromium, Node e npm. O comando é o mesmo. Se necessário, acrescenta `~/.local/bin` ao PATH. O instalador apresenta o caminho completo para a CLI.

## Escolher a direção e rever o texto

Abre um estudo para artista, músico, marketing, empresa, solo founder, criador de quotidiano, especialista ou profissional de saúde. A página funciona offline. Permite alterar o texto, o destino, a paleta e a tipografia e guardar um PNG ou um plano JSON. Os exemplos são aberturas ilustradas sem som. O filme completo usa as imagens, as provas e o som do projeto.

```sh
nooncut profiles
nooncut studio Estudos --profile art --target instagram-reels
nooncut fonts
nooncut copy guiao.json --profile health
nooncut guide audiences
```

Abre `Estudos/index.html`. Para trabalhar sobre uma gravação usa, por exemplo, `nooncut init Filme toma.mp4 --profile music --variation 2`. O perfil sugere direção, som, verificações e três pares tipográficos. Podes trocar cada fonte no editor. Um estilo explícito tem prioridade. As 20 famílias incluídas vêm do [Google Fonts](https://github.com/google/fonts) e são distribuídas com os avisos individuais da [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). Consulta o manifesto e a origem de cada ficheiro com `nooncut fonts`.

A revisão reconhece padrões em português e inglês. Para testar uma frase, guarda `{"text":"A fornada sai às quatro."}` em `guiao.json`. Em planos completos revê também as camadas por destino. Os avisos `revise` impedem aprovar o storyboard da gravação ou renderizar o plano. Os avisos `review` pedem confirmação humana. Confere sempre voz, contexto, fontes e factos. O revisor não determina autoria nem muda a transcrição. No MCP consulta `nooncut_profiles` e `nooncut_copy`.

## Criar movimento

O Atelier permite experimentar íris, dobras, persianas, uma passagem suave ou o cartaz original. Para ligar os planos usa uma forma que atravesse o corte, abre o vídeo dentro das letras ou acompanha uma ação da interface. Consulta os canais e os limites com `nooncut motion --json` ou com a ferramenta MCP `nooncut_motion`.

```sh
nooncut studio Estudos --profile art --treatment fold
nooncut motion Abertura lua.mp4 --title "ÓRBITA" --brand "Nooncut" --music som.wav
nooncut showcase Abertura Abertura/motion.json --capture
nooncut showcase Abertura Abertura/motion.json --target instagram-reels --preview
nooncut guide movement
```

O comando cria um estudo de 12 segundos com quatro segundos do vídeo. A opção `--offset` escolhe o início do excerto. A banda sonora é opcional e o excerto contribui apenas com imagem. O plano JSON fica ao lado das cópias. Ajusta-o à marca, à ação e à música. Para uma entrevista preserva o som direto na montagem principal. Revê os momentos de leitura, o movimento e as margens por destino antes de aprovar.

## Demonstrar uma app ou estudar uma referência

Pede ao agente que use a skill com o produto e o resultado que queres mostrar. A CLI cria os ficheiros na pasta desse filme. Basta uma pasta nova para uma demonstração de produto.

> Usa o Nooncut para mostrar como um cliente encontra e guarda uma encomenda. Abre com o resultado. Usa dados fictícios, mostra a interação real e confirma que ficou guardada. Segue o ritmo de referencia.mp4 e a nossa marca. Prepara voz portuguesa, uma versão para YouTube e outra para Reels. Mostra os storyboards antes de animar.

```sh
nooncut guide watch
nooncut watch lancamento referencia.mp4 --speech --lang pt --json
nooncut guide showcase
nooncut showcase lancamento --scan --url http://localhost:3000 --brief "Encontrar e guardar uma encomenda"
nooncut showcase lancamento lancamento/plano.json --target instagram-reels --dry-run
nooncut showcase lancamento lancamento/plano.json --capture
nooncut showcase lancamento lancamento/plano.json --target instagram-reels --preview
nooncut showcase lancamento lancamento/plano.json --target instagram-reels --render --approved REVISAO
```

O agente transforma o inventário e o esboço em `plano.json`, com seletores, ações, provas do resultado, narração e câmara. Também pode usar imagens ou gravações da aplicação. A locução e a música são ficheiros autorizados fornecidos à montagem. A geração é opcional, gerida pelo agente com o serviço escolhido. A captura usa um navegador isolado. Os passos são encenados no tempo da montagem. Para movimentos contínuos precisos, usa uma gravação da aplicação.

Revê o HTML de cada destino, substitui REVISAO pelo identificador que aprovaste e abre `review.html` para ver o vídeo e guardar notas. O Nooncut cria o MP4, a capa, as legendas SRT, a proposta de publicação e um relatório. Mantém os dados de clientes e as capturas fora do controlo de versões. Nunca publiques sem autorização.

Para analisar um vídeo num leitor público, usa `nooncut watch lancamento "URL" --allow-web`. Esta via requer um leitor visível e pesquisável. Uma página que exija sessão ou não exponha o vídeo pode falhar. Um ficheiro local autorizado permite medir o ritmo e transcrever. Existe também uma via opcional para YouTube público pelo Gemini. Consulta `nooncut guide watch` antes de autorizar custos. Por MCP, `nooncut_watch` analisa apenas vídeos locais na pasta references.

### Direção visual e comparação A/B

Em `nooncut guide direction-film` encontras as opções de composição. Escolhe `cinema`, `editorial` ou `impact` no campo `direction` do plano e personaliza cada cena com camadas. Podes mostrar a ação e a consequência em simultâneo, sincronizar duas gravações, animar um comparativo de cor e mudar a composição por destino. Revê os instantes de interação e a folha de cortes `joins.jpg`. Os avisos automáticos ajudam a localizar problemas de leitura e enquadramento.

Para comparar duas montagens equivalentes, executa `nooncut compare pasta filme1.mp4 filme2.mp4`. O leitor local alterna duas versões em H.264 no mesmo instante, oculta os nomes até à revelação e guarda os votos num JSON quando o pedires. O relatório verifica se os dados da primeira pista de áudio são iguais. A preferência é decidida por quem vê os filmes.

## Primeiro vídeo

Reabre o agente e pede-lhe que use **nooncut** no Codex, Claude Code, Gemini CLI ou noutro agente com acesso à pasta e ao terminal. A [skill](nooncut/SKILL.md) orienta o trabalho criativo. O [guia](GUIDE.md) descreve a edição manual e os comandos.

> Edita a entrevista para Reels. Preserva a primeira frase e as pausas intencionais. Usa o kit da marca e mostra o produto em grande plano quando a pessoa o apresentar. Quero ver o corte e o storyboard antes de animar. Faz também uma versão para Stories.

```sh
nooncut doctor
nooncut init videos/piloto take.mp4 --target instagram-reels --lang pt
nooncut serve videos/piloto --open
```

O original mantém-se intacto. Cada vídeo tem as suas próprias pastas para gravações, referências, planos de apoio, revisões, cache e exportações. O editor abre na **Timeline**, com planos, passagens, música e sons, pronta para dar play sem exportar. Cada pedido muda esse mesmo projeto. Exporta uma vez, quando estiver como queres.

## Operar com um agente

O agente interpreta o pedido em texto. O Nooncut fornece o estado, aplica as decisões e devolve provas para revisão. Podes usar a CLI, a skill ou a ligação MCP local. O editor permite procurar a fala ou o identificador do plano e tem controlos de cor e voz.

```sh
nooncut capabilities
nooncut inspect videos/piloto --include-words --json
nooncut hooks videos/piloto
nooncut frame videos/piloto --stage source --at 1.2
nooncut audit videos/piloto --stage source
nooncut guide sound
```

Para uma alteração como «aquece a imagem no plano da lente e mantém o resto», o agente identifica o ID e prepara um ficheiro pedido.json. Substitui a revisão e o identificador pelos devolvidos pelo teu projeto.

```json
{"revision":1,"operations":[{"op":"set","id":"b00001","fields":{"grade":"warm"}}]}
```

```sh
nooncut apply videos/piloto pedido.json --dry-run --json
nooncut apply videos/piloto pedido.json --json
nooncut connect videos/piloto
```

O último comando imprime a configuração MCP para o teu cliente. Cada ligação com acesso a materiais aponta para uma única pasta. O servidor usa stdio e não abre uma porta. Para aceitar revisões por MCP, gera a configuração com `nooncut connect videos/piloto --write`. Revê as permissões do cliente antes de enviar fotogramas ou transcrições a um agente remoto. A instalação não modifica as definições MCP dos teus agentes. Usa `--share-media` para permitir a geração e leitura de prévias. O modo de escrita exige simular cada lote antes de o aplicar e permite renderizar localmente. As decisões de aprovação ficam no editor ou na CLI.

Consulta o [manual para agentes](nooncut/references/operations.md), [aberturas](nooncut/references/hooks.md), [técnicas de montagem](nooncut/references/editing.md), [estilos](nooncut/references/styles.md), [imagem](nooncut/references/picture.md), [som](nooncut/references/sound.md), [tendências](nooncut/references/trends.md) e [controlo de qualidade](nooncut/references/delivery.md). As tendências atuais requerem pesquisa pelo agente ou exemplos do utilizador.

### Referências de projeto

Estudámos a edição por agentes em [ChatCut](https://github.com/ChatCut-Inc/agent-plugin), [OpenChatCut](https://github.com/0xsline/OpenChatCut), [Timeline Studio](https://github.com/martindelophy/ai-video-editor) e [Clips](https://github.com/BuilderIO/agent-native/tree/main/templates/clips). A ligação local segue o [protocolo de ferramentas MCP](https://modelcontextprotocol.io/specification/2025-06-18/server/tools). O processamento sonoro usa os [filtros do FFmpeg](https://ffmpeg.org/ffmpeg-filters.html#loudnorm).

## Compor para cada ecrã

Escolhe o destino desde o início com `--target`. Para adaptar a montagem aprovada usa **Revisão → Compor para redes**. Podes mudar a imagem, o título, o ponto de foco e a posição por plano. O Nooncut recompõe o grafismo sobre os originais e aceita planos alternativos. Se o recorte retirar demasiada imagem, revê o plano e escolhe o foco ou fornece outra imagem. Um MP4 com o texto já gravado exige o projeto editável para mudar de proporção.

```sh
nooncut formats
nooncut social videos/piloto --targets instagram-reels,instagram-stories,tiktok,youtube-shorts --dry-run
nooncut social videos/piloto --targets instagram-reels,instagram-stories,tiktok,youtube-shorts
```

| Destino | Ecrã | Margens reservadas em % (topo, base, esquerda, direita) |
|---|---|---|
| Instagram e Facebook Reels | 1080 × 1920 | 15, 36, 8, 14 |
| Instagram e Facebook Stories | 1080 × 1920 | 15, 22, 8, 10 |
| TikTok e YouTube Shorts | 1080 × 1920 | 13, 27, 8, 17 |
| Instagram, Facebook e LinkedIn Feed | 1080 × 1350 | 8, 13, 7, 7 |
| Instagram quadrado | 1080 × 1080 | 8, 12, 7, 7 |
| YouTube, LinkedIn horizontal e X | 1920 × 1080 | 7, 10, 7, 7 |
| Pinterest | 1000 × 1500 | 10, 16, 8, 8 |

Abre **comparar.html** na pasta de exportação para ver duas versões lado a lado, com reprodução sincronizada e guias opcionais.

Os valores são escolhas editoriais conservadoras. Os controlos, a descrição e as chamadas à ação podem variar. Confirma a prévia da plataforma. As referências incluem [Reels](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels/outcome-leads?locale=en_GB), [Stories](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-story/outcome-leads?locale=en_GB), [TikTok](https://ads.tiktok.com/business/en/guides/video-advertising-guide), [Shorts](https://support.google.com/youtube/answer/15424877), [YouTube](https://support.google.com/youtube/answer/1722171), [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a424737), [X](https://help.x.com/en/using-x/x-videos) e [Pinterest](https://help.pinterest.com/en/business/article/pinterest-product-specs). Alguns guias referem-se a anúncios. Os perfis não garantem aceitação de qualquer publicação.

## Colaborar

Se o Nooncut te ajudou, clica em **Star** no topo do [repositório](https://github.com/aemwhozz/nooncut). Para contribuir, [mostra uma ideia ou descreve um problema](https://github.com/aemwhozz/nooncut/issues/new/choose), ou segue o [guia de contribuição](CONTRIBUTING.md). Usa exemplos fictícios ou material que possas publicar.

O Nooncut é gratuito. Se te poupa tempo, podes [apoiar o trabalho no GitHub Sponsors](https://github.com/sponsors/aemwhozz), uma vez ou todos os meses. Quem não apoia tem acesso a tudo na mesma.

As propostas de código seguem um [acordo de contribuição](CLA.md) curto. O teu trabalho continua a ser teu e fica disponível em AGPL-3.0. O responsável pelo projeto também o pode oferecer com outras licenças, incluindo pagas.

Podes criar a tua própria versão a partir do código. Dá-lhe um [nome e um logótipo diferentes](TRADEMARK.md).

## Atualizar

```sh
nooncut check-update
nooncut update
```

O editor e o teu agente avisam quando há uma versão nova. Para isso, o Nooncut consulta o GitHub uma vez por dia, sem enviar dados dos teus projetos. Para desligar a consulta, usa `LUME_NO_UPDATE_CHECK=1`. Nada é instalado sem correres `nooncut update`. O comando de atualização verifica o SHA-256 do ZIP contra os metadados da release e atualiza a CLI, o editor e as skills. Os projetos ficam nas respetivas pastas. Para consultar o histórico e os testes, lê [app-info.md](app-info.md).
