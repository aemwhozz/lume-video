# Lume Video

Monta uma gravação a partir da fala e de um pedido criativo. Revê os cortes, dirige o storyboard e exporta versões próprias para cada rede. O editor funciona no navegador local. A CLI e a skill partilham o mesmo motor em todos os projetos.

## Instalar a skill, a CLI e o editor

Windows x64 com Node.js 22.19+ e npm, Python 3.12 x64 com o lançador `py` e Chrome ou Edge. Abre um terminal e executa uma vez por computador e utilizador.

```sh
npx --yes --allow-remote=root --package=https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.tgz lume setup
```

O pacote vem de [GitHub Releases](https://github.com/aemwhozz/lume-video/releases/latest). Não precisas de conta npm, de sessão no GitHub ou de copiar código para cada projeto. No PowerShell, se os scripts estiverem bloqueados, usa `npx.cmd`. Podes também [descarregar o ZIP](https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.zip), extrair e abrir **Instalar.cmd**. Os ficheiros SHA256SUMS.txt permitem conferir os downloads.

A instalação inclui HyperFrames, Remotion, FFmpeg no Windows, Playwright, análise musical e faster-whisper. Conta com vários GB livres. Acrescenta `--lite` para omitir o modelo Turbo de 1,62 GB. Confirma as [condições do Remotion](https://www.remotion.dev/license) antes de o usar. Os serviços opcionais de avatar podem cobrar. A instalação não ativa nenhum serviço pago.

Linux x64 e macOS Apple Silicon têm instalação experimental. Requerem `python3.12` com venv, FFmpeg com libx264, ffprobe, curl, Chrome ou Chromium, Node e npm. O comando é o mesmo. Se necessário, acrescenta `~/.local/bin` ao PATH. O instalador apresenta o caminho completo para a CLI.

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

## Primeiro vídeo

Reabre o agente e pede-lhe que use **lume-video** no Codex, Claude Code, Gemini CLI ou noutro agente com acesso à pasta e ao terminal. A [skill](lume-video/SKILL.md) orienta o trabalho criativo. O [guia](GUIA.md) descreve a edição manual e os comandos.

> Edita a entrevista para Reels. Preserva a primeira frase e as pausas intencionais. Usa o kit da marca e mostra o produto em grande plano quando a pessoa o apresentar. Quero ver o corte e o storyboard antes de animar. Faz também uma versão para Stories.

```sh
lume doctor
lume init videos/piloto take.mp4 --target instagram-reels --lang pt
lume rough videos/piloto
lume serve videos/piloto --open
```

O original mantém-se intacto. Cada vídeo tem as suas próprias pastas para gravações, referências, planos de apoio, revisões, cache e exportações. Revê e aprova o corte e o storyboard no leitor. Renderiza e aprova a versão final. A exportação é local.

## Operar com um agente

O agente interpreta o pedido em texto. O Lume fornece o estado, aplica as decisões e devolve provas para revisão. Podes usar a CLI, a skill ou a ligação MCP local. O editor permite procurar a fala ou o identificador do plano e tem controlos de cor e voz.

```sh
lume capabilities
lume inspect videos/piloto --include-words --json
lume hooks videos/piloto
lume frame videos/piloto --stage source --at 1.2
lume audit videos/piloto --stage source
lume guide sound
```

Para uma alteração como «aquece a imagem no plano da lente e mantém o resto», o agente identifica o ID e prepara um ficheiro pedido.json. Substitui a revisão e o identificador pelos devolvidos pelo teu projeto.

```json
{"revision":1,"operations":[{"op":"set","id":"b00001","fields":{"grade":"warm"}}]}
```

```sh
lume apply videos/piloto pedido.json --dry-run --json
lume apply videos/piloto pedido.json --json
lume connect videos/piloto
```

O último comando imprime a configuração MCP para o teu cliente. Cada ligação aponta para uma única pasta. O servidor usa stdio e não abre uma porta. Para aceitar revisões por MCP, gera a configuração com `lume connect videos/piloto --write`. Revê as permissões do cliente antes de enviar fotogramas ou transcrições a um agente remoto. A instalação não modifica as definições MCP dos teus agentes. O modo de leitura permite gerar imagens na cache. O modo de escrita exige simular cada lote antes de o aplicar e permite renderizar localmente. As decisões de aprovação ficam no editor ou na CLI.

Consulta o [manual para agentes](lume-video/references/operations.md), [aberturas](lume-video/references/hooks.md), [técnicas de montagem](lume-video/references/editing.md), [estilos](lume-video/references/styles.md), [imagem](lume-video/references/picture.md), [som](lume-video/references/sound.md), [tendências](lume-video/references/trends.md) e [controlo de qualidade](lume-video/references/delivery.md). As tendências atuais requerem pesquisa pelo agente ou exemplos do utilizador.

### Referências de projeto

Estudámos a edição por agentes em [ChatCut](https://github.com/ChatCut-Inc/agent-plugin), [OpenChatCut](https://github.com/0xsline/OpenChatCut), [Timeline Studio](https://github.com/martindelophy/ai-video-editor) e [Clips](https://github.com/BuilderIO/agent-native/tree/main/templates/clips). A ligação local segue o [protocolo de ferramentas MCP](https://modelcontextprotocol.io/specification/2025-06-18/server/tools). O processamento sonoro usa os [filtros do FFmpeg](https://ffmpeg.org/ffmpeg-filters.html#loudnorm).

## Compor para cada ecrã

Escolhe o destino desde o início com `--target`. Para adaptar a montagem aprovada usa **Revisão → Compor para redes**. Podes mudar a imagem, o título, o ponto de foco e a posição por plano. O Lume recompõe o grafismo sobre os originais e aceita planos alternativos. Se o recorte retirar demasiada imagem, revê o plano e escolhe o foco ou fornece outra imagem. Um MP4 com o texto já gravado exige o projeto editável para mudar de proporção.

```sh
lume formats
lume social videos/piloto --targets instagram-reels,instagram-stories,tiktok,youtube-shorts --dry-run
lume social videos/piloto --targets instagram-reels,instagram-stories,tiktok,youtube-shorts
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

## Atualizar

```sh
lume check-update
lume update
```

O editor consulta a versão pública no GitHub até uma vez por dia. Define `LUME_NO_UPDATE_CHECK=1` para desativar a consulta. O comando de atualização verifica o SHA-256 do ZIP contra os metadados da release e atualiza a CLI, o editor e as skills. Os projetos ficam nas respetivas pastas. Para consultar o histórico e os testes, lê [app-info.md](app-info.md).
