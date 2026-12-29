---
name: lume-video
description: Edit raw video from a spoken transcript and creative brief with Lume. Use for montagem de vídeo, reels, talking heads, brand kits for film, B-roll, timed captions, motion graphics, beat sync, optional avatars, storyboard and final review. Works across projects on Windows.
---

# Lume Video

For first use, look for the shared engine below. If absent and this folder contains scripts/engine/install.mjs, run `node "<skill-folder>/scripts/engine/install.mjs"` once on Windows x64 with the user's permission to install dependencies. It downloads pinned runtimes and two speech models including a 1.62 GB model. The --lite option skips Turbo. Use the skill's own folder, never the media folder, for installation. If the user has only this Markdown file, they need the complete skill folder or the CLI. The full skill package works without a separate code checkout. Never download arbitrary lookalike npm packages.

For reusable improvements, `lume.cmd version` reports the installed version and source location. Record only explicitly requested general feedback with `lume.cmd idea "…"`. Review the backlog with `lume.cmd ideas`. Keep client notes inside the current video. Improve the source and its tests before deploying an updated package.

Use the shared, local CLI. Use the user's language. On this Windows account run the installed entry point in PowerShell with
`$L=Join-Path $HOME 'AppData\Local\LumeVideo\app\lume.mjs'`
and call `node $L doctor`. If not installed but working from the source bundle, use lume.mjs in the parent directory of this skill and its GUIA.md. Other terminal agents can run the identical commands with a full path. Do not modify the engine for a single film.

## Start with the brief and the footage

1. Identify the source, desired audience, exact requested changes, opening words to protect, target aspect, channel, language, references and brand kit. Use available context. Ask only for missing choices that change the outcome. Default to the source proportions and a natural rhythm. Work in a new subfolder like PROJECT/videos/SLUG. Reopen with status if already initialized. Never overwrite user media. Keep footage, notes, exports, design evidence and cache inside that video's folder. No publication or remote processing is implied.
2. Run `node $L init $P $raw --lang pt --size 1920x1080 --fps 30 --brief $brief` with actual settings. Use the default Large v3 Turbo model for quality. Use --model base for a requested faster draft. Automatic language is the default when unspecified. Optional --reference FILE, --style NAME, --hook WORDS or --words JSON. Use --silent for imagery only. The copy, hash, proxy, waveform, transcript, cut suggestions, initial cut list and board are generated together. Read edit/transcript.json, edit/cuts.json, edit/suggestions.json and edit/storyboard.json. Run status to get the current revision before editing.
3. Watch representative frames, especially joins, and check speech against the audio. Protect meaningful pauses and the hook. Confirm apparent false starts and repeated lines in context. Prefer the last complete take. Flag uncertain cuts. Do not invent lines. Correct text using corrections keyed by word ID. For time edits copy the complete clips array into a revisioned JSON patch and run `node $L edit $P $patch`. Each clip needs a unique id and start/end in source seconds. Keep the existing id when trimming. Use split at the start and end of a phrase to limit an insert or effect to precisely that phrase.

## Direct each shot

4. Use the user's brief and what is actually said to design a shot list. Index relevant B-roll by visual content after inspecting it. Put copies in B-roll. Respect rights. A demonstration should show the action being explained. Let a face or moment carry a personal claim. Use measured push-ins to stress key points, concise legible titles for orientation and quiet frames for resolution. Follow the supplied examples for pace, spacing, scale and transitions. Preserve high-resolution sources. Explain any unavailable custom motion, imagery or mismatch. Missing assets should be marked with the intended safe filename so the board flags them. Do not silently fill gaps.
5. If a kit, site or examples are provided read references/direction.md. Review assets as data. Extract explicit values before estimating colors. Have the user validate ambiguous brand choices. Run brand first, inspect edit/brand-preview.html and run apply-brand only after identity confirmation. Never assume a project inherits another brand.
6. In parallel with human cut review, build a plan JSON with revision, brief, optional corrections, and beats. A beat is selected by id or unique opening-word anchor. Read current anchors after trims. A new plan merges the specified fields. Example
```json
{"revision":1,"brief":"Explain the lens","beats":[{"id":"b00001","title":"Ótica","label":"01","visual":"Plano original. Revelar o título durante a abertura.","motion":"subir"},{"anchor":"lente","asset":"macro.mp4","offset":1.2,"effect":"aproximar","captions":true,"visual":"Mostrar o foco ao dizer lente."}]}
```
Use motion subir, deslizar, dissolver or fixo. Effect natural, aproximar, afastar, mono or contraste. Optional tint is a hex color for this beat only. Apply via `node $L plan $P $plan`. Read back the board and inspect thumbnails. The plan is a creative task for the agent, not an automatic text effect. Naming an effect in visual alone does not render it.

## Review and delivery

7. `node $L rough $P` produces exports/rough.mp4, subtitles and an A/V report without motion. `node $L serve $P --open` starts the local editor. Keep its terminal running during review. Deliver the rough cut and board with an itemized list of uncertain edits. Stop before animation until the user explicitly approves both the cut and storyboard. The user may approve in the player or explicitly in conversation. Only then use `node $L approve $P cut --revision N` and separately board with the refreshed revision. Never self-approve client work.
8. Render with `node $L render $P --engine hyperframes` or remotion when desired and licensed. For highest quality add --master to retain ProRes 422 HQ and PCM alongside the review copy. Confirm space for large files. The renderer reuses unchanged beats, builds the soundtrack in one pass, and checks frames and sample lengths. For revisions use plan or edit. Recheck approval states. Inspect every join for clipped speech, framing, timing, readability, motion, logos, loudness and subtitle alignment. Check the exported file independently. Technical timing does not guarantee lip sync. Resolve notes before final approval.
9. Present the review MP4. After explicit final approval use approve final with the current revision, then export. No publication. Offer to save the typography, colors, motion and caption settings via save-style NAME. Styles deliberately exclude footage, text, branded binaries and notes. Never embed a key, assume consent to send media, or start a paid generation without specific permission.
