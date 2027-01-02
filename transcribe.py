"""Local speech transcription with optional offline speaker diarization.
Auto-selects CUDA if available, otherwise multi-threaded CPU int8 with Silero VAD.
"""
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


def _extract_turn_embedding(segment_audio: np.ndarray, sr: int = 16000) -> np.ndarray:
    import librosa
    if len(segment_audio) < 400:
        segment_audio = np.pad(segment_audio, (0, 400 - len(segment_audio)))
    mfcc = librosa.feature.mfcc(y=segment_audio, sr=sr, n_mfcc=14, n_fft=min(512, len(segment_audio)), hop_length=160)
    # Drop mfcc[0] (overall energy) so cosine distance reflects vocal timbre rather than loudness.
    mfcc_timbre = mfcc[1:]
    centroid = librosa.feature.spectral_centroid(y=segment_audio, sr=sr, n_fft=min(512, len(segment_audio)), hop_length=160)
    rolloff = librosa.feature.spectral_rolloff(y=segment_audio, sr=sr, n_fft=min(512, len(segment_audio)), hop_length=160)
    feat = np.concatenate([
        np.mean(mfcc_timbre, axis=1),
        np.std(mfcc_timbre, axis=1),
        [float(np.mean(centroid)) / 2000.0, float(np.mean(rolloff)) / 4000.0],
    ]).astype(np.float32)
    norm = float(np.linalg.norm(feat))
    return feat / norm if norm > 1e-8 else feat


def _cut_tree(tree: np.ndarray, count: int, k: int) -> list[int]:
    """Labels for k groups: replay the first count - k merges of a SciPy linkage tree."""
    groups = {i: [i] for i in range(count)}
    for step in range(count - k):
        a, b = int(tree[step, 0]), int(tree[step, 1])
        groups[count + step] = groups.pop(a) + groups.pop(b)
    labels = [0] * count
    for lbl, members in enumerate(groups.values()):
        for i in members:
            labels[i] = lbl
    return labels


def _silhouette(dists: np.ndarray, labels: list[int]) -> float:
    """Mean silhouette from a distance matrix. A group of one scores 0."""
    marks = np.eye(max(labels) + 1)[labels]
    sizes = marks.sum(axis=0)
    sums = dists @ marks
    rows = np.arange(len(labels))
    own_size = sizes[labels]
    own = sums[rows, labels] / np.maximum(own_size - 1, 1)
    means = sums / sizes
    means[rows, labels] = np.inf
    other = means.min(axis=1)
    widest = np.maximum(own, other)
    scores = np.divide(other - own, widest, out=np.zeros_like(own), where=widest > 0)
    return float(np.where(own_size > 1, scores, 0.0).mean())


def diarize_words(audio: np.ndarray, words: list[dict], sr: int = 16000, num_speakers: int | None = None) -> tuple[list[dict], list[str]]:
    if not words:
        return words, []
    # Group words into speech turns separated by pauses > 0.35s or max 3.5s
    turns = []
    cur = []
    for w in words:
        if cur and (w["start"] - cur[-1]["end"] > 0.35 or w["end"] - cur[0]["start"] > 3.5):
            turns.append(cur)
            cur = []
        cur.append(w)
    if cur:
        turns.append(cur)

    if len(turns) == 1 or (num_speakers is not None and num_speakers <= 1):
        for w in words:
            w["speaker"] = "S1"
        return words, ["S1"]

    embeddings = []
    for t in turns:
        i0 = max(0, int(round(t[0]["start"] * sr)))
        i1 = min(len(audio), max(i0 + 400, int(round(t[-1]["end"] * sr))))
        seg = audio[i0:i1]
        embeddings.append(_extract_turn_embedding(seg, sr))
    X = np.vstack(embeddings).astype(np.float64)

    # Check pairwise cosine spread before clustering
    sim = np.clip(X @ X.T, -1.0, 1.0)
    dists = 1.0 - sim
    np.fill_diagonal(dists, 0.0)
    max_dist = float(np.max(dists))

    # SciPy directly, not scikit-learn: Windows Smart App Control can block scikit-learn's files.
    from scipy.cluster.hierarchy import linkage
    tree = linkage(dists[np.triu_indices(len(turns), 1)], method="average")

    if num_speakers is not None:
        k = max(1, min(int(num_speakers), len(turns)))
    elif max_dist < 0.08:
        k = 1
    else:
        best_k, best_score = 1, 0.14
        upper = min(4, len(turns) - 1) if len(turns) > 2 else min(2, len(turns))
        for cand in range(2, upper + 1):
            labels = _cut_tree(tree, len(turns), cand)
            score = _silhouette(dists, labels) if len(turns) > cand else max_dist
            if score > best_score:
                best_score = score
                best_k = cand
        k = best_k

    if k <= 1:
        raw_labels = [0] * len(turns)
    else:
        raw_labels = _cut_tree(tree, len(turns), k)

    # Map cluster IDs to S1, S2, ... chronologically by first appearance
    remap = {}
    speakers = []
    for lbl in raw_labels:
        if lbl not in remap:
            tag = f"S{len(remap) + 1}"
            remap[lbl] = tag
            speakers.append(tag)

    for turn, lbl in zip(turns, raw_labels):
        tag = remap[lbl]
        for w in turn:
            w["speaker"] = tag
    return words, speakers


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
    parser.add_argument("--diarize", action="store_true")
    parser.add_argument("--speakers", type=int, default=None)
    parser.add_argument("--print-config", action="store_true")
    return parser.parse_args(argv)


def main():
    args = parse_args(sys.argv[1:])
    cfg = resolve_config(args)
    if args.print_config:
        print(json.dumps(cfg, ensure_ascii=True))
        return
    if not args.model_path or not args.video or not args.lang:
        raise ValueError("Usage: transcribe.py MODEL_PATH VIDEO LANG [--beam N] [--threads N] [--no-vad] [--pcm FILE] [--diarize] [--speakers N]")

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
    speakers = []
    if args.diarize and words:
        words, speakers = diarize_words(audio, words, sr=16000, num_speakers=args.speakers)
    out = dict(language=info.language, words=words)
    if speakers:
        out["speakers"] = speakers
    print(json.dumps(out, ensure_ascii=True))


if __name__ == "__main__":
    main()
