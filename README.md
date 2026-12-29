<p align="center">
  <a href="docs/GALLERY.md"><img src="docs/films/lume.jpg" width="100%" alt="Lume Video"></a>
</p>

<p align="center">
  <strong>Local video editing for you and your AI agent.</strong><br>
  Find a line in a recording, cut on the exact frame, and turn the same edit into a Reel or a widescreen film.
</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> &nbsp; · &nbsp;
  <a href="docs/GALLERY.md">Watch the films</a> &nbsp; · &nbsp;
  <a href="lume-video/SKILL.md">Agent skill</a> &nbsp; · &nbsp;
  <a href="CONTRIBUTING.md">Contribute</a> &nbsp; · &nbsp;
  <a href="README.pt-PT.md">Português</a>
</p>

<p align="center">
<a href="docs/GALLERY.md#model-01"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/model-01.jpg"><img src="docs/films/model-01.gif" alt="Close-up of a brushed metal audio player as the dial turns and the sound meter responds." width="16%"></picture></a>
<a href="docs/GALLERY.md#vira"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/vira.jpg"><img src="docs/films/vira.gif" alt="Four letters change scale, split into lines and turn into a rotating record sleeve." width="28.5%"></picture></a>
<a href="docs/GALLERY.md#orbita"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/films/orbita.jpg"><img src="docs/films/orbita.gif" alt="A copper ribbon folds around two points of light against a dark sky." width="50.7%"></picture></a>
</p>

<p align="center">
  <a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/model-01.mp4">Model 01 · 3D</a> &nbsp; / &nbsp;
  <a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/vira.mp4">Vira · Type</a> &nbsp; / &nbsp;
  <a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/orbita.mp4">Órbita · Motion</a><br>
  <sub>Choose a title for the full MP4. <a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume-films.zip">Download all six films with an offline player</a>.</sub>
</p>

## Install

**Windows x64** is the tested platform. Have [Node.js 22.19+ with npm](https://nodejs.org/en/download), [Python 3.12 x64 with the Python launcher](https://www.python.org/downloads/windows/), Chrome or Edge and several GB of free space ready.

```sh
npx --yes --allow-remote=root --package=https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.tgz lume setup
```

Reopen your terminal and start the editor. Keep the terminal open during the session.

```sh
lume start --open
```

**Prefer a download?** [Get the Windows ZIP](https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.zip), extract the entire folder, run **Instalar.cmd** once, then **Abrir.cmd**. The app currently uses Portuguese labels. Both routes install the same CLI and agent skill. No npm account or paid video model is required.

<details>
<summary>Smaller install, troubleshooting, updates, macOS and Linux</summary>

- Append `--lite` to the setup command to skip the 1.62 GB Turbo speech model. Installation downloads tools, fonts and speech models. Check the [Remotion terms](https://www.remotion.dev/license) before using that renderer.
- In PowerShell, use `npx.cmd` if the PowerShell shim is blocked. If `lume` is missing, reopen your terminal or use the launcher path printed by the installer. Run `lume doctor` to check dependencies.
- Run `lume check-update` to inspect a release, then `lume update` to install it. [Releases and checksums](https://github.com/aemwhozz/lume-video/releases).
- **Experimental** on Linux x64 and Apple Silicon. Install Node with npm, Python 3.12 with venv, FFmpeg with libx264, ffprobe, curl and Chrome or Chromium. Use the same setup command. Add `~/.local/bin` to PATH if needed.

</details>

## Make the first cut

1. Drop a video into **Material**. For dialogue, select **Transcrever** to get word timings.
2. Choose **Cortar · MP4 ou GIF**. Mark the boundaries, search the transcript or try **Sugerir momentos** to locate visual changes and sound cues.
3. Play **Ver corte**, then choose **Criar MP4** or **Criar GIF**. The new file goes into the project's `exports` folder. The original stays intact.

[See the cut controls](docs/films/cut.png) · [Precise timing and highlights](lume-video/references/moments.md)

Try this with [model-01.mp4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/model-01.mp4). The middle command takes frames 74 through 121, a 1.6-second shot at 30 fps.

```sh
lume moments model-01.mp4 --limit 3 --duration 2 --json
lume clip model-01.mp4 --from-frame 74 --to-frame 122 --output dial.mp4
lume gif dial.mp4 --width 480 --fps 20 --output dial.gif
```

## Work with an agent

> Find the point where the dial starts turning. Keep a little of the click before the movement. Show me three possible cuts with timecodes. Once I choose, make a vertical MP4 with sound and a short silent GIF.

| Your setup | Start here |
| --- | --- |
| A chat with no file access | Use **Ver pedido** to check the text, then **Copiar pedido para a IA**. Attach only the previews you choose. Paste the returned plan into **Colar plano da IA**. [Portable skill](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume-video-planner.zip) · [Plain text guide](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/Lume-para-IA.txt) |
| A local agent with a terminal | Start a fresh session after setup. Ask it to use [lume-video](lume-video/SKILL.md). It can discover the installed commands with `lume capabilities --json`. |
| A client that supports MCP | Run `lume connect` for a catalog without projects. `lume connect FOLDER` scopes the configuration to one collection or edit. [Permissions](SECURITY.md) |

**Starting from an idea?** Choose **Direção e som** to set the light, camera, sound and style. Ask for one difficult shot first. Save approved choices for a project or brand. Actual generation depends on the tools available to your agent. Hosted providers use your own account and require separate permission.

**Finishing a longer edit?** Review the rough cut, storyboard and final film. Adapt framing and captions for each destination, then export the [editable timeline](lume-video/references/timeline.md) for another editor. [Product walkthroughs](lume-video/references/showcase.md) · [Sound and 3D](lume-video/references/creative.md) · [Language support](lume-video/references/languages.md)

## Help shape Lume

If you used Lume to finish a film, **click ☆ Star** at the top of this repository. We would love to see the cut you chose and hear why.

[Share an example or report an issue](https://github.com/aemwhozz/lume-video/issues/new/choose) · [Contribute a change](CONTRIBUTING.md) · [Report a security concern privately](SECURITY.md)

Keep private footage, transcripts, local session URLs and credentials out of public issues. The editor runs locally. A chat receives the material you paste or attach, and providers have their own data handling rules. [Privacy and installation details](SECURITY.md)
