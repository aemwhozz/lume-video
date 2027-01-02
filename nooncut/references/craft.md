# What Nooncut can do, and the pass before you show it

Read this once at the start of any film that is more than a quick cut. It is the map of the tools and the check that separates an assembled video from a directed one. The result also depends on the model that draws or generates the footage. What you control is the idea, the frame, the timing, the sound and how many times you look.

## Reach for the right power

| The film needs | Use | Guide |
|---|---|---|
| An idea and a direction | `nooncut brief`, three concepts, a 4–6 s test of the turn | `brief`, `concept` |
| To be seen and changed live | `nooncut serve PROJECT --open`, `nooncut apply`, `nooncut replace` | `live` |
| The best seconds of long footage | `nooncut moments`, `nooncut inspect --query`, filler cutting | `moments`, `hooks` |
| A wide shot in a vertical film | `nooncut reframe PROJECT --apply`, or `focus` per shot | `picture`, `delivery` |
| To move between scenes | 22 transitions, J and L cuts, match cuts | `transitions` |
| One thing to become another | Morphs with `showcase` keys, or outlines drawn in code | `transitions` |
| Words that act | Titles, kinetic type, world scripts, `captionStyle` for the film or one shot | `movement`, `styles` |
| Layers | `overlay` for picture-in-picture, cut-outs and full frames | `operations` |
| The sound of what we see | `nooncut sounds match` from what is in the frame, to 43 CC0 recordings or a request for your sound model. `nooncut sounds check` shows the picture at each sound | `soundscape` |
| Abstract sound | `nooncut sfx`, ten synthesised effects | `soundscape` |
| Music | `nooncut tracks` points to recorded music that is free to use, then `nooncut music` and `nooncut align` put it on the beat | `direction` |
| Movement led by music | `nooncut cues AUDIO` gives 47 bands per frame and the attacks | `creative` |
| A product, an app or a story built in code | `nooncut showcase`, `nooncut scene`, `nooncut studio` | `showcase`, `direction-film` |
| Clean voice and a finished mix | `mix.voice` with `speech` or `neural`, `lufs`, ducking | `sound` |
| One colour world | `grade`, `lut`, per-shot correction | `picture`, `look` |
| Every format, or another editor | `nooncut social`, `nooncut timeline` | `delivery`, `timeline` |

If Nooncut lacks something, such as a drawing, a 3D object or a generated shot, make it with the tools of your host. Render it as footage at the final size and bring it in with `nooncut init` or `nooncut replace`. `examples/studies.mjs` in the Nooncut folder draws five films this way: a morph, every join, ten sounds, a year of data and one continuous shot.

## Raise a request without changing it

People ask for what they know how to name. "Add a title" may be enough. Do exactly that first. Then offer **one** stronger option in a sentence, with the reason: "I can also let the title grow out of the cup, so the opening has one gesture instead of two." Never replace footage, facts, words or an approved look to show what you can do.

Specific requests need no interview. Missing something that changes the film, such as the destination or what must stay true, deserves one question.

## The pass before you show it

Look at real frames, not at your plan. Use `nooncut frame PROJECT --beat ID`, or `nooncut_frame` in MCP.

1. **First frame.** Would it stop you with no sound and no context?
2. **Six frames side by side.** Does the scale change? Is any layout repeated? Would one work as a slide? Fix that one.
3. **The turn.** Can you name the second when something changes for good? If not, there is no film yet.
4. **Joins.** Each answers "why are we here now?". Most are hard cuts. What is carried across?
5. **Sound.** Run `nooncut sounds check PROJECT` and look at each tile. Is the thing that makes this sound in the picture, doing it now? If not, change the sound, show its source or remove it. Is there a moment of silence?
6. **Words.** Read each title aloud twice before it leaves. Cut what the picture already says.
7. **Rest.** The strongest image needs about a second after it is understood.
8. **The last frame** answers the first.

`nooncut inspect PROJECT --json` returns `craft`: things it can measure, such as a repeated layout, a film without designed sound, a sound without a cause or speech without captions. They are prompts to think, not errors. Ignore one when the choice is deliberate.

Fix what failed, look again, then say what changed and where to press play. Name what you could not check. If you cannot hear, say so and ask the person to listen to one exact moment. Call nothing finished that you have not looked at.

## Learn from each answer

Ask what to keep before what to change. Change one thing at a time in the same project. When the person is happy, offer to save the direction with `nooncut template`, so the next film starts from their taste instead of a default.
