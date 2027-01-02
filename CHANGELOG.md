# Changelog

All notable changes to **Nooncut** are documented in this file. Versions up to 2.4.0 were published as **Lume Video**.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

---

## [2.6.1] - 2027-01-02

### Added
- A way to support the project, on the project page, in the README and with the Sponsor button on GitHub.

### Fixed
- Telling speakers apart (`--diarize`) no longer stops when Windows Smart App Control blocks a scikit-learn file. It groups voices with SciPy, by the same method.

---

## [2.6.0] - 2027-01-02

### Added
- **Notice of new versions.** The editor shows a small card, and your agent tells you, when there is a newer Nooncut. Nothing is installed until you run `nooncut update`.

### Changed
- Nooncut asks GitHub once a day for the latest version number while the editor or the MCP server is open. It sends no project data. It used to ask only when told to. Set `LUME_NO_UPDATE_CHECK=1` to turn it off.
- Links point to the new address of the project, `github.com/aemwhozz/nooncut`.

---

## [2.5.0] - 2027-01-02

### Added
- **Name and logo** (`TRADEMARK.md`): what anyone can do with the name Nooncut and its logo, and when to ask. The license of the code is still AGPL-3.0.
- **Contributor agreement** (`CLA.md`): contributors keep their copyright, their work stays under AGPL-3.0, and the maintainer can also offer it under other licenses.

### Changed
- **Lume Video is now Nooncut.** The logo is the same. The command is `nooncut`, the skill is `nooncut` and the MCP tools start with `nooncut_`.
- The films, the recordings of the editor and the pictures in the docs show the new name.
- The page with the films is now at [nooncut.eu](https://nooncut.eu/).

### Fixed
- The header of the editor stays on one line in a window 1280 px wide, in English and in Portuguese, and no longer runs off the side of a narrow window.
- The installer tries a download again when the connection drops halfway. It used to stop, and setup had to be started over.

### Kept
- Projects and collections open as before, and `Videos/Lume` stays your folder if you already have it.
- An installed `lume` command, agent connections to `lume.mjs`, `lume_` tool names, `lume://` addresses and `LUME_` settings still work.
- The installer moves the old skill to `retired` inside the install folder. If you changed that skill, it stays where it is.

---

## [2.4.0] - 2027-01-02

### Added
- **Recorded music, free to use.** `lume tracks [WORDS]`, and `lume_tracks` in MCP, give search links for CC0 music, artists to start with and the licence rules. Lume contacts no site.

### Changed
- The guides, the brief and the direction page send assistants to recorded music. They used to ask for a song made with audio tools, which ended in synthesised notes.
- The film that presents Lume has music: Happy Dance by HoliznaCC0, under CC0. Its transitions land on the beat.

---

## [2.3.2] - 2027-01-02

### Fixed
- **Caption boxes** are one even colour. Karaoke and pill captions showed darker stripes between words, and two line captions a darker strip between the lines.

---

## [2.3.1] - 2027-01-01

### Fixed
- **History** shows the real length of each version. Films with overlapping transitions looked longer than they are.

---

## [2.3.0] - 2027-01-01

### Added
- **All films in one place.** The app lists every film with its picture, length, state and size. Films can be renamed, duplicated, archived and sent to the recycle bin. Films made outside the library appear after they are opened once.
- **History in the editor.** Every version shows what changed, when, and whether it was you or the agent. Any of them can be brought back, and Undo returns to what you had.
- `lume projects`, `lume history` and `lume clean`, also for agents.

### Changed
- **Projects take less space.** After an export, Lume removes cached files that the current film and the previous export do not need. Originals, exports and history are never touched.
- **Long films open and split faster.** Shot pictures come from the light editor copy, several at once. In a 5-minute video, 300 shots took 11 s instead of 53 s.

### Fixed
- A sound brought back with Undo is heard at once, without saving first.

---

## [2.2.2] - 2027-01-01

### Fixed
- **Undo no longer erases the agent's work.** It takes back what you did and keeps what the agent did.
- **Unsaved edits survive an update from the agent.** Both are joined when you save. If you both changed the same thing, yours stays and the app says so. Nothing is approved or exported before you have seen the joined film.
- **Very quiet sounds and sounds that start late** are brought in properly. An empty file is never added.
- **The Timeline shows the right moment of B-roll** in shots with a changed speed.
- **The clock no longer jumps back** when a sound device is slow to start.
- **The Timeline plays shot gain above 0 dB, ducking, voice treatment and sound that crosses a cut.** Noise removal is still heard only in the exported video.
- **A sound after the end of the film** is shown at the edge of the Timeline and reported to the agent.
- **Each screen is in one language,** Portuguese or English, following the browser.
- Unread messages to the agent are never dropped. `lume serve` prints only its address. Pages no longer log an icon error.

---

## [2.2.1] - 2027-01-01

### Fixed
- **Blocky picture in the Timeline and in rough cuts on Windows without NVENC or AMF:** both still used the generic Windows encoder. They now use x264, which looked better and was faster on the film tested.
- Projects up to two minutes long get a sharp copy the next time the editor opens. In longer ones, `lume replace` with a new take redraws it.

### Changed
- The home page shows the live Timeline and explains how to keep one project per film and match sounds to the picture.

---

## [2.2.0] - 2027-01-01

### Added
- **Guided start for people without a direction** (`brief.mjs`): `lume brief`, the read-only `lume_brief` MCP tool, a `start` MCP prompt and a **Not sure what to make?** button in the desktop app.
  - At most three rounds of ready-made options, with "decide for me" on every choice. Known answers are skipped and delegated ones are listed as assumptions.
  - Three ideas that differ in concept, one of them recommended, then a timed plan with look, palette, fonts, transitions, sound effects and a first test. 16 film types, 8 looks and 13 concepts, in English and European Portuguese.
  - The skill, the planner skill and the prompts copied from the app now tell assistants to offer buttons or numbered options instead of open questions.
- **The app and the agent now talk to each other** (`live.mjs`), only on this computer:
  - **Send to agent** in the collections app and in the editor delivers the brief, target, direction, note and selected shot. Approvals made in the editor are delivered too. Agents receive them with `lume wait` or the `lume_messages` MCP tool, without copy and paste.
  - The app shows when an agent is connected and what it is doing, from long commands and from `lume say`.
  - The skill asks agents to open Lume at the start. See `lume guide live`.
- **Original sound effects** (`sfx.mjs`): `lume sfx` and the write-enabled `lume_sfx` MCP tool synthesise ten effects locally, without samples or licences, and return `peakAt` for exact sync.
- **16 more transitions**: `fadeblack`, `fadewhite`, `wipeup`, `wipedown`, `slideup`, `slidedown`, `smoothleft`, `smoothright`, `smoothup`, `smoothdown`, `circleopen`, `circleclose`, `radial`, `zoomin`, `hblur` and `pixelize`.
- **A live Timeline** is now the first screen of the editor (`ui/play.js`). It plays the film as it stands, with shots, joins, overlays, captions, music and every sound, without rendering.
  - Changes made by an agent appear in the open page at the same moment of the film, and what changed is highlighted.
  - Sounds show their waveform and can be dragged. Joins, volumes and titles can be edited beside the picture. A request to the agent carries the moment and the selected shot or sound.
  - **Export video** approves and renders only when a person asks for it. Older review renders move to `cache`, so `exports` holds only what you meant to keep.
- **One project per film:** `lume replace PROJECT NEW_TAKE.mp4` puts new footage under the same cuts, joins and sounds. The previous take stays in `raw`. The skill and the guides now ask agents to keep changing one project and to export at the end.
- **Caption style per shot:** `captionStyle` is accepted in `set`, over the style of the project.
- **Composition rules in the guides:** use the whole frame, make the word part of the picture and let one thing turn into the next. Text on one side and an image on the other is no longer a default. Real recordings come before synthetic effects.
- **Five new films in the gallery**, each reproducible with `examples/studies.mjs`: a morph, every transition, ten sounds, a year of daylight and a day at the sea. The sounds are 43 excerpts of CC0 recordings in `examples/sounds`.
- **Agents now learn the whole of Lume** from one guide, `craft`: which tool suits each need, how to raise a request without changing it, and a pass over frames, joins and sound before showing a film. The skill, the MCP sessions and `lume brief` point to it.
- **Creative prompts in `inspect`:** `craft` measures repeated layouts, side-by-side framing, identical joins, missing designed sound, captions or voice mix. They never block an edit.
- **Real sounds ship with Lume:** `lume sounds`, `lume sounds add` and the `lume_sounds` and `lume_sound_add` MCP tools search and place 43 CC0 recordings with their exact hit.
- **Sounds that belong to the picture:** every sound can say what on screen makes it (`cue`), and `inspect` lists the ones that do not.
  - `lume sounds match` and `lume_sound_match` start from what is seen at each moment. They return recordings that fit, with what the picture must contain, and a request ready for a sound model of the host. Lume contacts no service.
  - `lume sounds bring`, or `file` in `lume_sound_add`, prepares a generated, recorded or downloaded sound: silent head, level and exact hit.
  - `lume sounds check` and `lume_sound_check` put the picture at the loudest instant of every sound on one sheet.
  - In the Timeline, a selected sound shows its source and has **Doesn't fit the picture**, which sends the exact moment to the agent.
- **Seven guides**: `brief`, `concept`, `look`, `transitions` (including morphs), `effects` and `soundscape`, with sources, and `live`.

### Fixed
- **Blocky exports on Windows without NVENC or AMF:** finished renders used the generic Windows encoder at a fixed 12 Mbps, which broke fast motion into blocks. They now use x264; drafts keep the fast encoder.
- `replaceSource` now saves the project it changes and puts the old take back if the new one cannot be stored.

---

## [2.1.0] - 2026-12-30

### Added
- **NLE timelines now match the timing and layout of the Lume render** (`timeline.mjs`, `interchange.mjs`):
  - Shots overlap at transitions, so the exported duration, overlays, extra audio, markers and captions line up with the finished film.
  - `fade` and `dissolve` between plain shots become native, editable cross dissolves in OTIO/OTIOZ, Premiere XML and FCPXML.
  - Wipes, slides and any transition that touches B-roll or graphics are rendered on a separate `V3 · Transitions` track, above a hard cut you can go back to.
  - Overlays keep their position, size, opacity and source transparency as ProRes 4444 clips. Full-frame opaque overlays stay ProRes 422 HQ.
  - J-cuts, L-cuts and crossfades are exported as overlapping dialogue clips, on an extra dialogue track when needed.
  - `timeline.json` lists every transition and overlay.

### Fixed
- **Timing with transitions:** `inspect`, `apply`, `fillers`, `summary`, review audits, music alignment and the editor reported shot times and durations as if transitions did not overlap.
- Music alignment ignored shot speed and could run into footage used by a reordered shot.
- Rough cuts were not rebuilt after changing a shot's focal point.
- The audio limiter raised loud mixes back to 0 dBFS. It now holds the intended ceiling.
- `SKILL.md` listed `cut` as a transition value. The valid value is `none`.
- Long caption lines could run past the safe margins instead of wrapping.
- Still previews failed on projects with a 3D LUT and ignored shot speed. The safe-area check now reserves the entry travel of rising and sliding titles.
- B-roll stills ignored the chosen offset, and the B-roll index ignored rotation metadata from phones.
- Splitting a shot left its L-cut tail on the first half. In the editor, notes also stayed on the wrong half.
- In the editor, trimming the start of a shot or removing words now moves its video B-roll by the same amount. Removing a word in the middle of a shot keeps the look, B-roll and notes on the second half.
- Silent footage could end in a clip too short to be valid.
- Audio-only files are refused with a clear message.
- Timeline export failed when an overlay was longer than its media, and could place notes on the wrong shot.
- The local server supports suffix byte ranges and empty files, and refuses a second change that was still uploading when another task started.
- In collections, previewing an excerpt while the video was already playing ran past its end. A project that fails to open no longer stays selected.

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
