# Lume Video 1.2 · Começa aqui

Uma pasta contém a skill, a aplicação e a CLI. Não é necessário instalar um servidor MCP. Os pesos de transcrição e os binários grandes são transferidos na primeira instalação.

## Instalação direta

```sh
npx --yes --allow-remote=root --package=https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.tgz lume setup
```

Para atualizar a aplicação e as skills, usa `lume update`. Consulta README.md para os requisitos e sistemas experimentais.

## Windows x64

É preciso Node.js 22.19 ou posterior com npm, Python 3.12 x64 com o lançador py (ou o Python 3.12 do Codex), Chrome ou Edge e espaço para os modelos, binários e projetos.

1. Extrai a pasta **lume-video** para uma localização onde tenhas permissão de escrita.
2. Abre **Instalar.cmd** uma vez e aguarda o resultado de doctor. As dependências ficam na tua conta Windows. A versão integral inclui o modelo Turbo de 1,62 GB.
3. Abre **Abrir.cmd** para escolher uma gravação ou project.json. Mantém o terminal aberto durante a edição.
4. Abre uma sessão nova do agente e pede-lhe que use **lume-video**. Podes falar em português. Fornece o caminho do vídeo e o resultado que queres.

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

## Continuar a melhorar

Usa `.\lume.cmd idea "Quero rever pausas longas antes de as retirar"` para registar uma sugestão local. Usa `.\lume.cmd ideas` para a listar. As notas sobre clientes pertencem à montagem. A atualização de um pacote que já conheces faz-se com `.\lume.cmd setup --update` na versão nova. O guia completo encontra-se em scripts/engine/GUIA.md.
