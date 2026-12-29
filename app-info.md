# Lume Video 1.7.0

O Lume junta uma aplicação local de montagem, uma CLI e uma skill para agentes. A plataforma testada é Windows x64. Linux x64 e macOS ARM64 são experimentais. O instalador cria o motor em AppData/Local/LumeVideo. O diretório .agents/skills serve também o Gemini CLI. Não instala um serviço permanente nem abre uma conta.

## Direção e som

Para uma ideia ou uma revisão, abre `lume guide creative`. A aplicação e o MCP ajudam a preparar uma prova curta e os modelos de projeto ou marca guardam escolhas reutilizáveis. A pasta de estudos 3D guarda a cena e o áudio de trabalho. Os serviços externos ficam ao critério do utilizador e não são instalados com o Lume.

## Evoluir o produto

- Consulta `lume.cmd version` para abrir a origem do código. Consulta `lume.cmd ideas` para ver sugestões guardadas. Regista apenas ideias gerais pedidas pelo utilizador com `lume.cmd idea "Sugestão"`. Nenhuma sugestão altera automaticamente o motor.
- As ideias ficam em AppData/Local/LumeVideo/ideas e os estilos em styles. A pasta da aplicação pode ser atualizada sem misturar os media dos projetos. Cada alteração editorial guarda uma revisão anterior. O histórico local não substitui cópias de segurança.
- Antes de alterar o código, reproduz o caso num projeto sintético. Faz a alteração na origem, acrescenta um teste ao diretório tests, corre os testes e compara uma montagem anterior. Valida o resultado num projeto separado e revê imagem e áudio. Atualiza release.json e este histórico. Constrói o novo pacote a partir de tools/package-skill.mjs e de uma pasta de destino vazia chamada lume-video.
- Usa `node install.mjs --update` na raiz do código revisto. O instalador guarda cópias dos ficheiros de aplicação substituídos. As dependências e modelos são partilhados e merecem validação separada ao mudar versões. Para recuperar código anterior, instala o pacote anterior com --update. Não alteres um projeto existente para testar uma migração.
- Um agente com acesso ao Git local pode trabalhar numa ramificação e comparar versões. Não publiques o código, materiais ou feedback sem instruções do proprietário.

- Agrupa as melhorias pedidas numa só entrega. Antes de publicar, verifica se chegaram mais instruções na conversa e incorpora as alterações que pertençam à mesma versão. Mantém os ensaios e projetos dos clientes fora dos pacotes.

## Testes

```powershell
node --test tests/core.test.mjs
node lume.mjs doctor
node tests/player.mjs PASTA_DE_ENSAIO PASTA_DE_CAPTURAS
```

O teste do leitor requer a montagem sintética Eclipse. O ensaio de integração usa Windows, ambiente preparado, uma gravação que contenha duas frases separadas por uma pausa deliberada sobre silêncio, kit sintético com plano.jpg, exemplo.mp4 e brand.json, um WAV com impulsos a 120 BPM e uma frase WAV curta. A partir de uma pasta temporária, executa o script tests/workflow.mjs com os quatro argumentos na mesma ordem. Define LUME_TEST=1 para a renderização de ensaio com Remotion. O envio do avatar é simulado. Os testes não precisam de credenciais.

## Histórico

**1.7.0** acrescenta sugestões de momentos, pesquisa por frase e cortes por tempo ou fotograma em MP4 e GIF. A aplicação usa pedidos sem transcrição por omissão, revisão de campos sensíveis no navegador e permissões separadas para texto, imagens e escrita no MCP. A consulta de atualizações passa a ser manual por omissão. O instalador confere a origem das dependências e o atualizador valida os limites e a estrutura do ZIP antes de instalar. Consulta SECURITY.md e os testes em tests/privacy.test.mjs.

A mesma versão acrescenta a escolha de assistente, a skill leve para chat, descoberta sem projeto e criação de uma versão por MCP numa coleção autorizada. O pacote de conversa é separado da aplicação e não inclui media. Para testar usa `node --test tests/assistants.test.mjs`. Para criar o ZIP leve usa `python agent_bundle.py skill lume-video-planner.zip` e para o plugin privado usa `python agent_bundle.py plugin lume-video-plugin.zip`.

**1.6.0** acrescenta marcas de animação por propriedade, máscaras que mudam de forma, vídeo no interior de letras, fitas em perspetiva, mistura de camadas e sobreposições contínuas entre cenas. O Atelier oferece vários tratamentos e navegação por fotograma. Consulta `lume guide movement`. A alteração do motor pede nova prévia nos planos showcase existentes.

**1.5.0** inclui o Atelier offline, oito perfis, 20 famílias tipográficas com licença OFL, planos de abertura por destino e revisão editorial na CLI, no leitor e no MCP. As novas gravações sem perfil usam Andada Pro e Hanken Grotesk. As montagens guardadas mantêm o estilo. Os planos de demonstração pedem uma nova prévia devido às alterações no motor.

**1.4.0** acrescenta direção por camadas, vídeo sincronizado em paralelo, onda calculada a partir da faixa sonora, prova visual de cada corte e comparação A/B. Os planos antigos conservam a composição anterior. As primeiras prévias da nova versão geram uma revisão nova.

**1.3.0** acrescenta o modo de demonstração de produto, câmara por destino, revisão com notas, estudo de referências com fotogramas e a ferramenta MCP lume_watch. A análise web é opcional. Para testar a montagem de demonstração num ambiente instalado, executa `node tests/founder.mjs`. Podes acrescentar o caminho de um projeto de ensaio para incluir o teste MCP.

**1.2.0** acrescenta a ligação MCP por projeto, inspeção por fala, operações em lote com simulação, provas de imagem, sugestões de abertura, tratamentos de cor, voz, normalização em duas passagens e análise técnica. Os agentes podem consultar guias por tema. O protocolo é MCP 2025-06-18 por stdio. A interface do leitor permite pesquisar planos e ajustar o som e a imagem.

Para verificar a navegação usa `node tests/agent-player.mjs PROJETO_VERTICAL_DE_TESTE` com pelo menos dois planos, fala e um destino principal. Os testes de MCP e CLI correm com `node --test "tests/*.test.mjs"`.

**1.1.0** adiciona composição nativa por destino, guias de margens, planos alternativos, exportação em lote, distribuição pelo GitHub e atualização da skill e da CLI. Corre `node --test "tests/*.test.mjs"` e `node tests/social-player.mjs PROJETO_DE_TESTE` com uma montagem de ensaio aprovada e adaptada para os 14 destinos.

**1.0.0** inclui cortes não destrutivos por palavra, pausas e repetições, storyboard, revisão com notas, cache por plano, identidade a partir de exemplos, grelha musical, renderização por dois motores, master opcional, fluxo de avatar e distribuição por pasta de skill ou CLI. Os tópicos para avaliar nas versões seguintes são edição com várias câmaras, formatos HDR e controlos de reenquadramento por rosto.
