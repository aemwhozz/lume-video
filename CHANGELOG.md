# Changelog

All notable changes to **Lume Video** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

---

## [2.0.0] - 2026-12-30

### Added
- Official GNU Affero General Public License v3.0 (`LICENSE`) with dual-licensing notice for commercial / proprietary integrations.
- Local CI suite (`npm run ci` via `tools/ci.mjs`) and optional `pre-push` Git hook (`npm run hooks:install`) for zero-cost offline verification.
- Official headless Linux `Dockerfile` and `.dockerignore` for local Linux testing and automated CI/server pipelines.
- Free one-line installers (`install.ps1` for Windows, `install.sh` for macOS/Linux), `uv` automatic Python 3.12 provisioning in `install.mjs`, and packaging manifests for Homebrew (`packaging/homebrew/lume-video.rb`) and Scoop (`packaging/scoop/lume-video.json`).
- **Editorial Engine v2.0:**
  - Non-chronological clip reordering (`reorder` op + UI move buttons) and explicit hook duplication (`insert` with `index` and `repeat: true`) while preserving accidental-overlap protection.
  - Native FFmpeg `libass` word-by-word karaoke caption styles (`captionStyle`: `classic`, `karaoke`, `pill`, `pop`).
  - Per-shot speed control (`speed`: `0.25..4.0`) with automatic FFmpeg `setpts` + chained `atempo` audio pitch/tempo sync.
  - Automatic HDR → SDR tone-mapping (`zscale` + `tonemap=hable`) for iPhone/camera PQ/HLG footage, plus 3D LUT (`.cube`) support via `lut` in `references/`.
  - Per-cut video/audio transitions (`xfade` / `acrossfade`: `fade`, `dissolve`, `wipeleft`, `wiperight`, `slideleft`, `slideright`) and J-cuts / L-cuts (`audioLead` / `audioTrail`).
  - Modern codec support (`--codec h264|hevc|av1` / `LUME_CODEC`) and Linux VAAPI/QSV hardware acceleration in `hwaccel.mjs`.
- **Local AI Intelligence (100% Offline, Free):**
  - Multilingual filler-word detection (`lume fillers`, MCP `lume_fillers`) and optional automatic cutting (`lume init --cut-fillers`).
  - Local neural voice denoising (`mix.voice = "neural"`) powered by FFmpeg `arnndn` + bundled CC0 RNNoise model (`models/rnnoise-sh.rnnn`, SHA-256 verified, with spectral fallback).
  - Local face-tracking auto-reframe (`lume reframe`, MCP `lume_reframe`, `reframe.py`) powered by bundled MIT OpenCV YuNet ONNX (`models/yunet-face.onnx`, SHA-256 verified) with zero-download motion/saliency fallback and EMA smoothing.
  - Offline speaker diarization (`--diarize`, `--speakers N` in `transcribe.py` + `lume init`) using `librosa` MFCC embeddings + `scikit-learn` cosine clustering, with automatic speaker color tinting in `ass.mjs`.
  - Offline visual B-roll indexer and bilingual (EN/PT) search (`lume index`, `lume find-broll`, MCP `lume_find_broll`, `broll_index.py` + `broll.mjs`) with incremental SHA-256 caching and strict MCP `shareText` privacy enforcement.
- **Multi-Track, WYSIWYG Preview, Advanced MCP & Developer Ergonomics:**
  - Multi-track video overlays (`overlays`: `pip`, `split-left`, `split-right`, `overlay` with custom box & opacity) and multi-track SFX/voiceover audio (`audioTracks` with optional sidechain `duck`) across `apply`, `render.mjs`, and NLE exports (`V4 · Overlays`, `A3 · SFX & Voiceover` in `timeline.mjs`).
  - Live WYSIWYG browser preview stage in the web editor (`ui/index.html`, `ui/ui.css`, `ui/ui.js`, `server.mjs`): real-time captions (karaoke + speaker colors), titles/labels, toggleable target safe-zone guides, CSS grade approximation, live B-roll image preview, and pro NLE shortcuts (`J`/`K`/`L`, `I`/`O`, `S`, `←`/`→`).
  - Advanced MCP server (`bridge.mjs`, `lume.mjs`): `notifications/progress` for long-running operations, MCP `resources` (`lume://project/state`, `lume://project/transcript`, `lume://guide/*`, etc.), reusable `prompts` (`rough-cut`, `social-reel`, `extract-highlights`, `podcast-polish`), and localhost-only Bearer-authenticated Streamable HTTP transport (`lume mcp --http`).
  - Added `jsconfig.json` and `types/lume.d.ts` TypeScript/JSDoc contract definitions.

### Fixed
- Fixed A/V duration drift on silent multi-beat renders by generating a single continuous exact-sample silent audio stream (`anullsrc` + `atrim=end_sample` + `-t duration`) instead of concatenating per-beat silent WAV files.

### Changed
- Completed English standardization across `SECURITY.md`, `app-info.md`, `DESIGN.md`, `CONTRIBUTING.md`, `lume-video/references/operations.md`, and core engine error messages (preserving full backwards compatibility for legacy Portuguese enum aliases).

---

## [1.8.0] - 2026-12-30

### Added
- Auto-probed hardware H.264 acceleration (`h264_nvenc`, `h264_amf`, `h264_mf`, `h264_videotoolbox`, with `libx264` fallback) via `hwaccel.mjs`.
- Single-pass native FFmpeg `libass` captions (`ass.mjs`) with zero headless browser overhead on caption-only beats.
- Parallel multi-beat rendering (`mapPool`) and fast stream-copy clip extraction (`lume clip --fast`).
- Multi-clip transcript timestamp remapping (`inbox.mjs`) so spoken assets are never transcribed twice.
- Real-time Server-Sent Events (`/events`) sync between CLI/MCP agent edits and the local web editor.
- Combined `lume approve PROJECT all --revision N` gate and `--fast` / `--verify` render flags.
- Lean, goal-routed `lume-video/SKILL.md` and improved MCP collection/project ergonomics (`lume_formats`, `lume_moments`, `lume_clip`, native JSON plan objects).

### Changed
- Standardized canonical editing enums (`motion`, `effect`, `placement`, `grade`, `mix.voice`), CLI docs (`GUIDE.md`), launchers (`Install.cmd`, `Open.cmd`), and UI to English with seamless legacy alias normalization.
- Upgraded `transcribe.py` defaults to automatic CUDA detection, dynamic CPU threading, Silero VAD silence skipping, and `beam_size=1`.

---

## [1.7.0]

### Added
- Moment suggestion (`lume moments`), phrase search, and time- or frame-exact MP4/GIF clip extraction (`lume clip`, `lume gif`).
- Granular MCP privacy boundaries (`--share-text`, `--share-media`, `--write`), default-off transcript sharing, manual update checks, and SHA-256 verified dependency/update installation.
- Assistant selector, portable web-chat planner package (`agent_bundle.py`), project-free discovery, and collection-scoped MCP assembly.
- Offline gallery and showcase film suite (`docs/GALLERY.md`).

---

## [1.6.0]

### Added
- Per-property keyframe animation channels, animated shape masks, video-inside-text masking, perspective ribbons, blend modes, and cross-cut continuous overlays.
- Frame-by-frame navigation and multi-treatment controls in Atelier (`lume studio`).

---

## [1.5.0]

### Added
- Offline Atelier (`studio.mjs`), 8 editorial audience profiles, 20 OFL-licensed typeface families with script/RTL glyph coverage checks, target-specific opening hooks, and cliché copy linter (`copy.mjs`).

---

## [1.4.0]

### Added
- Layer-based film direction (`direction.mjs`), synchronized split-video views, audio-driven waveform generation, visual cut proofs, and A/B edit comparisons (`compare.mjs`).

---

## [1.3.0]

### Added
- Product demo & app walkthrough mode (`lume showcase`), target-aware virtual camera, timecoded review notes, reference video study (`lume watch`), and optional opt-in web capture.

---

## [1.2.0]

### Added
- Local stdio MCP server (protocol `2025-06-18`) scoped per project with dry-run `changeToken` commits.
- Speech-based inspection (`lume inspect`), batch `lume apply`, opening hook discovery (`lume hooks`), color grading presets, voice EQ/denoise profiles, two-pass EBU R128 loudness normalization, and technical QA audits (`lume audit`).

---

## [1.1.0]

### Added
- Native multi-target social framing and safe-zone guides across 14 destinations (`lume formats`, `lume social`), per-target shot overrides, and GitHub release distribution with self-update verification.

---

## [1.0.0]

### Added
- Initial release: local non-destructive word-level video editing, pause/repetition rough cuts, storyboard review, per-shot caching, brand kit extraction, beat-grid music alignment, dual rendering engines (Hyperframes / Remotion), ProRes master export, editable NLE timeline export (Resolve `.otioz`, Premiere `.xml`, Final Cut `.fcpxml`, `.otio`), CLI, and agent skill.
