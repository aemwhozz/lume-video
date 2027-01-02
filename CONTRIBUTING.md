[← Nooncut](README.md)　·　[Open an issue](https://github.com/aemwhozz/lume-video/issues/new/choose)

# Contributing to Nooncut

A useful first contribution can be a six-second clip, a better translation or a recipe for a difficult edit. English and Portuguese are both welcome.

## Share an example

Use the [example form](https://github.com/aemwhozz/lume-video/issues/new?template=film.yml). Describe one decision other editors can try. Include the original brief, the result, the format and the step that made the difference. A short, silent GIF works well. Link to a full MP4 if sound matters.

Use material you own or can share publicly. Use fictional accounts in demonstrations. Check backgrounds, speech, subtitles, metadata and screenshots. Keep client footage, patient data, private URLs, credentials and local paths out of the issue. Share only the public result you intend to publish.

## Report a problem

Include the Nooncut version, operating system, expected behaviour and smallest reproducible example. If a cut is wrong, give the exact source frame, expected last included frame, FPS and actual duration. For confidential matters follow [SECURITY.md](SECURITY.md) privately.

## Propose code or documentation

1. Check [existing issues](https://github.com/aemwhozz/lume-video/issues). Discuss changes to installation, project formats or external services before a large implementation.
2. Fork the repo and work in a focused branch. For the full media suite install the published Nooncut runtime using the [setup instructions](README.md#install). Run the source CLI from your checkout.

```sh
git switch -c fix/describe-your-change
node nooncut.mjs capabilities --json
npm run ci
node nooncut.mjs start --open
```

3. Use synthetic inputs in a temporary folder. Test privacy defaults, preservation of originals, old projects and failure paths. Check your test summary for skipped media tests. For a new engine file update `release.json`. For a new command update `agent.mjs`, `GUIDE.md` and the relevant skill reference. Check the packaged engine as well as the checkout.
4. Optionally enable the local pre-push CI hook with `npm run hooks:install`.
5. Open a pull request with the change, proof, commands run and any limitations. Avoid committing generated videos, model weights, credentials, private examples or caches. For gallery changes include only a small approved preview and a reproducible recipe.

## Useful starting points

| Area | Files |
| --- | --- |
| App and local projects | [Desk](desk.mjs) · [Interface](ui/desk.js) · [Collections](inbox.mjs) |
| Timing, highlights and GIFs | [Excerpt engine](excerpt.mjs) · [Tests](tests/excerpt.test.mjs) |
| Agent workflows | [Skill](nooncut/SKILL.md) · [CLI](nooncut.mjs) · [MCP](bridge.mjs) |
| Motion and 3D | [Title studies](examples/titles.mjs) · [Studio shader](studio.glsl) |
| Languages | [Text handling](language.mjs) · [Type system](type.mjs) |

## Rights

Respect the terms of each dependency, font and media asset. Only propose changes you have permission to share.

Code and documentation in a pull request are covered by the short [contributor agreement](CLA.md). You keep your copyright, and your work is available under [GNU AGPL-3.0](LICENSE). The maintainer may also offer it under other licenses, including paid ones. Tick the box in the pull request to accept. Issues, ideas and shared films are not covered.

If you publish your own version of Nooncut, give it [its own name and logo](TRADEMARK.md).
