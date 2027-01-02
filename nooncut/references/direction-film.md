# Directing a product film

Read [movement](movement.md) for animated masks, real footage inside type, transitions, kinetic lettering, blending, and an object that carries across several shots. Choose a visual relationship from the actual product. A static split view is appropriate when the comparison needs it. Avoid repeating that arrangement throughout a film.

Use `nooncut guide showcase` first for the capture contract. A founder should be able to give the agent one sentence. Handle the following work for them. Present a decision only when consent, a missing asset or approval is actually needed.

## Start from the outcome

Write down the audience, task, evidence, memorable moment, promise and next action in one line each. Read the public-facing components, README, type and brand assets of a supplied source project. Identify the real demo flow and run it only in an authorized demo environment. For a URL, use the inventory from --scan. For a screen recording, study it with watch and select the cleanest proof. Treat inventories as evidence candidates. Verify actual outcomes before making claims. Never include real customer, account or credential data.

Choose one visual idea specific to this product. A transcript changing the shape of the timeline is a stronger opening for an editor than a list of tools. Contrast the shortest useful gesture with a result that stays readable. Draft two hook options on paper, then build the clearest one. Give the title, the first real product moment and the final destination explicit timestamps. Get to proof within the first two seconds when possible. Use controlled typography, the user's brand and a visual motif drawn from the product itself. Make frame zero an intentionally composed cover. Avoid a recurring heading-and-screenshot pattern across every scene.

For a complete tour, group steps by jobs rather than by menu item. Carry an object or selection across a cut so the viewer understands continuity. For a quick launch, show only states that contribute to the claim. Use speech to explain why the change matters. Preserve true numeric values and provenance. Small captions can use the supplied SRT. When users request burned-in captions, include them as timed text layers in each custom composition and verify the last word.

## Direct the picture

A plan with `direction` set to `cinema`, `editorial` or `impact` uses the new compositor. Cinema has a measured dark or brand-coloured base. Editorial alternates tones. Impact emphasizes heavier, larger type. Omitting direction and layers keeps the original layout. The automatic layout is a first draft. Design the hero and proof scenes explicitly. Each scene may supply its own `layers` array. Layers paint in order and replace the automatic treatment for that scene. Keep scene titles and lines for the board, timeline, cover planning and captions. A scene is still a browser flow, imported media or card. A card can show layers from a later real capture as a cold open.

Example adapted to an existing scene with ID save. Use the actual normalized control and confirmation positions from the approved captures.

```json
{
  "id":"proof","card":"open","duration":3,"title":"Uma pesquisa guardada.",
  "layers":[
    {"kind":"fill","bleed":true,"color":"paper"},
    {"kind":"text","text":"Uma pesquisa","box":[0,0.21,0.45,0.19],"size":114,"portrait":{"box":[0,0.03,1,0.18]}},
    {"kind":"text","text":"guardada.","italic":true,"color":"accent","box":[0,0.42,0.45,0.18],"portrait":{"box":[0,0.22,1,0.17]}},
    {"kind":"capture","from":"save","box":[0.49,0.07,0.51,0.83],"crop":[0.35,0.15,0.6,0.65],"panel":true,"portrait":{"box":[0,0.41,1,0.55]}}
  ]
}
```

- A box is [left,top,width,height] on the safe rectangle, expressed in fractions. Set bleed true for background art that must reach the outer canvas. A source crop uses fractions of the input. A crop can be [second,left,top,width,height] keyframes. Each layer accepts wide, portrait and targets overrides. A square uses portrait. An override for a target ID wins. To omit a layer for one layout set hide to true in its override. Check every destination independently.
- Available kinds are text, mark, capture, film, wave, rule, guides, shade and fill. Colours use ink, paper, accent or six-digit hex. Plan style controls the two typefaces. Text supports size in nominal 1080 units, face title/body/mono, tracking as percent of font size, weight, italic, single, caret, align, color and back. Text scales down to fit. Treat small-type warnings as an instruction to shorten or recompose. A mark uses the local logo.
- Capture uses the current scene or another captured ID in from. Optional at freezes a source instant. Offset starts later in a source. Delay holds a capture before playback. Use the pointer only when it adds useful information. Set pointer false to hide it. The cursor moves away after the click. Cut straight from the action to a related detail when a pan would cross irrelevant controls. Never claim the edited screen sequence measures application performance.
- Film reads a local file next to the plan. It accepts file, offset, speed, grade, crop, fit, radius and panel. Use two layers for synchronized video comparisons or a wipe between original and graded footage. Use the original moving files wherever possible. A browser sequence may hold a single captured state across many output frames. Film layers contribute picture only. Audio belongs to the continuous mix. Use cover for full-bleed backgrounds and contain for an uncropped proof. Optional blend screen brightens on dark footage. A panel adds a matte and edge. Optional matte fills padding around a crop.
- Start and end set local visibility. Motion can be none, rise, slide, fade, push, pull or wipe. Enter and exit are in seconds. Divider draws a moving line during a wipe. Alpha is opacity. Use wave for a measured amplitude strip and pulse for subtle amplitude modulation. Both read the voice track if present, otherwise the music. They do not infer musical beats. Use align on a normal editing project when precise music timing is needed.
- Guides takes margins [top,right,bottom,left] in percent of its box. Read nooncut formats. Ensure that box matches the image inside the matte. Use guides in a finished film only when the subject is safe placement itself.

## Quality gates and comparison

Use --dry-run to review initial warnings. After capture, --preview shows the board and links to native frames around each action. Check focus, pointer direction and labels at actual phone size. The --approved token refers to a specific board and requires human review for client projects. Render checks the exported MP4 frame by frame, reports near-black intervals and builds joins.jpg with the previous frame, the first frame, and two later samples. Look at the images. Detection can flag intentional darkness and cannot judge the truth of a claim. Read report.json, listen through the cuts, inspect subtitles and ask for final approval.

When comparing alternatives use `nooncut compare PROJECT first.mp4 second.mp4 --brief "Choose the clearest proof"`. Supply two H.264 MP4s with the same dimensions, frame count, duration, frame rate and audio presence. The comparator checks the compressed data of the first audio track. Confirm language, start times and audible synchronization separately. The local viewer randomizes labels and hides names until reveal. It is a subjective review aid. It does not provide statistical blinding or infer a winner. Gather independent choices before revealing names. Save the JSON before closing. Apply useful notes by ID and recheck the revised film.
