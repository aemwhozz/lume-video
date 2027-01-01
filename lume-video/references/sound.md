# Voice, sound design and music

Run `lume audit PROJECT --stage source`. Find actual speech, empty room tone, the loudest phrase and any distortion. Monitor on headphones, mono and a small speaker. Listen for breath, plosives, sibilance, echo, fan noise and changes in mic distance. Identify intentional quiet moments before processing.

Use set.fields.gainDb for a single level mismatch. Then choose mix.fields.voice for the whole edit. original preserves the voice, clean uses a gentle high-pass and noise reduction, dialogue uses EQ and moderate compression, speech adds noise reduction to compression for noisy material. Compare a short passage at matched perceived loudness. If processing produces metallic consonants, pumping or clipped ambience, back off. For strongly clipped, reverberant or overlapping speech flag the limitation. No de-reverb or stem separator is built in.

Treat loudness as a delivery decision. If the client has a spec, use it within supported bounds. For a spoken web example trial `{"op":"mix","fields":{"voice":"dialogue","lufs":-16}}`. The range is -24 to -12 LUFS. The two-pass filter targets a true-peak ceiling of -1.5 dBTP before encoding. Check the encoded result with audit. Use lufs null to switch off normalisation. Silence and short transients may not provide enough measurement. Do not turn an optional example into a platform rule.

For music consult direction.md. Map the first downbeat, sections and dynamics before moving edits. Let a key sentence start in quieter space. Check bass against voice, music ducking through pauses and recovery after speech. Cue an approved effect on the action itself. Use `lume sfx` and [sound effects](soundscape.md) to create original ones. Reserve a short silence for emphasis. Place each effect as its own track with the `audio` operation. Lume has one music bed and one voice path. Inspect waveform and listen across every join. Confirm timing after AAC encoding.

Reference [FFmpeg loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) and [Fairlight audio training](https://www.blackmagicdesign.com/products/davinciresolve/training).
