<p align="center">
  <a href="docs/GALLERY.md"><img src="docs/films/lume.jpg" width="100%" alt="Lume Video"></a>
</p>

<h1 align="center">Lume Video</h1>

<p align="center">
  <strong>Local, private video editing built for you and your AI coding agent.</strong><br>
  Transcribe locally, cut on exact timestamps or frames, burn native captions, reframe for every social platform, and export editable timelines — with zero cloud uploads.
</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> &nbsp; · &nbsp;
  <a href="#quickstart"><strong>Quickstart</strong></a> &nbsp; · &nbsp;
  <a href="#work-with-an-ai-agent"><strong>AI Agents &amp; MCP</strong></a> &nbsp; · &nbsp;
  <a href="docs/GALLERY.md"><strong>Watch the Films</strong></a> &nbsp; · &nbsp;
  <a href="lume-video/SKILL.md"><strong>Agent Skill</strong></a> &nbsp; · &nbsp;
  <a href="GUIDE.md"><strong>CLI Guide</strong></a> &nbsp; · &nbsp;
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
  <sub>Choose a title for the full MP4, or <a href="https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/lume-films.zip">download all six films with an offline player</a>.</sub>
</p>

---

## Why Lume Video?

- **Built for AI coding agents & humans together:** One clean JSON operation contract (`lume apply`), a lean goal-routed [SKILL.md](lume-video/SKILL.md), a scoped local MCP server (`lume connect`), and real-time browser sync (SSE) so agent edits appear immediately in the editor.
- **Fast local rendering pipeline:** Auto-probed hardware H.264 encoding (`nvenc`, `amf`, `h264_mf` / Intel Arc, `videotoolbox`, with `libx264` fallback), parallel multi-beat rendering, instant `--fast` stream-copy clips, and single-pass native FFmpeg `libass` captions with zero headless-browser overhead on caption-only shots.
- **Fast local speech transcription:** Offline `faster-whisper` with automatic CUDA detection, multi-core CPU threading, Silero VAD silence skipping, and automatic timestamp remapping across multi-clip assemblies so clips are never transcribed twice.
- **Non-destructive & private by default:** Original files stay untouched. Runs strictly on `127.0.0.1` with scoped filesystem containment, no telemetry, no subscriptions, and explicit opt-in before sharing text, previews, or write access with an assistant.
- **Pro handoff when you need an NLE:** Export editable timelines with ProRes 422 HQ media, 24-bit WAV audio, markers, and SRT captions for **DaVinci Resolve (`.otioz`)**, **Premiere Pro (`.xml`)**, **Final Cut Pro (`.fcpxml`)**, or **OpenTimelineIO (`.otio`)**.

---

## Install

**Windows x64** is the primary tested platform (experimental support on **Linux x64** and **Apple Silicon**).  
Prerequisites: [Node.js 22.19+ with npm](https://nodejs.org/en/download), [Python 3.12 x64](https://www.python.org/downloads/windows/) (`py` launcher on Windows), Chrome or Edge, and free disk space for FFmpeg, fonts, and speech models.

```sh
npx --yes --package=https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.tgz lume setup
```

Reopen your terminal and launch the editor:

```sh
lume start --open
```

**Prefer a ZIP download?** [Download `lume-video.zip`](https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.zip), extract the entire folder, run **`Install.cmd`** once, then **`Open.cmd`**. Both routes install the desktop UI, CLI, and agent skill across Claude Code, Codex, Cursor, Antigravity, and OpenCode.

<details>
<summary>Lite install, updates, troubleshooting, macOS &amp; Linux</summary>

- **Smaller download (`--lite`):** Append `--lite` to `lume setup` (or `Install.cmd --lite`) to skip the 1.62 GB Whisper Turbo model and use the compact `base` model.
- **PowerShell note:** Use `npx.cmd` if PowerShell blocks the `npx` shim. Run `lume doctor` to verify FFmpeg, Python, Chrome/Edge, and models.
- **Updates:** Run `lume check-update` to check for a new release, then `lume update` to apply it with SHA-256 verification.
- **Linux x64 &amp; Apple Silicon (experimental):** Install Node 22.19+, Python 3.12 with `venv`, FFmpeg (`libx264` + `libass`), `ffprobe`, `curl`, and Chrome/Chromium, then run the same setup command above. Add `~/.local/bin` to `PATH` if needed.
- **Licensing:** Remotion is optional; review the [Remotion license](https://www.remotion.dev/license) before rendering with `--engine remotion`.

</details>

---

## Quickstart

### In the Local Editor
1. Run `lume start --open` (or double-click **`Open.cmd`**) and drop footage, photos, or audio into **Media**.
2. Click **Transcribe** for word-level timestamps, or **Cut · MP4 or GIF** to mark boundaries, search dialogue, or run **Suggest moments**.
3. Preview the cut, then save a clean MP4 or looping GIF into `exports/`. Your original recording is never modified.

### From the Command Line

**Instant clip or GIF** (try with [model-01.mp4](https://github.com/aemwhozz/lume-video/releases/download/v1.7.0/model-01.mp4)):

```sh
# Find visual changes & sound cues
lume moments model-01.mp4 --limit 3 --duration 2 --json

# Fast stream-copy cut (instant, no re-encode)
lume clip model-01.mp4 --start 2.4 --end 4.1 --fast --output dial-fast.mp4

# Frame-exact cut (frames 74..121 at 30 fps) + looping GIF
lume clip model-01.mp4 --from-frame 74 --to-frame 122 --output dial.mp4
lume gif dial.mp4 --width 480 --fps 20 --output dial.gif
```

**Full speech edit with captions & fast render:**

```sh
lume init ./edits/demo ./recording.mp4 --target instagram-reels --lang en
lume inspect ./edits/demo --include-words --json
lume apply ./edits/demo ops.json --dry-run --json
lume apply ./edits/demo ops.json --json
lume rough ./edits/demo
lume serve ./edits/demo --open            # Live-reloads via SSE on agent edits
lume approve ./edits/demo all --revision 2
lume render ./edits/demo --fast           # Parallel HW-accelerated render + native ASS captions
lume approve ./edits/demo final --revision 3
lume export ./edits/demo
```

---

## Work with an AI Agent

> *"Find where the dial starts turning, keep a brief beat of the click before it moves, cut dead air, add clean captions, and export a vertical Reel plus a short silent GIF."*

| Your Setup | How to Connect |
| --- | --- |
| **Local coding agent** (Claude Code, Codex, Antigravity, Cursor, OpenCode) | Start a session after setup and ask it to use [lume-video/SKILL.md](lume-video/SKILL.md). The skill routes directly to the minimal guide for each goal instead of bloating context. Discover commands via `lume capabilities --json`. |
| **MCP client** | Run `lume connect` for read-only discovery, or `lume connect PATH --share-text --share-media --write` to scope MCP access to one collection or project. Supports native JSON plan objects, `lume_formats`, `lume_listen`, `lume_moments`, and `lume_clip`. See [SECURITY.md](SECURITY.md). |
| **Web chat without local files** | In the app, click **View prompt** → **Copy prompt for AI**, attach only the preview contact sheets you choose, then paste the returned JSON into **Paste AI plan**. [Portable planner skill](https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video-planner.zip) · [Plain text guide](https://github.com/aemwhozz/lume-video/releases/latest/download/Lume-for-AI.txt) |

---

## Key Workflows & Guides

| Workflow | Command / Guide |
| --- | --- |
| **Editing operations (`apply`)** | `lume guide operations` · [operations.md](lume-video/references/operations.md) |
| **Multi-clip collections & AI handoff** | `lume guide inbox` · [inbox.md](lume-video/references/inbox.md) |
| **Clips, GIFs & highlight detection** | `lume guide moments` · [moments.md](lume-video/references/moments.md) |
| **Native social framing & safe areas** | `lume formats --json` · `lume social PROJECT --targets ...` · [delivery.md](lume-video/references/delivery.md) |
| **Creative direction, brand kits, 3D & sound** | `lume direct` · `lume cues` · `lume guide creative` · [creative.md](lume-video/references/creative.md) |
| **Product demos & walkthroughs** | `lume showcase` · [showcase.md](lume-video/references/showcase.md) |
| **Reference video analysis** | `lume watch` · [watch.md](lume-video/references/watch.md) |
| **Editable NLE timelines** | `lume timeline PROJECT --format resolve\|premiere\|finalcut\|otio\|all` · [timeline.md](lume-video/references/timeline.md) |
| **Multilingual scripts, RTL & typography** | `lume fonts --title TEXT --lang TAG --json` · [languages.md](lume-video/references/languages.md) |

Full CLI reference and environment tuning flags (`LUME_ENCODER`, `LUME_WHISPER_BEAM`, `LUME_WHISPER_THREADS`, `--fast`, `--verify`) are documented in [GUIDE.md](GUIDE.md).

---

## Privacy, Security & Contributing

- **Local by default:** Media stays on your machine. External web capture, remote reference studies, paid generation quotes, and update checks are explicit opt-in actions. Read [SECURITY.md](SECURITY.md) for the full threat model and MCP permission flags.
- **Contribute or share feedback:** Star the repo if Lume helped you finish a video, [open an issue or share a film](https://github.com/aemwhozz/lume-video/issues/new/choose), or read [CONTRIBUTING.md](CONTRIBUTING.md). Keep private footage, transcripts, local session URLs, and credentials out of public issues.
