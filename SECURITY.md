# Segurança e privacidade do Lume Video

Este documento descreve a edição **1.7.0** para computador. O objetivo é limitar os dados disponíveis por defeito e deixar cada autorização visível. As medidas abaixo não certificam o software nem tornam seguro um computador ou um agente comprometido.

## Privacidade e permissões

Começa com `lume privacy --json`. A aplicação abre só neste computador. O modo inicial é **Chat na web**. O pedido inclui o teu texto, os identificadores e os tempos. Ao escolher **Agente local** partilhas também o caminho e os nomes dos ficheiros. As transcrições só entram quando as selecionas. Em ambos os casos lê o texto antes de o partilhar. A área de transferência e o serviço para onde colares conteúdo têm regras próprias.

No rodapé de Material, **Privacidade e sessão → Terminar sessão local** desliga esta aplicação e os editores abertos através dela. Guarda primeiro o trabalho. A cópia dos originais, o histórico, as transcrições, as prévias e as versões ficam no disco. Uma pasta sincronizada pode enviar cópias para outro serviço. O fecho não afeta terminais independentes, outros agentes nem material já partilhado.

| Comando | O que disponibiliza ao cliente MCP |
| --- | --- |
| `lume connect` | Catálogo sem acesso a projetos |
| `lume connect PASTA` | Identificadores e tempos, mais as escolhas de direção da coleção, sem fala, notas, nomes de modelos ou imagens |
| `lume connect PASTA --share-text` | Texto, nomes dos recursos, notas e transcrições da montagem |
| `lume connect PASTA --share-media` | Pré-visualizações, incluindo o que estiver visível nas imagens |
| `lume connect PASTA --write` | Criar ou alterar uma montagem. A escrita não autoriza o envio de imagens ou transcrições ao cliente |

Combina opções apenas quando fizer sentido. Para retirar permissões, desliga a sessão no cliente MCP e volta a ligar com as opções pretendidas. Um agente com acesso independente ao terminal ou ao disco pode ler mais do que o MCP permite. Para material confidencial limita também essas permissões no agente. A skill por si só não isola o computador.


## Como trabalhar com gravações privadas

1. Confirma a origem do instalador. Na prévia usa o ZIP entregue pelo responsável. Para versões públicas verifica o [repositório oficial](https://github.com/aemwhozz/lume-video) e a versão. Em PowerShell, `Get-FileHash -Algorithm SHA256 .\Lume-local.zip` permite comparar o ficheiro com o resumo recebido por um canal de confiança. Uma correspondência com um resumo distribuído pelo mesmo canal não certifica a identidade de quem publicou.
2. Usa uma conta pessoal do sistema operativo e uma pasta privada. As cópias, os textos, os projetos, a cache, o histórico e os vídeos exportados são ficheiros locais normais. O Lume não implementa encriptação própria em repouso. A proteção do disco, a sincronização, as cópias de segurança e o acesso de outras contas dependem do sistema operativo.
3. Evita partilhar o endereço completo da sessão. Quem tiver acesso local a esse endereço pode usar a sessão. O editor usa a interface de rede local do próprio computador, um endereço aleatório por sessão, verificações de origem, respostas sem cache e restrições do navegador. A [política de recursos de mesma origem](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Resource-Policy) complementa esses controlos. Guarda antes de terminar. Para uma montagem autónoma iniciada com `lume serve`, termina o respetivo processo com Ctrl+C.
4. Para dados sensíveis usa a edição local sem anexos no chat. Nunca coloques chaves, dados clínicos, dados de clientes ou credenciais nos pedidos, ficheiros de estilo, notas ou vídeos de ensaio. Uma imagem pode mostrar dados pessoais mesmo que a transcrição esteja desativada. O conteúdo da própria mensagem depende do utilizador. A aplicação não anonimiza rostos, áudio ou texto.
5. Revê o que vais entregar. Uma pasta de edição pode incluir nomes, notas, material fora dos cortes e outros dados. Exporta o vídeo final quando não for preciso partilhar a montagem editável. **Excluir** altera a seleção e mantém a cópia. Se precisares de remover um projeto, confirma a pasta correta e as cópias de segurança antes de o fazer fora do Lume.

## Acesso à rede

A instalação transfere dependências, modelos e fontes e pode transferir navegadores e ferramentas de vídeo. A consulta de versões só é feita quando pedida com `lume check-update` ou `lume update`, salvo se ativares a opção de consulta diária com `LUME_UPDATE_CHECK=1` ao usar `lume serve`. Define `LUME_NO_UPDATE_CHECK=1` para impedir a consulta diária. A atualização requer um pedido próprio.

A captura web, a análise de referências em serviços externos e os avatares remotos têm comandos e permissões próprios. Os prestadores têm as suas condições e políticas de retenção. Verifica-as antes do envio. O chat pode guardar o que receber. Os programas de terceiros, o sistema operativo, o agente e o navegador podem ter o seu próprio tráfego de rede. Para um ambiente sem rede, prepara as dependências e aplica uma política de rede no sistema operativo.

## Direção, som e serviços opcionais

As escolhas visuais e sonoras fazem parte do pedido. O nome do modelo guardado fica na biblioteca local. O pedido pode conter informação privada se a escreveres. Revê o texto mesmo sem ficheiros. Os modelos de marca são comuns a todos os projetos da conta local e os de projeto ficam na pasta correspondente.

Apenas selecionar um fornecedor na app não contacta o serviço. A consulta opcional de preço usa a CLI oficial e a conta do utilizador. O pedido de texto é passado como argumento do processo e enviado ao fornecedor. Não incluas dados sensíveis. Confirma a origem do executável instalado. A opção de preço do Lume não gera vídeos nem compra créditos. Um agente que use diretamente outro serviço tem as permissões que lhe deste nesse serviço.

A pasta de estudo 3D pode incluir uma cópia de dez segundos do áudio selecionado. Revê-a antes de a partilhar. Os ficheiros de cena incluem código executável. Executa apenas o que criaste ou verificaste.

## Proteções na aplicação e na instalação

- Os processos auxiliares iniciados diretamente pelo editor recebem uma lista limitada de variáveis. Esta escolha usa a [configuração de ambiente do Node.js](https://nodejs.org/api/child_process.html). Os processos continuam com as permissões da conta local.
- O instalador verifica o registo e os resumos das dependências JavaScript, usa [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) sem scripts de instalação dos pacotes e exige [resumos para os pacotes Python](https://pip.pypa.io/en/stable/topics/secure-installs/). Na atualização verifica tamanho, resumo declarado no GitHub, estrutura, tipo, tamanho de extração e versão antes de correr o instalador. A origem GitHub continua a ser uma dependência de confiança.
- A importação pelo navegador limita cada ficheiro a 64 GiB e cada imagem a 128 megapíxeis. Verifica o tipo de conteúdo, cria nomes internos e limita os formatos. Os identificadores de novas importações são aleatórios. Os projetos existentes mantêm os IDs anteriores. Estas medidas seguem as [recomendações da OWASP para ficheiros enviados](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Não instales aplicações a partir de pastas de media nem abras projetos descarregados de origens desconhecidas.
- O MCP é local por stdio. Não publiques a porta do editor nem a encaminhes para a Internet. O cliente que liga ao MCP recebe as respostas autorizadas e pode enviá-las para um modelo externo. A aplicação não controla as permissões de outro programa.

## Excertos

O comando moments analisa localmente a imagem, o som disponível e as transcrições existentes. No MCP de coleção só usa a fala escrita com a opção `--share-text`. A exportação feita na aplicação guarda GIFs e MP4 em exports. Estes ficheiros podem conter dados identificáveis mesmo sem som. Confirma o conteúdo antes de o partilhares.

## Manutenção

Executa `node --test "tests/*.test.mjs"` no motor do Lume. Confirma `lume privacy --json` e `lume doctor` na instalação final. Antes de distribuir, verifica o ZIP gerado e a lista de ficheiros. Usa materiais sintéticos para ensaiar importação, transcrição, leitura por agentes, revisão e renderização.

Se observares um comportamento inesperado, encerra a sessão, desliga o agente envolvido e contacta o responsável pela distribuição num canal privado. Indica a versão e descreve o que aconteceu. Não publiques vídeos, credenciais, transcrições, caminhos privados ou URLs da sessão.
