# Language, speech and typography

Use the language of the spoken material or the explicit delivery brief. The agent can speak to the user in a different language. Keep source quotes, speaker names and readings intact. Record translated text separately and have a fluent reader check meaning, spelling, dialect, names and unintended changes. Never infer language from a filename.

## Start a project

- Let speech detection run with `nooncut init PROJECT TAKE --lang auto` or specify a BCP 47 locale such as pt-BR, pt-PT, ar-EG, zh-Hant, zh-Hans, ja or ko. The engine passes a language code to the installed speech model and keeps the region for typography. Use `nooncut studio STUDIES --lang TAG --title TEXT` to embed local fonts for the selected writing system and sample. Check the rendered storyboard again if you change scripts. An explicit family from the installed support catalog can also be used in titleFont or captionFont. One detection per recording cannot establish the language of every line.
- For an unsupported language, code switching, or a human transcription, use `nooncut init PROJECT TAKE --words times.json --lang TAG`. Supply a UTF-8 object such as `{"language":"ja","words":[{"text":"月","start":0.2,"end":0.6},{"text":"です。","start":0.6,"end":1.1}]}`. Times are seconds in the source. Preserve true segment boundaries. Optional boolean `spaceBefore` tells the editor whether a space belongs before a token. Keep a conjunct, diacritic or emoji sequence together. No translation is performed.
- Use `nooncut inspect PROJECT --include-words --json` or the equivalent MCP tool. Inspect the detected locale, the actual words and the typography report. Check all proposed retakes before accepting cuts. Search by exact word ID if the script has ambiguous word boundaries.

## Check typography before rendering

Run `nooncut fonts script.txt --lang TAG --json` with the actual UTF-8 text or use `nooncut fonts --title "عنوان ٢٠٢٦" --lang ar --json`. MCP exposes `nooncut_fonts` with text and optional lang. Use `nooncut fonts --list-support` for the installed supplemental fonts and licence notices. The twenty design families remain available from `nooncut fonts`. Check the real brand typeface with a representative frame, including punctuation, local numerals, proper names, units and mixed scripts.

Set `lang` on the showcase plan, scene or text layer when the language changes. Pick the appropriate glyph conventions for Japanese, Korean, Hong Kong, Simplified and Traditional Chinese, especially if the text contains only shared ideographs. Preserve logical Unicode order for right-to-left writing. Leave tracking at zero for complex scripts. The compositor reveals shaped runs intact. Native vertical composition means a portrait video. It does not turn horizontal lines into traditional vertical typesetting.

The report lists fallback families, missing Unicode code points and unavailable files. It checks the bundled character maps. A brand or system font can have additional glyphs. Never equate a clean map with verified shaping, line breaks, pronunciation or translation. Check the result in a real rendered frame, pause mid-animation and inspect the final captions on the target device. If a glyph is missing, choose an authorised font covering it and rerun the proof. Leave delivery pending until the text is legible. SRT files carry plain text and timings. Their appearance depends on the playback system.

Current idiom and marketing checks have limited Portuguese and English dictionaries. Review other languages in context and independently of that score.
