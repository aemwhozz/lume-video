# Guided start

Use this when someone wants a video and has not said how it should look, sound or move. "I want to use Nooncut", "make me a video", "I have no idea what to do with this" all count. The goal is a clear direction in at most three short rounds, then a small test. People without a direction can rarely describe one, but they recognise one quickly. Show options.

## Run it

`nooncut brief --json` returns the first round. In an MCP session call `nooncut_brief`. Send every answer so far each time. Nothing is saved.

```sh
nooncut brief --json
nooncut brief - --lang pt --json    # {"subject":"a neighbourhood bakery","goal":"sell","material":"footage","place":"vertical"}
```

| stage | What to do |
|---|---|
| `ask` | Show `questions`. In round 1 also ask the open question in `open`, which is the one sentence about the subject. |
| `choose` | Rewrite the three `ideas` with concrete images from this subject, then ask which one to see first. |
| `ready` | Read back `summary` and `assumed` in two or three sentences, show the idea, then offer the three buttons in `questions`. |

Answers use option ids: `goal`, `material`, `place`, `type`, `look`, `sound`, `concept`. `subject` is free text, `target` is a format id from `nooncut formats`, `seconds` is a number. `auto` means "you decide" and works for every choice.

## Ask well

1. **Use real buttons.** If the host has a question tool with options (AskUserQuestion in Claude Code, or an equivalent), send `header`, `question`, `options[].label`, `options[].description` and `multiSelect`. Drop `id` and `recommended` if the tool rejects unknown fields, and map the chosen label back to its `id`. Put the recommended option first and add "(Recommended)" in the user's language. These tools normally add a free-text answer themselves.
2. **Without buttons, use numbers.** Three short questions with numbered options. Accept "1, 3, 2", a sentence, or "you decide".
3. **Fill in what you already know.** "A Reel for my bakery, I have clips on my phone" already gives `subject`, `place` and `material`. Look at the folder, the brand kit and the inbox before asking about them. Never ask what was just told.
4. **One round per message, three questions at most.** Stop early when the person gets impatient: set the rest to `auto` and say what you assumed.
5. **Free text wins.** If they answer with something outside the options, keep their words and choose the closest id only to drive the plan.
6. **Ask about the result, never the technique.** "How should it feel?" is answerable. "Which easing?" is your job.
7. **Always recommend one.** Three equal options hand the work back to the person. Say which you would make and why, in one line.

Skip this guide when the request is already specific, such as "cut from 0:12 to 0:20" or a full brief. Do the work. Ask only about a gap that would change the film.

## Adapt the ideas

The three ideas come from a catalogue of structures. They become good only when they belong to the subject. For a bakery, "From detail to whole" is the crack of a crust at 5 am, so close it looks like a landscape. Test each one:

- Could a competitor use it by swapping the logo? Make it more specific.
- Do two of the three feel the same? Replace one with a different idea, not a different style.
- Does it need material or a fact the person does not have? Change it or ask for that one thing. Never invent results, numbers, quotes or customers.

## After "make the test"

1. Save the look. With a collection or project, `nooncut direct FOLDER` gives the current revision. Write the `direction` object to a file and run `nooncut direct FOLDER choices.json --revision HASH --json`. An approved brand kit replaces the suggested font and colours.
2. Ask for what is in `needs`, in one message.
3. Build only `proof.seconds` from `proof.from`. That passage contains the turn, which is the hardest part. Use the final size and real sound.
4. Show it and ask three things with buttons: keep it, change one thing, or try another idea. Ask what worked before asking what did not.
5. Extend to the whole film using `beats` as a map. Move times to the real words, actions and sound. The beats are a starting point, not a grid.
6. Offer to save the style once the person likes the result.

If the test misses, change one thing at a time: first the idea, then the timing, then the image, then the sound. A new colour does not fix a weak idea.

The plan approves nothing. Cut, storyboard, final, paid tools and uploads keep their own explicit approval.

Method: questions follow the structured options described in [Claude Agent SDK user input](https://docs.anthropic.com/en/docs/agent-sdk/user-input). Recommending one route among two or three reflects [how clients prefer to see concepts](https://storyflow.so/blog/campaign-concept-presentation-slide-order-2026), a tendency rather than a rule.
