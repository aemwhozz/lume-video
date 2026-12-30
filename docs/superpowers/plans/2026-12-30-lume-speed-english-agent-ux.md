# Lume Video Speed, Full-English & Agent UX Overhaul — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` (or `superpowers:subagent-driven-development`) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut end-to-end video editing & rendering time by 10×–20× (from ~40 min down to ~1–3 min), standardize the entire codebase/CLI/files/UI/enums/errors to English, and overhaul `SKILL.md` + MCP for goal-based progressive disclosure and zero-friction agent communication.

**Architecture:** Preserve Lume's zero-dependency Node.js core and strict local privacy/security boundaries (`privacy.mjs`) while replacing sequential CPU bottlenecks with: (1) GPU/VAD-accelerated single-pass transcription that reuses cached clip transcripts across `assemble()`, (2) hardware-probed FFmpeg encoding (`h264_nvenc` / `h264_amf` / `h264_mf` / `h264_videotoolbox` → `libx264` fallback), parallel worker pool execution, and native `libass` subtitle rendering (eliminating per-beat headless Chromium spawns for caption-only beats), (3) memoized file digests + SSE real-time UI sync + non-blocking approval options, and (4) 100% English canonical API/UI/files with backward-compatible enum normalization aliases for legacy Portuguese projects.

**Tech Stack:** Node.js 22.19+ ESM, Python 3.12 (`faster-whisper` 1.2.1), FFmpeg 9.1 (`libass`, `h264_mf`/`nvenc`/`amf`/`libx264`), Vanilla HTML/CSS/JS, `node:test`.

**Spec:** Based on audit [auditoria-lume-video.md](file:///C:/Users/amart/.gemini/antigravity/brain/4197183e-2294-49c5-9ee8-a207ee05fac7/auditoria-lume-video.md) and user requirements: (a) goal-based progressive disclosure in `SKILL.md`, (b) full English standardization across commands, folders, files, enums, UI, and errors, (c) dramatic speed optimization verified on Windows x64 (Intel Core Ultra 7 256V + Intel Arc 140V, 8 cores).

## Global Constraints

- **Node.js >= 22.19, zero new npm runtime dependencies** (use built-in `node:*` modules).
- **Security invariants preserved:** `privacy.mjs` path containment (`scoped`), offline child env (`childEnv`), FFmpeg `inputPolicy`, loopback-only HTTP + CSRF/token checks remain intact.
- **Backward compatibility for existing projects:** Legacy Portuguese enum values (`subir`, `deslizar`, `dissolver`, `fixo`, `aproximar`, `afastar`, `contraste`) normalize cleanly to canonical English enums (`rise`, `slide`, `dissolve`, `static`, `zoom-in`, `zoom-out`, `contrast`) when reading existing `cuts.json` / `direction.json`.
- **All tests pass** (`npm test`) and **Snyk Code Scan (`snyk_code_scan`) reports 0 new issues** before finishing.

## Review Focus

1. **Broken HW encoders on specific GPUs (verified empirically: `h264_qsv` fails on Intel Arc 140V with `Invalid FrameType:0` while `h264_mf` succeeds):** `hwaccel.mjs` MUST run a real 1-frame encode smoke test and fall back cleanly to `libx264` if any candidate fails.
2. **Windows `libass` filter path escaping:** FFmpeg's `ass=` filter breaks on unescaped Windows drive colons (`C:\...`) and backslashes unless escaped (`C\\:/path/to/sub.ass` or relative `cwd` filename).
3. **Remapped transcripts in `assemble()` with offset/trimmed/multi-clip shots:** Word timestamps from `cache/<id>.words.json` must be sliced to `[shot.start, shot.start + shot.seconds)` and shifted to the assembled timeline clock without negative or out-of-range times.
4. **Windows `renameSync` transient locks & NTFS case-insensitivity:** Atomic writes must retry briefly on `EPERM`/`EBUSY`, and `realpathSync` containment checks must compare normalized lowercase paths on `win32`.
5. **Legacy Portuguese project JSON & MCP string `plan` compatibility:** Existing tests/projects sending legacy enum names or stringified MCP `plan` must keep working without breaking.

---

### Task 1: Fast Whisper Transcription & Zero Double-Transcribe

**Files:**
- Modify: `transcribe.py`
- Modify: `core.mjs` (`init`)
- Modify: `inbox.mjs` (`listen`, `assemble`, new exported `remapTranscript`)
- Test: `tests/transcribe-remap.test.mjs` (new)

**Interfaces:**
- Produces: `remapTranscript(steps, byId, root, fps = 30)` in `inbox.mjs` returning `{ language, words } | null` (when all spoken video/audio shots have cached transcripts in `cache/<id>.words.json`).
- `transcribe.py` accepts optional flags `--beam N` (default `1`), `--threads N` (default `min(cpu_count, 8)`), `--no-vad` (default `vad_filter=True`), `--device auto|cpu|cuda`.

- [ ] **Step 1:** Write failing unit tests in `tests/transcribe-remap.test.mjs` covering multi-shot timestamp remapping, trimmed offsets, muted shots, missing cache fallback (`null`), and `transcribe.py` CLI flag parsing/help.
- [ ] **Step 2:** Run `node --test tests/transcribe-remap.test.mjs` and confirm failure.
- [ ] **Step 3:** Update `transcribe.py` to auto-detect CUDA (`ctranslate2.get_cuda_device_count() > 0`), default `cpu_threads = min(os.cpu_count() or 4, 8)`, enable `vad_filter=True`, default `beam_size=1` (with `--beam 5` option for high-accuracy mode), and support optional `--pcm` file to avoid duplicate FFmpeg audio decode.
- [ ] **Step 4:** Implement `remapTranscript()` in `inbox.mjs` and wire `assemble()` to pass remapped words to `init()` via `--words` (skipping redundant Whisper execution when cached transcripts already exist). Also share decoded PCM or avoid redundant work in `core.mjs` `init()`.
- [ ] **Step 5:** Run `npm test` and verify all tests pass.

---

### Task 2: Hardware Encoder Probe, Async Worker Pool, Memoized Digests & Fast Excerpt

**Files:**
- Create: `hwaccel.mjs`
- Modify: `core.mjs` (`runAsync`, `videoAsync`, `mapPool`, `fastDigest`, Windows `renameSync` retry, case-insensitive `realpathSync`, `init` faster preview/stills)
- Modify: `excerpt.mjs` (`frameRange` fast seek, optional `--fast` stream-copy, `renameSync`)
- Test: `tests/perf-core.test.mjs` (new)

**Interfaces:**
- Produces in `hwaccel.mjs`: `detectEncoder(ff, rt)` returning `{ encoder, args(mode, opts) }` cached in `path.join(rt, 'hwaccel.json')`. Tests candidates in order (`h264_nvenc`, `h264_amf`, `h264_mf`, `h264_videotoolbox`, `libx264`) with a real 1-frame encode verifying exit 0 and `nb_frames`.
- Produces in `core.mjs`: `runAsync(bin, args, cwd, raw)`, `videoAsync(args, cwd, raw)`, `mapPool(items, concurrency, fn)`, `fastDigest(file)` (stat-memoized SHA-256 by `size + mtimeMs`, with `digest(file)` kept for strict final export checks).

- [ ] **Step 1:** Write failing tests in `tests/perf-core.test.mjs` verifying `mapPool` concurrency & order preservation, `fastDigest` cache hit & invalidation on file edit, `hwaccel` smoke-test fallback behavior, and `excerpt` `--fast` / frame-range accuracy.
- [ ] **Step 2:** Run `node --test tests/perf-core.test.mjs` and confirm failure.
- [ ] **Step 3:** Implement `hwaccel.mjs` and update `core.mjs` (`runAsync`, `videoAsync`, `mapPool`, `fastDigest`, Windows `renameSync` retry, case-insensitive Windows `realpathSync`, parallel `refresh` stills). Use `fastDigest` inside `fingerprints()` (deduplicated per file path!).
- [ ] **Step 4:** Update `excerpt.mjs` to optimize `frameRange()` (use `-read_intervals` / approximate input `-ss` before exact frame trim), use `fs.renameSync` instead of copy+unlink, and support `--fast` (`-c copy`) mode.
- [ ] **Step 5:** Run `npm test` and verify all tests pass.

---

### Task 3: Native FFmpeg ASS Captions & Parallel Single-Pass Beat Rendering

**Files:**
- Create: `ass.mjs`
- Modify: `motion.mjs` (`needsBrowserOverlay`, `overlayAsync`, GPU/workers unlock for HyperFrames, single-bundle reuse for Remotion)
- Modify: `render.mjs` (parallel `render()` with `mapPool`, native `ass=` caption filter for caption-only beats, merged video+audio single FFmpeg pass per beat, `fastDigest` for cache checks, `--verify` opt-in for full `-xerror` decode on `rough`)
- Modify: `preview.mjs` (cache hit check before launching Playwright!)
- Modify: `audit.mjs` (cache hit check in `frame()`)
- Modify: `watch.mjs` (cache hit check before re-running `watch.py`)
- Modify: `social.mjs` (skip redundant re-encode in `variant()` when `render()` already produced the exact layout & fits size limits)
- Test: `tests/ass-render.test.mjs` (new)

**Interfaces:**
- Produces in `ass.mjs`: `assColor(hex, alpha)`, `buildAss(props)` returning valid ASS v4+ script matching Lume's font, size, color, background box, safe margins, and alignment.
- `render(p, engine, master, layout, opt)` becomes `async` (update callers in `lume.mjs`, `bridge.mjs`, `inbox.mjs`, `social.mjs`, `tests/`).

- [ ] **Step 1:** Write failing tests in `tests/ass-render.test.mjs` testing `assColor`, `buildAss` (escaping special ASS chars, RTL/LTR text, safe-box margins, multi-phrase timing), `needsBrowserOverlay` routing (caption-only → `false`, title/label/logo → `true`), and `preview`/`frame` cache hit behavior.
- [ ] **Step 2:** Run `node --test tests/ass-render.test.mjs` and confirm failure.
- [ ] **Step 3:** Implement `ass.mjs`, update `motion.mjs` and `render.mjs` (async parallel beats via `mapPool`, single FFmpeg pass for video+audio+ASS captions, hardware-probed encoder for `rough`/`preview`, cached `fastDigest`, skip `-xerror` full decode on `rough`).
- [ ] **Step 4:** Add cache hit checks to `preview.mjs`, `audit.mjs`, `watch.mjs`, and eliminate redundant re-encode in `social.mjs`. Update all `render()` callers to `await render(...)`.
- [ ] **Step 5:** Run `npm test` and verify all tests pass.

---

### Task 4: Streamlined Workflow Gates, Race Fix & Real-Time UI Sync (SSE)

**Files:**
- Modify: `core.mjs` (`commit` atomic write before `refresh`, `approve` supports `'all'` and non-blocking copy warnings unless `--strict-copy`)
- Modify: `lume.mjs` (add `--fast` on `render`, `--strict-copy` on `approve`)
- Modify: `server.mjs` (add `GET /events` SSE stream watching `edit/cuts.json`, remove synchronous `refresh(p)` from `GET /state`, remove duplicate `open()` on POST)
- Modify: `desk.mjs` (add `GET /events/:id` SSE stream)
- Modify: `ui/ui.js` (subscribe to SSE `/events` for instant agent sync; stop 60fps `requestAnimationFrame` idle loop when video is paused; add "Approve All / Quick Render" option)
- Modify: `ui/desk.js` (subscribe to SSE `/events/:id` with polling fallback)
- Test: `tests/workflow-sync.test.mjs` (new)

- [ ] **Step 1:** Write failing tests in `tests/workflow-sync.test.mjs` covering `approve(p, 'all', rev)`, non-blocking cliché warning on `approve board`, `commit()` revision write order, and `server.mjs` `/events` SSE endpoint.
- [ ] **Step 2:** Run `node --test tests/workflow-sync.test.mjs` and confirm failure.
- [ ] **Step 3:** Implement changes in `core.mjs`, `lume.mjs`, `server.mjs`, `desk.mjs`, `ui/ui.js`, `ui/desk.js`.
- [ ] **Step 4:** Run `npm test` and verify all tests pass.

---

### Task 5: Full English Standardization (Files, Commands, Enums, Errors, Prompts, UI)

**Files:**
- Rename / Replace: `Abrir.cmd` → `Open.cmd`, `abrir.mjs` → `open.mjs`, `Instalar.cmd` → `Install.cmd`, `GUIA.md` → `GUIDE.md`, `REFERENCIAS.md` → `REFERENCES.md`, `tools/COMECA-AQUI.md` → `tools/START-HERE.md` (update `release.json` and `tools/package-skill.mjs`, `Lume-for-AI.txt`)
- Modify: `core.mjs`, `agent.mjs`, `inbox.mjs`, `creative.mjs`, `assistants.mjs`, `audiences.mjs`, `copy.mjs`, `layouts.mjs`, `finish.mjs`, `render.mjs`, `excerpt.mjs`, `social.mjs`, `timeline.mjs`, `server.mjs`, `desk.mjs`, `bridge.mjs`, `privacy.mjs`, `lume.mjs`, `install.mjs`, `updates.mjs`, `watch.mjs`, `compare.mjs`, `showcase.mjs`, `studio.mjs`, `extras.mjs`, `ui/index.html`, `ui/ui.js`, `ui/desk.html`, `ui/desk.js`
- Update: `tests/*.test.mjs` assertions matching new English messages/enums + add legacy PT alias compatibility tests.

**Interfaces:**
- Canonical English enums:
  - `motions = ['rise', 'slide', 'dissolve', 'static']` (aliases: `subir→rise`, `deslizar→slide`, `dissolver→dissolve`, `fixo→static`)
  - `effects = ['natural', 'zoom-in', 'zoom-out', 'contrast', 'mono']` (aliases: `aproximar→zoom-in`, `afastar→zoom-out`, `contraste→contrast`)
- Structured `LumeError(code, message, hint)` in `core.mjs` / `agent.mjs` replacing Portuguese regex matching in `agentError()`.
- Unified naming: `collection` (`lume-inbox.json`) vs `project` (`project.json`), outputs `compare.html` and `.guide.jpg`.

- [ ] **Step 1:** Add English enum normalization + `LumeError` tests in `tests/english-standard.test.mjs`.
- [ ] **Step 2:** Rename Portuguese root/tool files and update `release.json`, `tools/package-skill.mjs`, `README.md`.
- [ ] **Step 3:** Convert canonical enums, error messages, prompts (`inbox.mjs`, `creative.mjs`, `assistants.mjs`, `audiences.mjs`, `copy.mjs`, `layouts.mjs`), and both UIs (`ui/index.html`, `ui/ui.js`, `ui/desk.html`, `ui/desk.js`) to clean English while keeping transparent legacy PT enum normalization.
- [ ] **Step 4:** Update existing test expectations to English and run `npm test` (100% pass).

---

### Task 6: Goal-Based Lean `SKILL.md` & Ergonomic Unified MCP

**Files:**
- Modify: `lume-video/SKILL.md`
- Modify: `agent.mjs` (add `'direction'` to `topics`, update `contract` to canonical English enums & single `apply` workflow)
- Modify: `bridge.mjs` (accept native JSON object for `plan` + string fallback; multi-token map instead of single `let last`; expose `lume_formats`, `lume_listen`, `lume_clip`, `lume_gif`, `lume_moments` in appropriate scopes; optional `project` version targeting from collection MCP)
- Modify: `privacy.mjs` (`publicError` preserves safe structured validation/error messages for local agents while redacting paths/secrets)
- Test: `tests/agent.test.mjs` & `tests/mcp-ergonomics.test.mjs` (new)

- [ ] **Step 1:** Write failing tests in `tests/mcp-ergonomics.test.mjs` for `lume guide direction`, native object `plan` in `lume_inbox_preview`/`lume_inbox_assemble`, concurrent change tokens, `lume_formats` in project scope, and actionable `publicError` redaction.
- [ ] **Step 2:** Run `node --test tests/mcp-ergonomics.test.mjs` and confirm failure.
- [ ] **Step 3:** Rewrite `lume-video/SKILL.md` (~3–4 KB) with a crisp **Goal → Reference** routing table (agents ONLY read references matching the user's stated goal), single canonical edit contract (`lume apply`), and zero redundant pre-read chains.
- [ ] **Step 4:** Update `agent.mjs`, `bridge.mjs`, and `privacy.mjs`.
- [ ] **Step 5:** Run `npm test` and verify all tests pass.

---

### Task 7: Verification, Snyk Security Scan & Real End-to-End Speed Benchmark

- [ ] **Step 1:** Run full test suite (`npm test`) and verify 0 failures.
- [ ] **Step 2:** Run `snyk_code_scan` across the repository and fix any newly introduced security findings, re-scanning until clean.
- [ ] **Step 3:** Run an end-to-end synthetic benchmark (generate a 30s multi-cut spoken video → `init` → `apply` cuts + captions → `rough` → `render` → `clip`) and record actual timings before/after.
