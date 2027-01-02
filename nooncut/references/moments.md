# Clips, GIFs and highlights

Check the installed commands with `nooncut capabilities --json`. Always identify the source first. A raw file, an edited review and a final delivery have different timelines. A project directory points to its raw master. To include animation, captions and the final mix, give the actual rendered video as input. For a collection use its folder and `--asset ID`. In the app choose **Cortar · MP4 ou GIF** below the video. For a rendered film import it first.

## Exact requests

Use the boundaries the user specified. Times use seconds, MM:SS.mmm or HH:MM:SS.mmm. The end is exclusive. Sub-frame timestamps remain limited by the source video cadence. To address a precise decoded frame range, use zero-based indices. For frames 74 through 121 inclusive pass 74 and 122. The engine reads presentation timestamps, including variable rate material, and checks the output MP4 frame count. This may require decoding a long recording. Never substitute an approximate time when a frame number was given.

```sh
nooncut clip talk.mp4 --start 00:01:12.350 --end 00:01:20.850 --output answer.mp4 --json
nooncut clip talk.mp4 --from-frame 74 --to-frame 122 --output action.mp4 --json
nooncut gif action.mp4 --width 480 --fps 20 --output loop.gif --json
```

MP4 uses H.264 and, when present, AAC unless --silent is requested. GIF uses a custom palette, is silent and loops continuously. Use a short interval of at most 60 seconds. Set the output width between 64 and 1600 and rate between 1 and 50 fps. GIF timing has centisecond resolution. Choose 10, 20 or 25 fps for uniform timing. Large images or fast changes mean bigger files. Prefer MP4 for sound, subtle gradients and longer excerpts.

## When the user asks you to find the moment

1. Get the active selection with `nooncut inbox COLLECTION --json`. Check whether the recording is transcribed. On authorized speech use `nooncut listen COLLECTION ID --json` before a phrase search. Never infer words from a muted GIF.
2. Use `nooncut moments COLLECTION --asset ID --query "actual words" --json` to locate exact consecutive words. A query returns the word boundaries from a cached transcript. Transcription can be wrong. Confirm the phrase and breath before selecting. Use `nooncut hooks PROJECT --json` for lines retained in an existing edit.
3. For action without a transcript use `nooncut moments recording.mp4 --duration 4 --limit 3 --json`. On a scoped collection MCP use nooncut_moments with the current revision and active ID. Queries require text sharing. It samples brightness changes and audio attacks, plus speech boundaries when authorized. A flash, camera shake or a loud edit can score highly. A quiet but important expression can be missed. Review samples on both sides of each candidate and the full action. For meaning, choose the actual proof of the requested result. Give the reason and precise time. Never predict engagement from these signals.
4. If the user asks for a cut, use the selected times. If they ask only for options, return the timecodes and recommendations. Do not edit the project or imply publication. Existing files are protected. Outputs default to a new file next to a standalone input or in a project's exports directory. Load the exported file and confirm first and last frames, duration, audio and any clipped syllables before delivery.
