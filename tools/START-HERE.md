# Lume Video · Quick Start

One folder contains the agent skill, local web app, and CLI. No separate MCP server install is required. Speech models and runtime binaries download on first setup.

Start by describing an idea, opening **Direction & Sound**, and copying the brief for your AI agent. To reuse approved styling, create a collection and save a project or brand template. Run `lume guide creative` for imagery, sound, and 3D workflows.

## Direct Install from GitHub Release

```sh
npx --yes --package=https://github.com/aemwhozz/lume-video/releases/latest/download/lume-video.tgz lume setup
```

Run `lume update` to update the app and skills. See `README.md` for requirements and experimental Linux/macOS support.

## Windows x64

Requires Node.js 22.19+ with npm, Python 3.12 x64 with the `py` launcher, Chrome or Edge, and free disk space for models, binaries, and projects.

1. Extract the **lume-video** folder to a writable location.
2. Run **Install.cmd** once and wait for `lume doctor` to pass. Add `--lite` to skip the 1.62 GB Turbo speech model.
3. Run **Open.cmd** and drop videos, images, and audio into **Media**. Keep the terminal open while editing.
4. Choose **Local agent** or **Web chat**, click **Copy prompt for AI**, and paste into your agent. For web chat, attach only the previews you choose and paste the JSON plan back into **Paste AI plan**.
5. Open **Edits** to review cuts, storyboard, and final video.

## Command Line Quick Reference

```powershell
lume setup
lume doctor
lume version
lume init .\videos\pilot .\take.mp4 --lang en
lume rough .\videos\pilot
lume serve .\videos\pilot --open
lume approve .\videos\pilot all --revision 1
lume render .\videos\pilot --fast
```

## Quick Clips & GIFs

```sh
lume moments clip.mp4 --limit 3 --duration 4 --json
lume clip clip.mp4 --start 12.5 --end 18.0 --fast --output cut.mp4
lume gif clip.mp4 --start 12.5 --duration 3 --width 480 --fps 20 --output cut.gif
```

Full CLI reference is in `GUIDE.md` (`lume help`).
