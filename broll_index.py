"""Local, offline visual & face indexer for B-roll search (zero external APIs)."""
import argparse
import json
import sys
from io import BytesIO
from pathlib import Path
import subprocess
import numpy as np
from PIL import Image

# Ensure sibling module import works even under PYTHONSAFEPATH=1.
_HERE = str(Path(__file__).resolve().parent)
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

from reframe import load_yunet, detect_faces_yunet


def _extract_frames(ff_bin: str, file_path: str, kind: str, duration: float):
    if kind == "image":
        im = Image.open(file_path).convert("RGB")
        im.thumbnail((320, 320))
        return [np.asarray(im, dtype=np.uint8)]
    dur = max(0.1, float(duration or 1.0))
    count = 3 if dur >= 1.2 else 1
    fps_expr = max(0.02, count / dur)
    cmd = [
        ff_bin, "-nostdin", "-hide_banner", "-loglevel", "error",
        "-protocol_whitelist", "file",
        "-i", file_path,
        "-an", "-vf", f"fps={fps_expr:.4f},scale=320:320:force_original_aspect_ratio=decrease",
        "-frames:v", str(count),
        "-f", "image2pipe", "-vcodec", "png", "pipe:1",
    ]
    raw = subprocess.check_output(cmd)
    sig = b"\x89PNG\r\n\x1a\n"
    frames = []
    for part in raw.split(sig)[1:]:
        im = Image.open(BytesIO(sig + part)).convert("RGB")
        frames.append(np.asarray(im, dtype=np.uint8))
    return frames


def _dominant_palette(rgb: np.ndarray, k: int = 3):
    im = Image.fromarray(rgb)
    im.thumbnail((96, 96))
    q = im.quantize(colors=k).convert("RGB")
    counts = sorted(q.getcolors() or [], reverse=True)
    return [f"#{r:02x}{g:02x}{b:02x}" for _, (r, g, b) in counts[:k]]


def analyze_asset(ff_bin: str, item: dict, session):
    frames = _extract_frames(ff_bin, item["file"], item["kind"], item.get("duration", 0))
    if not frames:
        return {"id": item["id"], "tags": [item["kind"]], "palette": [], "hasFace": False, "motion": 0.0, "luma": 0.0}

    lumas, contrasts, sats, warms = [], [], [], []
    r_means, g_means, b_means = [], [], []
    for f in frames:
        arr = f.astype(np.float32)
        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
        y = 0.299 * r + 0.587 * g + 0.114 * b
        lumas.append(float(np.mean(y)))
        contrasts.append(float(np.std(y)))
        cmax = np.maximum(np.maximum(r, g), b)
        cmin = np.minimum(np.minimum(r, g), b)
        sat = np.where(cmax > 1.0, (cmax - cmin) / np.maximum(cmax, 1.0), 0.0)
        sats.append(float(np.mean(sat)))
        warms.append(float(np.mean(r) - np.mean(b)))
        r_means.append(float(np.mean(r)))
        g_means.append(float(np.mean(g)))
        b_means.append(float(np.mean(b)))

    motion = 0.0
    if len(frames) >= 2:
        diffs = []
        for i in range(1, len(frames)):
            if frames[i].shape == frames[i - 1].shape:
                diffs.append(float(np.mean(np.abs(frames[i].astype(np.float32) - frames[i - 1].astype(np.float32)))))
        if diffs:
            motion = float(np.mean(diffs))

    has_face = False
    closeup = False
    if session is not None:
        for f in frames:
            faces = detect_faces_yunet(f, session)
            if faces:
                has_face = True
                if faces[0][3] * faces[0][4] >= 0.08:
                    closeup = True
                break

    luma = float(np.mean(lumas))
    contrast = float(np.mean(contrasts))
    sat = float(np.mean(sats))
    warm = float(np.mean(warms))
    rm, gm, bm = float(np.mean(r_means)), float(np.mean(g_means)), float(np.mean(b_means))

    w = int(item.get("width") or frames[0].shape[1])
    h = int(item.get("height") or frames[0].shape[0])
    aspect = w / max(1, h)
    orientation = "vertical" if aspect < 0.85 else ("horizontal" if aspect > 1.18 else "square")

    tags = [item["kind"], orientation]
    if orientation == "vertical":
        tags.append("portrait")
    elif orientation == "horizontal":
        tags.extend(["landscape", "wide"])
    if item["kind"] == "image":
        tags.extend(["photo", "still"])

    if luma < 72:
        tags.extend(["dark", "night", "moody"])
    elif luma > 170:
        tags.extend(["bright", "daylight", "clean"])
    else:
        tags.append("balanced")

    if contrast > 62:
        tags.append("high-contrast")
    elif contrast < 28:
        tags.append("soft")

    if sat < 0.08:
        tags.extend(["monochrome", "bw"])
    elif sat > 0.42:
        tags.extend(["vivid", "colorful"])
    elif sat < 0.22:
        tags.append("muted")

    if warm > 18:
        tags.extend(["warm", "golden"])
    elif warm < -18:
        tags.extend(["cool", "blue"])
    else:
        tags.append("neutral")

    if sat >= 0.14:
        if rm > gm + 22 and rm > bm + 22:
            tags.append("red")
        elif gm > rm + 18 and gm > bm + 18:
            tags.append("green")
        elif bm > rm + 18 and bm > gm + 18:
            tags.append("blue")
        elif rm > 140 and gm > 120 and bm < 90:
            tags.extend(["yellow", "amber"])

    if item["kind"] == "video":
        if motion < 3.5:
            tags.extend(["static", "calm"])
        elif motion > 18.0:
            tags.extend(["dynamic", "fast", "action", "motion"])
        else:
            tags.append("motion")

    if has_face:
        tags.extend(["face", "person"])
        if closeup:
            tags.append("closeup")

    palette = _dominant_palette(frames[len(frames) // 2])
    return {
        "id": item["id"],
        "kind": item["kind"],
        "orientation": orientation,
        "duration": round(float(item.get("duration") or 0), 3),
        "luma": round(luma, 1),
        "contrast": round(contrast, 1),
        "saturation": round(sat, 3),
        "motion": round(motion, 2),
        "hasFace": has_face,
        "palette": palette,
        "tags": sorted(set(tags)),
    }


def main():
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("ffmpeg")
    parser.add_argument("--assets", required=True)
    parser.add_argument("--model", default="")
    args = parser.parse_args()

    items = json.loads(Path(args.assets).read_text(encoding="utf-8"))
    session = load_yunet(args.model) if args.model else None
    out = []
    for item in items:
        try:
            out.append(analyze_asset(args.ffmpeg, item, session))
        except Exception:
            out.append({
                "id": item["id"],
                "kind": item.get("kind", "video"),
                "orientation": "horizontal",
                "duration": round(float(item.get("duration") or 0), 3),
                "error": "Could not analyze visual frames.",
                "tags": [item.get("kind", "video")],
                "palette": [],
                "hasFace": False,
            })
    print(json.dumps({"items": out}, ensure_ascii=True))


if __name__ == "__main__":
    main()
