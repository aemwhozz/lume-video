# Nooncut collection plan

Use the exact project and revision strings supplied in the latest handoff. The app accepts one JSON object. Use an active ID, never a file path, URL, code or command. Use only fields listed here. A later handoff may narrow the supported choices.

- Required keys are project, revision, target, shots. Use one destination ID from the handoff. Order the shots chronologically in the output. Times use seconds in each original file. Each shot rounds to 30 fps. Allow at least two frames per shot, more than 0.1 seconds overall and at most 1000 shots. Respect any target duration limit.
- Each shot needs source and seconds. Optional start defaults to zero. Keep start plus seconds within the source. Stills have start zero. Audio used as the picture produces a waveform. Optional focus is a pair of normalized coordinates [x,y] from the top left. Choose it using visual evidence.
- Sound defaults to the source. A shot may use mute true or audio with an active audio-bearing ID and audioStart seconds. For a single continuous narration, instead set voice and optionally voiceStart at the top level. This replaces the sound of every shot and must cover the whole edit. Do not combine voice with shot audio. Add music only for a confirmed music file, different from the voice. Optional musicStart is in seconds and musicGain ranges from -60 to 0 dB.
- Top-level transcribe is a boolean. Use true for spoken captions. Optional lang is a BCP 47 code. Optional profile is art, music, marketing, company, founder, daily, expert or health.
- Per-shot optional fields include title up to 68 characters, label up to 40, visual up to 350 and captions as a boolean. placement accepts top, center, left or right. motion accepts subir, deslizar, dissolver or fixo. effect accepts natural, aproximar, afastar, mono or contraste. grade accepts original, natural, soft, warm, cool or silver. Respect the language and lettering of the supplied brand. These choices go into the storyboard for review.
- Resolve, Premiere, Final Cut, and OpenTimelineIO transfers are separate local steps when the installed build supports timeline export. Never insert export commands in a plan.

For example, in a fictional handoff with a speaker, a product photo and at least four seconds of speech, a short insert can keep the voice running. Replace every ID and value with evidence from the user's project.

```json
{
  "project":"nooncut-b3d819007202",
  "revision":"11b059032603cc71",
  "target":"instagram-reels",
  "voice":"m07edc531dcaa",
  "transcribe":true,
  "shots":[
    {"source":"m07edc531dcaa","seconds":2.5,"captions":true},
    {"source":"m5244a41e9bd8","seconds":1.5,"captions":true}
  ]
}
```
