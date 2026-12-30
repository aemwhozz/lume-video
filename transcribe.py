"""Local speech transcription. Auto-selects CUDA if available, otherwise multi-threaded CPU int8 with Silero VAD."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import ctranslate2
import numpy as np
from faster_whisper import WhisperModel


def resolve_config(args):
    cuda_available = False
    try:
        cuda_available = ctranslate2.get_cuda_device_count() > 0
    except Exception:
        cuda_available = False
    device = args.device
    if device == "auto":
        device = "cuda" if cuda_available else "cpu"
    compute_type = "float16" if device == "cuda" else "int8"
    env_beam = os.environ.get("LUME_WHISPER_BEAM")
    beam_size = args.beam if args.beam is not None else (int(env_beam) if env_beam and env_beam.isdigit() else 1)
    env_threads = os.environ.get("LUME_WHISPER_THREADS")
    default_threads = min(os.cpu_count() or 4, 8)
    cpu_threads = args.threads if args.threads is not None else (int(env_threads) if env_threads and env_threads.isdigit() else default_threads)
    return {
        "device": device,
        "compute_type": compute_type,
        "cpu_threads": max(1, cpu_threads),
        "beam_size": max(1, beam_size),
        "vad_filter": not args.no_vad,
    }


def parse_args(argv):
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("model_path", nargs="?")
    parser.add_argument("video", nargs="?")
    parser.add_argument("lang", nargs="?")
    parser.add_argument("--beam", type=int, default=None)
    parser.add_argument("--threads", type=int, default=None)
    parser.add_argument("--no-vad", action="store_true")
    parser.add_argument("--device", choices=["auto", "cpu", "cuda"], default="auto")
    parser.add_argument("--pcm", default=None)
    parser.add_argument("--print-config", action="store_true")
    return parser.parse_args(argv)


def main():
    args = parse_args(sys.argv[1:])
    cfg = resolve_config(args)
    if args.print_config:
        print(json.dumps(cfg, ensure_ascii=True))
        return
    if not args.model_path or not args.video or not args.lang:
        raise ValueError("Usage: transcribe.py MODEL_PATH VIDEO LANG [--beam N] [--threads N] [--no-vad] [--pcm FILE]")

    model_path = str(Path(args.model_path).resolve(strict=True))
    model = WhisperModel(
        model_path,
        device=cfg["device"],
        compute_type=cfg["compute_type"],
        local_files_only=True,
        cpu_threads=cfg["cpu_threads"],
    )
    if args.lang != "auto" and args.lang not in model.supported_languages:
        raise ValueError(f"Language {args.lang} is unavailable in this model. Use --words with a timed transcript.")

    if args.pcm:
        pcm_path = Path(args.pcm).resolve(strict=True)
        audio = np.fromfile(str(pcm_path), dtype="<i2").astype(np.float32) / 32768.0
    else:
        ff = str(Path(args.model_path).parent / "bin" / "ffmpeg.exe") if sys.platform == "win32" else "ffmpeg"
        pcm = subprocess.check_output([
            ff, "-nostdin", "-v", "error",
            "-protocol_whitelist", "file,pipe", "-i", args.video,
            "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0",
            "-ar", "16000", "-ac", "1", "-f", "f32le", "pipe:1",
        ])
        audio = np.frombuffer(pcm, dtype="<f4")

    transcribe_kwargs = dict(
        language=None if args.lang == "auto" else args.lang,
        beam_size=cfg["beam_size"],
        word_timestamps=True,
        condition_on_previous_text=False,
        vad_filter=cfg["vad_filter"],
    )
    if cfg["vad_filter"]:
        transcribe_kwargs["vad_parameters"] = dict(min_silence_duration_ms=350)

    segments, info = model.transcribe(audio, **transcribe_kwargs)
    words = []
    for s in segments:
        for w in s.words or []:
            if w.word.strip():
                words.append(dict(
                    text=w.word.strip(),
                    spaceBefore=w.word[0].isspace(),
                    start=round(w.start, 3),
                    end=round(w.end, 3),
                    probability=round(w.probability, 3),
                ))
    print(json.dumps(dict(language=info.language, words=words), ensure_ascii=True))


if __name__ == "__main__":
    main()
