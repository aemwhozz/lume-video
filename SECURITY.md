# Security and Privacy in Nooncut

This document describes **Nooncut 2.6.0** for local desktop and CLI use. Its goal is to minimize data shared by default and make every authorization explicit and inspectable. These safeguards do not certify the software and cannot secure a compromised computer or an unconstrained third-party agent.

## Privacy and Permissions

Start by running `nooncut privacy --json`. The local editor binds strictly to `127.0.0.1` on your machine. The default assistant mode is **Web chat**, where prompts include only your creative brief, media IDs, and timing metadata. Choosing **Local agent** additionally shares local paths and filenames. Transcripts are only included when you explicitly opt in. Always review prompt text before sharing it — your clipboard and any external chat service have their own retention policies.

In the Media footer, **Privacy & session → End local session** shuts down the local app and editors opened from it. Save your work first. Source copies, edit history, transcripts, previews, and exported versions remain on disk. A cloud-synced folder may upload copies to a third-party service. Ending the UI session does not affect independent terminals, other agents, or material you already shared.

| Command | What is exposed to the MCP client |
| --- | --- |
| `nooncut connect` | Discovery catalog only — no project or file access |
| `nooncut connect PATH` | Shot/media IDs, timing, and collection direction choices — no speech, notes, filenames, or images |
| `nooncut connect PATH --share-text` | Transcripts, text fields, asset names, and review notes |
| `nooncut connect PATH --share-media` | Visual previews (thumbnails/frames), including whatever is visible in those images |
| `nooncut connect PATH --write` | Create or modify local edits via two-phase `changeToken` preview/apply. Write access does **not** grant text or media sharing |

Combine flags only when needed. To revoke permissions, disconnect the MCP session in your client and reconnect with narrower flags. An agent with independent shell or filesystem access can read more than MCP permits; for confidential footage, restrict shell/filesystem permissions in the agent as well. The skill alone does not sandbox the host machine.

## Working with Private Footage

1. **Verify the installer origin.** Use the official [GitHub repository](https://github.com/aemwhozz/nooncut) and verify release checksums (`Get-FileHash -Algorithm SHA256` on Windows or `sha256sum` on Linux/macOS).
2. **Use a private OS account and local folder.** To list your films, Nooncut keeps the folder path of each project you open in its own folder on this computer, and sends it nowhere. Source copies, transcripts, caches, history, and exports are standard local files. Nooncut does not implement custom encryption at rest; disk encryption, backups, and OS permissions remain under your control.
3. **Keep session URLs private.** Each local editor session uses a cryptographically random URL prefix, strict `Origin` validation, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `Cross-Origin-Resource-Policy: same-origin`. Anyone with local access to the full session URL can interact with that session while it is running. Stop standalone `nooncut serve` sessions with `Ctrl+C`.
4. **Keep sensitive data local.** Never paste API keys, medical records, client PII, or credentials into prompts, style files, notes, or test videos. Video frames can contain identifiable information even when transcripts are disabled. Nooncut does not automatically blur faces or redact audio/text.
5. **Review deliverables before sharing.** A project folder can contain raw footage, unused takes, and review notes. Export the final MP4/GIF (or an NLE timeline without handles/notes) when sharing with external parties.

## Network Access

Installation downloads pinned dependencies, speech models, and fonts (plus optional browser/FFmpeg runtimes). While the editor or the MCP server is open, Nooncut **asks the public GitHub release page once a day** if there is a newer version. The request carries no project, file or personal data, only the name `Nooncut-Updater`; GitHub sees the IP address, as with any visit. Set `LUME_NO_UPDATE_CHECK=1` to turn it off. Nothing is installed without `nooncut update`.

Web capture (`nooncut showcase --allow-web`), remote reference analysis (`nooncut watch --allow-web`), external avatars, and optional provider quotes are strictly opt-in commands. Third-party services apply their own terms and retention policies.

## Direction, Sound, and Optional Services

Creative direction choices are stored locally. Brand templates live in your local user library, while project templates stay inside the project folder. Selecting an external provider in the UI does not contact any service. Optional provider quotes use the provider's official CLI and your own account only after explicit `--allow-web --consent` flags — Nooncut never automatically submits paid jobs or purchases credits.

3D study folders may contain a 10-second excerpt of your selected audio and executable scene scripts; inspect any third-party scene file before running it.

## Application and Installation Hardening

- **Minimal child process environment:** Subprocesses spawned by Nooncut receive a minimal allowlisted environment (`privacy.mjs`), with telemetry disabled (`DO_NOT_TRACK=1`, `HF_HUB_OFFLINE=1`).
- **Pinned supply chain:** The installer validates npm registry origins and integrity hashes, runs `npm ci --ignore-scripts`, enforces `pip --only-binary=:all: --require-hashes`, and verifies SHA-256 checksums for FFmpeg, Whisper models, and OFL fonts. When Python 3.12 is not pre-installed locally, the installer can optionally fall back to `uv` (`uv venv --python 3.12 --seed`) to provision Python 3.12. Self-updates and the one-line installers verify GitHub Release SHA-256 digests before unpacking.
- **Upload & path containment:** Browser imports enforce a 64 GiB file limit, 128-megapixel image cap, MIME/extension checks, randomized internal IDs, and symlink-resistant path scoping (`scoped()`).
- **Local MCP transports (`stdio` & localhost Streamable HTTP):** Never expose the local editor or `nooncut mcp --http` port to a public network. Streamable HTTP binds strictly to `127.0.0.1`, requires a per-session cryptographic `Authorization: Bearer` token, validates `Origin`, and enforces `Mcp-Session-Id` + `jsonrpc: "2.0"` contracts. Remember that any MCP client connected to Nooncut may forward authorized tool outputs to an external LLM provider.

## Maintenance and Vulnerability Reporting

Run `npm run ci` (or `node --test "tests/*.test.mjs"`), `nooncut privacy --json`, and `nooncut doctor` to verify an installation.

If you discover a security or privacy issue, end your local session, disconnect the agent, and report it privately to the repository maintainer with your Nooncut version and minimal reproduction steps. Never post private footage, credentials, transcripts, local paths, or session URLs in public issues.
