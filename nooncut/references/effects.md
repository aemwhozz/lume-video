# Effects with a reason

An effect earns its place when it makes something easier to see, feel or believe. Name the reason in a few words. If the sentence is "it looks cool", remove it and watch again.

## Choose by purpose

| Purpose | Effect | In Nooncut |
|---|---|---|
| Point at something | Slow push on a detail | `effect: zoom-in` with `focus` |
| Give context | Slow pull | `effect: zoom-out` |
| Stretch a decisive instant | Slow motion | `speed: 0.5` on footage shot at a high frame rate |
| Skip the boring part honestly | Fast forward | `speed: 2`–`4`, normal speed at start and end |
| Separate past and present | Monochrome or cooler grade | `effect: mono`, `grade: silver` |
| Show two things at once | Split or picture in picture | `overlay` with `split-left`, `split-right`, `pip` |
| Explain on top of reality | Callout that follows the gesture | `showcase` layers |
| Put the film inside a word | Letters as a window | `text` with `knockout` |
| Carry one idea across scenes | Shape that transforms | `showcase` `keys` and `overlays` |
| Light passing over a surface | Additive glow | `glow` or `shape` with `screen` |
| Ink, print and paper | Darkening blend | `multiply` |
| Cinematic colour | Look file | `lut` with a `.cube` in `references/` |

Run `nooncut motion --json` for the current channels and blend modes, and read [movement](movement.md).

## Motion that feels real

- **Ease.** Things start and stop gradually. Use constant speed only for machines, tickers and loops.
- **Anticipate.** A small move backwards prepares a large one forwards.
- **Overlap.** Parts arrive at slightly different times, 2–5 frames apart. Lead with the most important one.
- **Weight.** Heavy things take longer to start and do not bounce. Light things settle quickly. Overshoot at most once.
- **Arcs.** Hands, heads and thrown objects travel in curves.
- **Rest.** After each move, hold still. The stillness is where people read and understand.

Typical lengths: small interface change 0.15–0.25 s, object entering 0.3–0.6 s, full-frame change 0.6–1 s. Adjust to the sound.

## Animate by meaning

Let the word behave like what it says. "Heavy" lands. "Quiet" gets smaller. "Together" closes its spaces. Numbers can grow from the thing they count. One such idea per sentence is enough.

Photographs: find the story inside the picture and move between two points of interest. Separate foreground and background for a little depth when you have a clean mask. Give every photo a different move, or none.

No footage: a strong line, a circle, a real texture and a good sound are enough for a film. Limit yourself to one shape and make it do everything.

## Safety and comfort

- No more than three flashes in any second. Avoid flashing large areas and saturated red.
- Avoid large fast zooms and rotation around the centre for people sensitive to motion. Offer a calm version for health, education and public screens.
- Keep text still while it must be read.
- Do not alter evidence. Mark a simulation, a reconstruction or a concept as such.

## Budget

For a 30-second film: one signature effect, used at the turn and perhaps echoed at the end. Two supporting ones at most. Watch once with all effects removed. Put back only what you missed.

Source: [WCAG three flashes](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html), [essential motion transitions](https://schoolofmotion.com/blog/six-essential-motion-design-transitions-tutorial).
