# Sound effects

Sound tells people how heavy, close, fast and real something is. Decide it with the picture. Use [sound](sound.md) for voice, loudness and music.

## Layers, in order of priority

1. **Voice.** Always intelligible.
2. **Two or three key moments.** The reveal, the landing, the silence.
3. **Real sound.** Hands, room, product. It makes the image believable.
4. **Music.** It carries emotion and stays out of the way of speech. Use a recorded track: `nooncut tracks` points to free ones.
5. **Small details.** Clicks and pops, only where the eye already is.

A film of 30 seconds usually needs three to five designed accents. If every movement has a sound, none of them matters.

## Every sound needs its source on screen

Before you choose a sound, look at the frame and name the thing that makes it. A bell needs a bell, a tower or a clock. Birds need birds, trees or a garden. A caption that says "next door" does not justify a door. A mood, a word or a metaphor is not a source. People notice at once, and the film feels random.

If nothing in the picture makes the sound, there are three good answers: choose another sound, show the source, or leave silence. Something just outside the frame is fine when the place makes it obvious, like the sea behind a person on a beach. Abstract effects are the exception: a `whoosh` needs a fast movement and an `impact` needs a landing.

## Find the right one

1. Look at each moment with `nooncut frame`, or the frames you already have. Write what makes a sound, what it does and when:

```json
[{"at":2.4,"see":"a knife cuts a lemon on a wooden board","seconds":0.4},
 {"at":6.0,"see":"wind moves the leaves of a big tree","seconds":3}]
```

2. `nooncut sounds match PROJECT moments.json --json`, or `nooncut_sound_match` in MCP. For each moment you get recordings that may fit, with `show`: what the picture must contain. You also get `request`, ready for a sound model.
3. Choose in this order:
   - **The footage's own sound**, or a phone recording made close to the thing.
   - **A recording that ships with Nooncut**, only when `show` describes the picture. There are 43 short CC0 excerpts: sea, birds, owl, cicadas, rain, wind, water, a knife, sparkling water, paper, a van door, a camera, a church bell, a music box. `nooncut sounds "waves" --json` searches them in English or Portuguese and `nooncut sounds add PROJECT sea-dawn --json` copies one.
   - **A generated sound**, if you have a tool that makes sound effects. Most chat models cannot make audio, so check your tools and say so when you have none.
   - **Another recording with a clear licence.** Prefer CC0. Ask before you download, naming the file, the site and the size. Note the source and the licence beside the project.
   - **Synthesis** with `nooncut sfx`, for movement and things without a real sound.
4. Place it with its `cue`, the thing on screen that makes it. `nooncut inspect` lists every sound without one.

```json
{"op":"audio","id":"cut-1","asset":"knife-1.ogg","at":2.25,"gainDb":-4,"cue":"The knife cuts the lemon"}
```

5. `nooncut sounds check PROJECT --json`, or `nooncut_sound_check` in MCP. It returns one sheet with the picture at the loudest instant of every sound. Look at each tile and ask whether the source is there, doing it now. Fix what fails and check again.

The person can do the same in the Timeline. They select a sound, read or write what makes it, and press **Doesn't fit the picture** to send it back to you.

## Generate a sound

Use the tool your host gives you. Nooncut does not call a sound model and never asks for a key. Only the description leaves the computer, not the film. Ask first when the tool costs money or uses an account of the person.

- Describe the physics: the source, its material, what it touches, how close, in which space. "A kitchen knife cuts through a firm lemon on a thick wooden board, close, small kitchen". Not "fresh, satisfying cut".
- One source for each file. Ask for the action to start at once, with no music, no voice and no cinematic effect.
- Ask for two versions and compare them with the picture. Do not repeat the same file for two cuts.
- Prefer a tool that reads the picture when there is one, and still check the sync.

Then bring it in:

```sh
nooncut sounds bring PROJECT downloaded.mp3 --title lemon-cut --json
```

This removes the silent head, sets the level, softens both ends and returns `peakAt`. Use `--start` and `--duration` to keep the best part. In MCP, save the file in `references/` and call `nooncut_sound_add` with `file`. The same command prepares a phone recording or a CC0 download. Say which sounds were generated when the film claims to be real.

Choose different sounds for different shots. If three share one effect, the film sounds like a template. You may not be able to listen. If so, say it and ask the person to check one exact moment.

## Make them

Nooncut synthesises original effects locally. They contain no samples and need no licence.

```sh
nooncut sfx --json
nooncut sfx whoosh --duration 0.6 --seed 2 --output PROJECT/references/whoosh-2.wav --json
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

These are clean synthetic sounds. Keep them for abstract movement and interface details.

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
