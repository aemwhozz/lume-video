# Agent operation

The human gives the creative request. The agent translates it into a small set of operations. The CLI executes them, with no conversational model or internet connection needed to edit. Use the user's language when communicating. The commands and enums remain unchanged.

1. Run `nooncut capabilities`, then `nooncut inspect PROJECT --include-words --json`. Read brief, original, canvas, gates, warnings, current revision and output times. Use --query TEXT, --beat ID, --offset N and --limit N. The optional sourceWords list uses the same offset and limit on the original, including removals. A word ID can retrieve its original time. Read previous design, notes and target overrides before changing them.
2. Build an acceptance checklist in the user's own terms. For each requested change, identify the beat, the element that should change, what must remain identical and how to verify it. Where "more cinematic" is ambiguous, propose one concrete direction grounded in the references. Don't move a protected opening or change the aspect for a colour-only request.
3. Look at the source with `nooncut frame PROJECT --stage source --at 2.4`. Sample before, during and after important gestures. Inspect inserts with `nooncut frame PROJECT --asset macro.mp4 --at 1.2` and brand files with the host's media viewer. Inspect catchlights, gaze, hands, screen content and baked-in text. The filename is not proof of relevance.
4. Write one UTF-8 JSON file. Use IDs returned by inspect. Example for a three-shot project with a product insert already in B-roll.

```json
{"revision":3,"operations":[
 {"op":"set","id":"b00001","fields":{"title":"Where is the light?","placement":"top","motion":"rise"}},
 {"op":"set","anchor":"the lens","fields":{"asset":"macro.mp4","offset":0.4,"effect":"zoom-in","grade":"natural","focus":[0.62,0.48]}},
 {"op":"mix","fields":{"voice":"dialogue","lufs":-16}},
 {"op":"note","id":"b00001","text":"Confirm the lens name with the author."}
]}
```

Run `nooncut apply PROJECT FILE --dry-run --json`. Check changed, removed, seconds, issues and gates. Run the identical command without --dry-run only for intended changes. Stdin uses a dash as FILE. A stale revision means reload and rebase each decision. Do not resend blindly. Use `nooncut restore PROJECT OLD --revision CURRENT` for a requested rollback. Notes are part of the project. An edit can require renewed approval.

All input times in operations are original source seconds. For trim give start or end. For split provide at and a fresh newId. Set the insert on the new ID, and split again to stop it. remove takes an ID. insert restores an unused range with a fresh id, start and end, preserving chronology. correct takes a word ID and text. note takes id, text and optional at. A null field in set removes the override. mix affects the whole programme. style changes the shared project appearance. Use a per-shot tint for a single accent and a per-shot captionStyle when one passage speaks differently. If a beat is split, inspect separate social overrides and create the necessary entries for its new ID.

Use `nooncut frame PROJECT --beat ID --target instagram-reels` for a static composition with safe zones. Preview the actual result with --stage review --at SECONDS after approvals and rendering. The CLI returns a local path. MCP with --share-media also returns inline JPEG. Review at real speed with sound before describing the result as verified.

Keep one project per film and let the person play it in `nooncut serve PROJECT --open`. Use `nooncut replace PROJECT NEW_TAKE.mp4` for new footage under the same edit. Render and export when they ask for the file. See [live](live.md).

## MCP

The host launches `node /absolute/path/to/nooncut.mjs mcp /absolute/project`. With a project path it is bound to that one prepared project. For project-free discovery or access to a mixed-media collection, read [assistant access](assistants.md). Session tools are listed via tools/list. By default only IDs, timing and status are shared. Project text requires --share-text and visual previews require --share-media. A connected agent never grants itself more permissions. To edit initialize with --write. Call nooncut_preview with revision and operations, then nooncut_apply with that exact payload plus the returned changeToken in the same session. One pending simulation per connection. The server exposes no approval, upload, credential or shell tool. For a local editable transfer use nooncut_timeline with write access. Use the editor or CLI for explicit approvals, creating projects, social batches, final export and optional services. Do not share local media with a remote model without authority.

## UI fallback

Use the accessible stage buttons, the `'Search speech or shot'` search input and Enter. Stable selectors include `body[data-revision]`, `body[data-stage]`, `.clip[data-beat]`, `.shot[data-beat]`, `.word[data-word]`, `#save` and `#message`. Save before a guide preview. Resolve an unexpected revision by reloading, preserving human work. Never approve through the UI on your own initiative.
