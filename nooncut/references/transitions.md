# Transitions and morphs

A transition answers "why are we now here?". If a hard cut answers it, use the hard cut. Most joins should be cuts. One visible transition at the turn of the film is worth more than ten.

## Choose by meaning

| You want to say | Use | In Nooncut |
|---|---|---|
| And then, same energy | Hard cut | `none` |
| The same action continues | Cut on the movement, about a third into it | `none`, trim both shots to the gesture |
| These two things are alike | Match cut: same position, size, direction or colour | `none`, align with `focus` and `placement` |
| Time passes, a memory | Dissolve, 0.5–1 s | `dissolve`, `fade` |
| A chapter ends | Dip to black | `fadeblack`, 0.6–1 s |
| A flash of light or memory | Dip to white, once | `fadewhite` |
| This replaces that | Wipe along a real edge or gesture | `wipeleft`, `wiperight`, `wipeup`, `wipedown` |
| Next to it, same world | Push in the direction of movement | `slideleft`, `slideright`, `slideup`, `slidedown` |
| The same with a softer edge | Soft push | `smoothleft`, `smoothright`, `smoothup`, `smoothdown` |
| Look here, a world opens | Circle from the point of interest | `circleopen`, `circleclose` |
| Time turns | Clock sweep | `radial` |
| We go inside | Zoom through | `zoomin` |
| Dream, loss of focus | Blur | `hblur` |
| Digital, breaking up | Pixels | `pixelize` |

```json
{"op":"set","id":"b00003","fields":{"transition":"circleopen","transitionDuration":0.45}}
```

The transition belongs to the shot that enters. It overlaps both shots, so the film gets shorter by its duration. Keep spoken words clear of the overlap. Start at 0.2–0.35 s for energy, 0.4–0.6 s for a reveal and 0.6–1 s for time. Circles open from the centre of the frame, so place the subject there.

Direction is meaning. If the hand moves left, push left. Keep the same direction for "forward" throughout the film and reverse it only to go back.

## Carry something across

Choose what survives the join: a shape, a direction, a colour, a sound. A film where one object travels through every scene and changes on the way feels like one gesture. A film of separate layouts with effects between them feels like a presentation.

## Hide a join

- **Speed.** Cut at the fastest frame of both movements, with the same direction. Blur covers the seam.
- **Cover.** Something crosses the lens: a hand, a door, a passer-by. Cut when the frame is full.
- **Sound first.** Let the next scene be heard 0.2–0.5 s before it is seen (`audioLead`), or let the last one linger (`audioTrail`).
- **Eye trace.** The eye should already be where the next subject appears. Check the last and first frames side by side.

Walter Murch's order for judging a cut is emotion, story, rhythm, eye trace, then space. When something must be sacrificed, give up the last ones first.

## Morphs

A morph says "these are the same thing". Use it when that is true: a dot becomes a button, a coin becomes a sun, a line of text becomes a road. Between unrelated objects it is decoration.

Three ways to make one:

1. **Direct.** One shape changes its own geometry. Best with simple shapes and the same colour.
2. **Swap at full speed.** A moves and accelerates, B continues the movement and settles. They are exchanged at the fastest frame. Best for detailed or filmed objects.
3. **Half and half.** A mask carries the change while the contents dissolve inside it.

Make it believable:

- Pair the parts that are most alike in shape, colour and mass. Large shapes first, details last.
- Keep one thing constant: centre, colour, area or direction.
- Move everything secondary in the same direction at the same speed.
- Squash slightly before, settle slightly after. 0.6–1 s with a slow start and end is a good first attempt.
- Look at the middle frame on its own. It should be a good image.

Nooncut morphs geometry with `keys` on a `showcase` layer. `power` travels from diamond (1) through ellipse (2) to rounded rectangle (8–40). Here a dot becomes a line, then a card, then a full-frame window onto the film:

```json
{
  "kind": "film", "file": "demo.mp4", "fit": "cover", "mask": "square", "bleed": true,
  "start": 0, "end": 3,
  "keys": [
    {"at": 0, "mw": 0.05, "mh": 0.05, "power": 2},
    {"at": 0.5, "mw": 0.9, "mh": 0.02, "power": 30, "ease": "out"},
    {"at": 1.1, "mw": 0.9, "mh": 0.55, "power": 24, "ease": "quint"},
    {"at": 1.9, "mw": 2.6, "mh": 2.6, "power": 24, "ease": "quint"}
  ]
}
```

Put the layer in the top-level `overlays` to carry one object across several scenes without resetting. Read [movement](movement.md) for every channel. The showcase does not interpolate the outline of an arbitrary drawing. For detailed or filmed objects use the swap at full speed.

For two drawn shapes, such as a lemon and a fish, draw the morph in code and bring it in as footage:

1. Sample both outlines at the same number of points, evenly along their length. 480 is plenty.
2. Rotate the second list until the sum of the distances between pairs is smallest.
3. Move each point from its place to its pair with a slow start and end. Mix the colours at the same rate.
4. Fade details such as eyes, scales or veins out before the change and in after it.
5. Look at the middle frames. If the outline crosses itself, pair the two sharp ends by hand and map the stretches between them, or reverse the direction of one list.

`examples/studies.mjs` in the Nooncut folder does this for a sun, a lemon, a fish, a leaf and a moon.

## Check

Step through the five frames around each join. Look for a jump in brightness, a doubled edge, a cut word or a subject that changes side. Never flash more than three times in one second, and avoid large saturated red flashes.

Sources: [six essential transitions](https://schoolofmotion.com/blog/six-essential-motion-design-transitions-tutorial), [morphing study](https://motiondesign.school/morphing-study-how-to-create-animated-transition), [shape morph](https://ionloft.com/design-principles-illustrated/motion/shape-morph), [Rule of Six](https://blogs.ischool.berkeley.edu/i290-viznarr-s12/the-rule-of-six-walter-murch), [FFmpeg xfade](https://trac.ffmpeg.org/wiki/Xfade), [WCAG three flashes](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html).
