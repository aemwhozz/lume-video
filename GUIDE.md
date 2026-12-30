# Lume Video — CLI & Workflow Guide

Local, private video editor, CLI, MCP server, and agent skill. Everything runs on your machine by default.

## Quick Workflows

### 1. Quick Clip or GIF (No Project Needed)
```sh
lume moments video.mp4 --limit 3 --duration 4 --json
lume clip video.mp4 --start 10.2 --end 16.5 --fast --output highlight.mp4
lume clip video.mp4 --from-frame 74 --to-frame 122 --output exact.mp4
lume gif video.mp4 --start 10.2 --duration 2.5 --width 480 --fps 20 --output loop.gif
```

### 2. Multi-Asset Collection (`lume start`)
```sh
lume start --open
lume inbox COLLECTION --json
lume listen COLLECTION MEDIA_ID --json
lume assemble COLLECTION plan.json --dry-run --json
lume assemble COLLECTION plan.json --json
```

### 3. Project Editing (`init` -> `apply` -> `render` -> `export`)
```sh
lume init PROJECT raw.mp4 --target instagram-reels --lang en
lume inspect PROJECT --include-words --json
lume apply PROJECT ops.json --dry-run --json
lume apply PROJECT ops.json --json
lume rough PROJECT
lume serve PROJECT --open
lume approve PROJECT all --revision REV
lume render PROJECT --fast
lume approve PROJECT final --revision REV
lume export PROJECT
```

## Canonical Edit Operations (`lume apply`)
- `set`: update shot fields (`title`, `label`, `visual`, `asset`, `offset`, `motion`, `effect`, `placement`, `tint`, `captions`, `focus`, `grade`, `brightness`, `contrast`, `saturation`, `gamma`, `sharpen`, `gainDb`)
- `trim`: adjust `start` and/or `end` in source seconds
- `split`: split a shot at `at` seconds with `newId`
- `remove`: remove a shot by `id` or `anchor`
- `insert`: restore an unused source range `{id, start, end}`
- `correct`: fix a transcript word `{word, text}`
- `note`: add a review note `{id, text, at}`
- `style`: update project typography/colors/motion/captions
- `mix`: update audio voice profile (`original`, `clean`, `dialogue`, `speech`) and target `lufs` (`-24..-12` or `null`)

## Canonical Enums
- `motion`: `rise`, `slide`, `dissolve`, `static`
- `effect`: `natural`, `zoom-in`, `zoom-out`, `contrast`, `mono`
- `placement`: `top`, `left`, `center`, `right`
- `grade`: `original`, `natural`, `soft`, `warm`, `cool`, `silver`
- `mix.voice`: `original`, `clean`, `dialogue`, `speech`

## Speed & Quality Flags
- `lume clip --fast`: instant stream-copy (`-c copy`) cut without re-encoding
- `lume render --fast`: skips Playwright pre-render layout check; caption-only beats automatically render via native FFmpeg `libass` with zero browser launches
- `lume render --verify`: runs an extra full-file FFmpeg `-xerror` decode check
- `lume approve PROJECT all --revision N`: approves both `cut` and `board` in one step
- `lume approve PROJECT board --revision N --strict-copy`: enforces cliché copy linter as a hard gate
- `LUME_ENCODER=libx264|h264_nvenc|h264_amf|h264_mf|h264_videotoolbox`: override auto-probed hardware encoder
- `LUME_WHISPER_BEAM=1|5`, `LUME_WHISPER_THREADS=N`: tune Whisper speed vs accuracy

## Commands Discovery
- `lume capabilities --json`: full machine-readable CLI contract
- `lume formats --json`: native aspect ratios and safe areas
- `lume guide [TOPIC]`: read focused reference guides (`operations`, `inbox`, `moments`, `editing`, `hooks`, `styles`, `picture`, `sound`, `movement`, `creative`, `direction`, `direction-film`, `showcase`, `watch`, `timeline`, `delivery`, `audiences`, `languages`, `assistants`, `trends`)
- `lume connect [COLLECTION_OR_PROJECT] [--write] [--share-text] [--share-media]`: print MCP client configuration
- `lume doctor`: verify runtime binaries, Python, Chrome/Edge, and models
