# Nooncut 2.6.1

Nooncut combines a local browser-based video editor, a deterministic CLI, a scoped local MCP server, and a multi-agent skill. The primary tested platform is **Windows x64**, with experimental support on **Linux x64** and **Apple Silicon (macOS arm64)**. On Windows, the installer places the engine under `%LOCALAPPDATA%\LumeVideo` (and `~/.local/share/lume-video` on Linux/macOS). The `.agents/skills` folder is also discovered by Gemini CLI. Nooncut never installs background daemons or requires an account.

## Direction and Sound

For a new concept or visual review, run `nooncut guide creative`. Both the local UI and MCP help prepare a short style proof, while project and brand templates persist reusable choices. 3D study folders keep the scene script and working audio isolated. External generation providers remain strictly optional and are never installed or billed automatically by Nooncut.

## Evolving the Engine

- Run `nooncut version` to inspect the active version and source location. Use `nooncut ideas` and `nooncut idea "Suggestion"` to record general product ideas locally under `ideas/` (no suggestion automatically modifies the engine).
- Application files (`app/`) update independently from project media and user styles (`styles/`). Every editorial commit snapshots the previous revision in `history/`. Local history does not replace backups.
- Before modifying the engine:
  1. Reproduce the behavior on a synthetic temporary project.
  2. Implement the change, add tests under `tests/`, and run `npm run ci`.
  3. Validate audio/video output in a separate project and review both image and sound.
  4. Update `release.json`, `CHANGELOG.md`, and this release history.
  5. Build distributable packages via `node tools/package-skill.mjs <empty-dir>/nooncut`.
- Use `node install.mjs --update` from the updated source checkout to upgrade a local installation (replaced files are backed up automatically). Never test migrations directly on a real client project.

## Testing

```sh
npm run ci
node --test "tests/*.test.mjs"
node nooncut.mjs doctor
node tests/player.mjs TEST_PROJECT CAPTURES_DIR
```

Integration verification (`tests/workflow.mjs`) uses synthetic inputs: a recording with two spoken phrases separated by an intentional pause over silence, a synthetic brand kit (`plano.jpg`, `exemplo.mp4`, `brand.json`), a 120 BPM pulse WAV, and a short speech WAV. Set `LUME_TEST=1` for Remotion test rendering. No cloud credentials are required.

## Release History

See [CHANGELOG.md](CHANGELOG.md) for the full structured changelog.

- **2.6.1** — Telling speakers apart works again when Windows Smart App Control is on.
- **2.6.0** — The editor and the agent tell you when there is a new version, with one daily question to GitHub that you can turn off.
- **2.5.0** — Lume Video is now Nooncut. Projects, the `lume` command and agent connections made before keep working.
- **2.4.0** — Points to recorded music that is free to use, with the licence rules, and no longer asks for songs made in code.
- **2.3.2** — Caption boxes are one even colour, with no darker stripes between words or lines.
- **2.3.1** — The history shows the real length of films with overlapping transitions.
- **2.3.0** — Every film in one place, a visible history you can go back to, smaller projects and faster shot pictures.
- **2.2.2** — Your edits and the agent's no longer overwrite each other, the Timeline plays the film's real sound, and each screen uses one language.
- **2.2.1** — Sharp Timeline and rough cuts on Windows without NVENC or AMF, for new and existing projects.
- **2.2.0** — Guided creation and sounds that belong to the picture: a guided start with ready-made choices, a live Timeline that plays without rendering, one project per film, a live line between the app and the agent, 16 more transitions, 43 CC0 recordings, and tools to match, generate through the host and check sounds. Fixes blocky exports on Windows without NVENC or AMF.
- **2.1.0** — Timelines that match the render's timing and layout: transitions, positioned transparent overlays, J/L-cuts and crossfades now travel to Resolve, Premiere, Final Cut and OTIO. Fixes across timing with transitions, audio limiting, captions, B-roll sync, the editor and the local server, with 18 new regression tests.
- **2.0.0** — Major AGPL-3.0 open-source release: editorial engine v2 (non-chronological clip reordering, `repeat: true` hooks, word-by-word karaoke ASS captions, per-shot `speed` with `atempo`, automatic HDR → SDR tone-mapping, 3D `.cube` LUTs, `xfade`/`acrossfade` transitions, J/L-cuts, H.264/HEVC/AV1 + Linux VAAPI/QSV), 100% offline local AI (multilingual filler-word detection/cutting, RNNoise neural voice denoising, YuNet ONNX face-tracking auto-reframe, local speaker diarization, bilingual visual B-roll search), multi-track overlays (`pip`/`split-left`/`split-right`/`overlay`) & ducked SFX/voiceover `audioTracks`, WYSIWYG browser preview stage + NLE shortcuts, advanced MCP (`notifications/progress`, `resources`, `prompts`, localhost Bearer-authenticated Streamable HTTP), TypeScript definitions (`types/nooncut.d.ts`), zero-cost local CI (`npm run ci`), Dockerfile, and free one-line installers.
- **1.8.0** — 15x faster pipeline: auto-probed hardware H.264 encoding (`nvenc`, `amf`, `h264_mf`, `videotoolbox`), single-pass native FFmpeg `libass` captions, parallel beat rendering, `--fast` stream-copy clips, Whisper CUDA/VAD/beam defaults, transcript timestamp remapping across multi-clip assemblies, SSE live browser sync (`/events`), combined `approve all`, full English standardization, and lean goal-routed `SKILL.md`.
- **1.7.0** — Moment suggestions, phrase search, frame-exact MP4/GIF clips, granular MCP privacy flags (`--share-text`, `--share-media`, `--write`), manual update checks, supply-chain hash verification, portable web-chat planner (`agent_bundle.py`), and offline film gallery.
- **1.6.0** — Per-property animation keyframes, animated shape masks, video-inside-text, perspective ribbons, blend modes, cross-cut overlays, and Atelier frame navigation.
- **1.5.0** — Offline Atelier, 8 audience editorial profiles, 20 OFL typeface families with glyph coverage checks, target-specific hooks, and copy review linter.
- **1.4.0** — Layer-based film direction, synchronized split-video views, audio-reactive waveforms, visual cut proofs, and A/B comparisons.
- **1.3.0** — Product demo showcase mode, target-aware virtual camera, review notes, reference video studies (`nooncut watch`), and opt-in web discovery.
- **1.2.0** — Project-scoped stdio MCP (`2025-06-18`), speech inspection, dry-run batch `nooncut apply`, opening hook discovery, color grading, voice profiles, two-pass EBU R128 loudness normalization, and technical audits.
- **1.1.0** — Native social framing across 14 targets, safe-zone guides, per-target overrides, batch social exports, and verified GitHub release updates.
- **1.0.0** — Local non-destructive word-level editing, pause/repetition rough cuts, storyboard review, per-shot caching, brand kits, beat-grid alignment, dual render engines, ProRes masters, editable NLE timelines (Resolve, Premiere, Final Cut, OTIO), CLI, and multi-agent skill.
