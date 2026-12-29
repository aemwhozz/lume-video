# Acceptance pass

Start with the actual request. For every requirement record evidence, timecode, state and any limitation. If the user asked for one colour change, compare the unchanged beats and duration against the previous render. Verify the rest of the brand by eye. Cache reuse is supporting evidence.

- Source integrity. Inspect the source checksum, orientation, duration, dynamic range, frame rate, voice and transcription. Save source time and output time separately. Uncertain names go to the human.
- Edit. Examine each join at normal speed plus a frame before and after. Check interrupted words, repeated frames, audio pumping, change in ambience, continuity and timing of claims. The QA report checks sample counts. It cannot detect a mismatched mouth.
- Caption pass. Check every number and proper noun. Keep semantic groups short. Avoid splitting articles and nouns or isolating punctuation. Watch captions with sound off on a small display. The audit flags more than 22 characters per second and cues below 300 ms as review prompts. Adjust grouping or timing as needed. Avoid a second overlapping caption layer.
- Image. Review a wide frame, the closest face and the fastest movement. Compare light and dark extremes, logo contrast, edges, cadence, motion blur, gradient banding and safe areas on each output. Use the actual guides, then hide them and watch the clean video.
- Sound. Audit source and review. Note loudness, peak, voice consistency and any interval flagged as quiet. Listen on small speakers and headphones. Dark scenes, stills and rests may be deliberate. Retain intentional ones.
- Delivery. Confirm cut, storyboard and final approval separately. Verify exact output paths, aspect, frame rate, audio, duration and subtitles. Check manifest.json for skipped targets. Compare versions in comparar.html. Ask before sending anything externally. Offer reusable style settings without moving client files.

Return a concise handoff with what changed, what the user should look at first, unresolved decisions and real local links. If a requested capability is missing, mark it incomplete. Avoid reporting a simulation as a rendered result.
