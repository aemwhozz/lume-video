# Nooncut — CLI & Workflow Guide

Local, private video editor, CLI, MCP server, and agent skill. Everything runs on your machine by default.

## Quick Workflows

### 1. Quick Clip or GIF (No Project Needed)
```sh
nooncut moments video.mp4 --limit 3 --duration 4 --json
nooncut clip video.mp4 --start 10.2 --end 16.5 --fast --output highlight.mp4
nooncut clip video.mp4 --from-frame 74 --to-frame 122 --output exact.mp4
nooncut gif video.mp4 --start 10.2 --duration 2.5 --width 480 --fps 20 --output loop.gif
```

### 2. Multi-Asset Collection (`nooncut start`)
```sh
nooncut start --open
nooncut inbox COLLECTION --json
nooncut listen COLLECTION MEDIA_ID --json
nooncut assemble COLLECTION plan.json --dry-run --json
nooncut assemble COLLECTION plan.json --json
```

### 3. Project Editing (`init` -> `apply` -> `render` -> `export`)
```sh
nooncut init PROJECT raw.mp4 --target instagram-reels --lang en
nooncut inspect PROJECT --include-words --json
nooncut serve PROJECT --open                      # Timeline: press play, every apply shows up live
nooncut apply PROJECT ops.json --dry-run --json
nooncut apply PROJECT ops.json --json             # repeat on the same project until it is right
nooncut replace PROJECT new-take.mp4              # new footage, same cuts, joins and sounds
nooncut approve PROJECT all --revision REV
nooncut render PROJECT --fast
nooncut approve PROJECT final --revision REV
nooncut export PROJECT
```

## Canonical Edit Operations (`nooncut apply`)
- `set`: update shot fields (`title`, `label`, `visual`, `asset`, `offset`, `motion`, `effect`, `placement`, `tint`, `captions`, `captionStyle`, `focus`, `grade`, `lut`, `speed`, `transition`, `transitionDuration`, `audioLead`, `audioTrail`, `brightness`, `contrast`, `saturation`, `gamma`, `sharpen`, `gainDb`)
- `trim`: adjust `start` and/or `end` in source seconds
- `split`: split a shot at `at` seconds with `newId`
- `remove`: remove a shot by `id` or `anchor`
- `insert`: restore or duplicate a source range `{id, start, end, index?, repeat?}` (`repeat: true` allows duplicating a hook without overlap rejection)
- `reorder`: reorder shots freely in any non-chronological sequence `{order: ["id2", "id1", ...]}`
- `overlay`: add, update, or remove a multi-track video/image overlay `{id, asset, start, end, offset?, mode?: "pip"|"split-left"|"split-right"|"overlay", x?, y?, width?, height?, opacity?, remove?}`
- `audio`: add, update, or remove a multi-track SFX or voiceover audio clip `{id, asset, at, start?, end?, gainDb?, duck?, remove?}`
- `correct`: fix a transcript word `{word, text}`
- `note`: add a review note `{id, text, at}`
- `style`: update project typography/colors/motion/captions (`captionStyle`: `classic`, `karaoke`, `pill`, `pop`)
- `mix`: update audio voice profile (`original`, `clean`, `dialogue`, `speech`) and target `lufs` (`-24..-12` or `null`)

## Canonical Enums
- `motion`: `rise`, `slide`, `dissolve`, `static`
- `effect`: `natural`, `zoom-in`, `zoom-out`, `contrast`, `mono`
- `placement`: `top`, `left`, `center`, `right`
- `grade`: `original`, `natural`, `soft`, `warm`, `cool`, `silver`
- `captionStyle`: `classic`, `karaoke`, `pill`, `pop`
- `transition`: `none`, `fade`, `dissolve`, `fadeblack`, `fadewhite`, `wipeleft`, `wiperight`, `wipeup`, `wipedown`, `slideleft`, `slideright`, `slideup`, `slidedown`, `smoothleft`, `smoothright`, `smoothup`, `smoothdown`, `circleopen`, `circleclose`, `radial`, `zoomin`, `hblur`, `pixelize`
- `mix.voice`: `original`, `clean`, `dialogue`, `speech`, `neural` (RNNoise neural speech cleanup via FFmpeg `arnndn`)

## Local AI Tools (100% Offline, Zero Cloud APIs)
- `nooncut init PROJECT raw.mp4 --cut-fillers`: automatically flags and cuts vocal hesitation filler words (`um`, `uh`, `hmm`, `hum`, `eh`, etc.)
- `nooncut fillers PROJECT --json`: list detected multilingual filler words in retained speech
- `nooncut init PROJECT raw.mp4 --diarize [--speakers N]`: offline acoustic speaker diarization (`S1`, `S2`, ...) with automatic speaker caption tinting in `ass.mjs`
- `nooncut reframe PROJECT [--apply] [--smooth 0.75] [--fps 2] --json`: local YuNet ONNX face-tracking auto-reframe (with motion/saliency fallback) generating smooth `[x, y]` focal points
- `nooncut index COLLECTION_OR_PROJECT --json` & `nooncut find-broll COLLECTION_OR_PROJECT --query "dark warm vertical" --json`: offline visual B-roll indexer & bilingual (EN/PT) search

## Speed & Quality Flags
- `nooncut clip --fast`: instant stream-copy (`-c copy`) cut without re-encoding
- `nooncut render --fast`: skips Playwright pre-render layout check; caption-only beats automatically render via native FFmpeg `libass` with zero browser launches
- `nooncut render --codec h264|hevc|av1`: choose output video codec (auto-probing hardware encoders including NVENC, AMF, MediaFoundation, VideoToolbox, Linux VAAPI, and Intel QSV)
- `nooncut render --verify`: runs an extra full-file FFmpeg `-xerror` decode check
- `nooncut approve PROJECT all --revision N`: approves both `cut` and `board` in one step
- `nooncut approve PROJECT board --revision N --strict-copy`: enforces cliché copy linter as a hard gate
- `LUME_CODEC=h264|hevc|av1`, `LUME_ENCODER=libx264|h264_nvenc|h264_amf|h264_videotoolbox|h264_vaapi|h264_qsv|...`: override codec or encoder
- `LUME_WHISPER_BEAM=1|5`, `LUME_WHISPER_THREADS=N`: tune Whisper speed vs accuracy

## Commands Discovery
- `nooncut capabilities --json`: full machine-readable CLI contract
- `nooncut formats --json`: native aspect ratios and safe areas
- `nooncut start [FOLDER] --open`: open the app. `nooncut wait [FOLDER] [--timeout S] --json` returns when the person presses **Send to agent** or approves a stage, and `nooncut say FOLDER "TEXT"` shows what you are doing there
- `nooncut brief [ANSWERS.json|-] [--lang TAG] --json`: guided start when there is no direction yet. At most three rounds of options, three ideas with one recommendation, then a timed plan with look, sound effects and a first test. In a terminal, run it without `--json` to answer by number
- `nooncut sounds [WORDS]`: search 43 real CC0 recordings that ship with Nooncut, in English or Portuguese. `nooncut sounds add PROJECT ID` places one in `references/` and returns its `peakAt`
- `nooncut sounds match PROJECT FILE|-`: from what is seen at each moment (`[{"at":2.4,"see":"a knife cuts a lemon"}]`) to recordings that fit and a ready request for a sound model. Nooncut sends nothing
- `nooncut sounds bring PROJECT FILE [--title NAME] [--start S] [--duration S]`: prepare a generated, recorded or downloaded sound: trim, level and `peakAt`
- `nooncut sounds check PROJECT [--offset N]`: one sheet with the picture at the loudest instant of every sound
- `nooncut sfx KIND [--duration S] [--seed N] [--output FILE.wav]`: synthesise an original, licence-free effect (`whoosh`, `riser`, `reverse`, `impact`, `sub`, `pop`, `click`, `tick`, `shimmer`, `swell`) and return its `peakAt` for exact sync
- `nooncut guide [TOPIC]`: read focused reference guides (`craft` first for any film, then `live`, `brief`, `concept`, `look`, `transitions`, `effects`, `soundscape`, `operations`, `inbox`, `moments`, `editing`, `hooks`, `styles`, `picture`, `sound`, `movement`, `creative`, `direction`, `direction-film`, `showcase`, `watch`, `timeline`, `delivery`, `audiences`, `languages`, `assistants`, `trends`)
- `nooncut connect [COLLECTION_OR_PROJECT] [--write] [--share-text] [--share-media]`: print MCP client configuration (`nooncut mcp [DIR] --http [--port PORT]` starts a local Bearer-authenticated Streamable HTTP MCP server with `resources`, `prompts`, and `notifications/progress`)
- `nooncut projects [LIBRARY] --json`: every film on this computer, its state and the space it takes. The same list is in the app under **All films**
- `nooncut history PROJECT [--limit N] --json`: versions, who made each one and what it changed. `nooncut restore PROJECT N --revision CURRENT` brings one back
- `nooncut clean PROJECT [--dry-run] --json`: free the cache. Originals, exports and history stay
- `nooncut doctor`: verify runtime binaries, Python, Chrome/Edge, and models
