# Sound effects

Sound tells people how heavy, close, fast and real something is. Decide it with the picture. Use [sound](sound.md) for voice, loudness and music.

## Layers, in order of priority

1. **Voice.** Always intelligible.
2. **Two or three key moments.** The reveal, the landing, the silence.
3. **Real sound.** Hands, room, product. It makes the image believable.
4. **Music.** It carries emotion and stays out of the way of speech.
5. **Small details.** Clicks and pops, only where the eye already is.

A film of 30 seconds usually needs three to five designed accents. If every movement has a sound, none of them matters.

## Make them

Lume synthesises original effects locally. They contain no samples and need no licence.

```sh
lume sfx --json
lume sfx whoosh --duration 0.6 --seed 2 --output PROJECT/references/whoosh-2.wav --json
```

| Kind | For | Lands |
|---|---|---|
| `whoosh` | Fast movement, a push between scenes | On the fastest frame, just after its middle |
| `riser` | Anticipation | Its end is the reveal |
| `reverse` | Being pulled back before a cut or silence | Its end is the cut |
| `impact` | Weight, a landing, a title | Its start |
| `sub` | Depth under a reveal | Its start |
| `pop`, `click`, `tick` | Small things appear, connect, count | Its start |
| `shimmer` | Transformation, light, memory | Shortly after its start |
| `swell` | A quiet tonal bed | Just after its middle |

The command returns `peakAt`. Place the file at the moment on screen minus `peakAt`. A whoosh with `peakAt` 0.33 for a push whose fastest frame is at 8.00 s starts at 7.67 s:

```json
{"op":"audio","id":"turn","asset":"whoosh-2.wav","at":7.67,"gainDb":-8}
```

`at` is time in the finished film, so place effects after the cut is settled.

These are clean synthetic sounds. For cloth, food, footsteps or a real machine, record the real thing with a phone, close and in a quiet room. It will be better and it will be true.

## Mix

- Start effects at -12 to -6 dB and raise them only if you miss them on a phone speaker.
- Deep sound disappears on phones. Pair `sub` with an `impact` so something remains.
- Change `--seed` or the duration when repeating. Identical clicks sound like a machine gun.
- Match the material. A paper edge does not need a metal hit.
- **Silence is an effect.** Drop everything for 0.2–0.5 s before the most important moment.
- Keep sound on the action or slightly late. People notice early sound sooner than late sound.
- Duck music under speech with `duck`, and let it breathe in the pauses.

## Recipes

- **Reveal:** `riser` ends at the cut, 0.2 s of silence, `impact` and `sub` together, room tone returns.
- **Push between scenes:** `whoosh` peaking on the fastest frame, in the direction of movement.
- **Morph:** `shimmer` quietly through the change, `pop` when the new shape settles.
- **Interface:** `click` on the press, nothing on hover, `pop` on the result.
- **Rewind:** `reverse` into the cut, then real sound only.
- **Loop:** let tails finish before the end so the restart is silent.

Listen without the picture. You should be able to tell where the film turns. Then watch muted. It should still make sense.

Sources: [sound design for video](https://infinitecreation.io/tutorial-sound-design-video), [motion sound design](https://thebes.media/en/guide/motion-sound-design.html), ITU-R BT.1359-1 on audio and picture timing.
