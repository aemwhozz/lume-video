# Lume Video 1.7 · Começa aqui

Uma pasta contém a skill, a aplicação e a CLI. Não é necessário instalar um servidor MCP. Os pesos de transcrição e os binários grandes são transferidos na primeira instalação.

Podes começar por descrever uma ideia, abrir **Direção e som** e copiar o pedido para o teu agente. Para guardar o estilo aprovado, cria um projeto e escolhe o âmbito de projeto ou de marca. Consulta `lume guide creative` para trabalhar com imagem, som e cenas 3D.

## Instalação direta da versão pública

Se recebeste o ZIP de uma versão de teste, segue as instruções para Windows abaixo. O comando seguinte instala a versão publicada no GitHub.

```sh
npx --yes --allow-remote=root --package=https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.tgz lume setup
```

Para atualizar a aplicação e as skills, usa `lume update`. Consulta README.md para os requisitos e sistemas experimentais.

## Windows x64

É preciso Node.js 22.19 ou posterior com npm, Python 3.12 x64 com o lançador py (ou o Python 3.12 do Codex), Chrome ou Edge e espaço para os modelos, binários e projetos.

1. Extrai a pasta **lume-video** para uma localização onde tenhas permissão de escrita.
2. Abre **Instalar.cmd** uma vez e aguarda o resultado de doctor. As dependências ficam na tua conta Windows. A versão integral inclui o modelo Turbo de 1,62 GB.
3. Abre **Abrir.cmd** e arrasta os vídeos, imagens e áudios para **Material**. Mantém o terminal aberto durante a edição.
4. Em **Escolher assistente** podes copiar uma preferência para um Dot, Claude Duet, Muse ou outro agente. Escolhe **Agente local** ou **Chat na web**. Clica em **Copiar pedido para a IA**, cola na conversa e diz como queres editar. Um agente local com acesso à CLI pode fazer a montagem. Se usares um chat web, partilha apenas as prévias necessárias e usa **Colar plano da IA** para conferir a proposta.
5. Abre **Montagens** e revê o corte e o storyboard.

## Privacidade na primeira utilização

O Lume abre em Chat na web. Verifica o pedido antes de o partilhar. A fala e as imagens são opcionais. Um pedido para o agente local inclui a pasta e os nomes dos ficheiros. Guarda materiais privados em pastas sem sincronização externa. Para desligar o editor usa **Privacidade e sessão**. Em README.md encontra as opções independentes para texto, imagens e escrita no MCP. Usa `lume privacy --json` para confirmar a versão instalada.

## Só quero instalar a skill

Copia a pasta **inteira**, incluindo scripts, para o diretório de skills de um agente local. Por exemplo, %USERPROFILE%\.agents\skills\lume-video ou %USERPROFILE%\.claude\skills\lume-video. Pede-lhe que execute a instalação inicial. Basta uma vez por conta. Alguns agentes bloqueiam execução ou rede. Nesses casos, abre Instalar.cmd. Copiar apenas o Markdown dá instruções sem o motor.

## Prefiro a linha de comandos

Numa janela PowerShell aberta na pasta extraída, usa estes comandos.

```powershell
.\lume.cmd setup
.\lume.cmd doctor
.\lume.cmd version
.\lume.cmd init .\videos\piloto .\take.mp4 --lang pt
.\lume.cmd rough .\videos\piloto
.\lume.cmd serve .\videos\piloto --open
```

Para poupar espaço na instalação inicial, usa `.\lume.cmd setup --lite`. A instalação completa pode ser feita mais tarde. A distribuição pública é feita através do GitHub.

## Criar um GIF ou excerto

Abre **Cortar · MP4 ou GIF** no vídeo. Marca início e fim, ou usa **Sugerir momentos**. Depois de transcrever podes procurar uma frase. Revê o corte antes de guardar. Os ficheiros ficam em exports dentro do projeto. O GIF é silencioso. Consulta `lume guide moments` para cortar por fotogramas.

## Continuar a melhorar

Usa `.\lume.cmd idea "Quero rever pausas longas antes de as retirar"` para registar uma sugestão local. Usa `.\lume.cmd ideas` para a listar. As notas sobre clientes pertencem à montagem. A atualização de um pacote que já conheces faz-se com `.\lume.cmd setup --update` na versão nova. O guia completo encontra-se em scripts/engine/GUIA.md.
