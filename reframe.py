"""Local, offline face-tracking auto-reframe using YuNet ONNX (MIT) with zero-download saliency fallback."""
import argparse
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image

YUNET_SHA256 = "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4"
INPUT_SIZE = 640


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def load_yunet(model_path: str | None):
    if not model_path:
        return None
    p = Path(model_path)
    if not p.is_file():
        return None
    if sha256_file(p) != YUNET_SHA256:
        raise ValueError("YuNet model SHA-256 mismatch.")
    try:
        import onnxruntime as ort
    except ImportError:
        return None
    return ort.InferenceSession(str(p), providers=["CPUExecutionProvider"])


def _letterbox_bgr(rgb: np.ndarray):
    h, w, _ = rgb.shape
    scale = min(INPUT_SIZE / w, INPUT_SIZE / h)
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    resized = np.asarray(Image.fromarray(rgb).resize((nw, nh), Image.BILINEAR), dtype=np.float32)
    canvas = np.zeros((INPUT_SIZE, INPUT_SIZE, 3), dtype=np.float32)
    pad_x = (INPUT_SIZE - nw) // 2
    pad_y = (INPUT_SIZE - nh) // 2
    canvas[pad_y:pad_y + nh, pad_x:pad_x + nw, :] = resized[:, :, ::-1]  # RGB -> BGR
    tensor = np.transpose(canvas, (2, 0, 1))[np.newaxis, :, :, :]
    return tensor, scale, pad_x, pad_y


def detect_faces_yunet(rgb: np.ndarray, session, score_thresh: float = 0.62):
    h, w, _ = rgb.shape
    tensor, scale, pad_x, pad_y = _letterbox_bgr(rgb)
    outputs = session.run(None, {"input": tensor})
    # Outputs ordered: cls_8, cls_16, cls_32, obj_8, obj_16, obj_32, bbox_8, bbox_16, bbox_32, kps_*
    faces = []
    for idx, stride in enumerate((8, 16, 32)):
        cls = np.clip(outputs[idx][0, :, 0], 0.0, 1.0)
        obj = np.clip(outputs[idx + 3][0, :, 0], 0.0, 1.0)
        scores = np.sqrt(cls * obj)
        mask = scores >= score_thresh
        if not np.any(mask):
            continue
        bbox = outputs[idx + 6][0]
        cols = INPUT_SIZE // stride
        indices = np.nonzero(mask)[0]
        for i in indices:
            row = i // cols
            col = i % cols
            cx = (col + float(bbox[i, 0])) * stride
            cy = (row + float(bbox[i, 1])) * stride
            bw = math.exp(min(10.0, float(bbox[i, 2]))) * stride
            bh = math.exp(min(10.0, float(bbox[i, 3]))) * stride
            nx = ((cx - pad_x) / scale) / max(1, w)
            ny = ((cy - pad_y - 0.08 * bh) / scale) / max(1, h)
            nw = (bw / scale) / max(1, w)
            nh = (bh / scale) / max(1, h)
            if 0.0 <= nx <= 1.0 and 0.0 <= ny <= 1.0 and nw > 0.01 and nh > 0.01:
                faces.append((float(scores[i]), nx, ny, nw, nh))
    if not faces:
        return []
    # Pick best face weighted by confidence, area, and gentle center bias
    faces.sort(
        key=lambda f: f[0] * math.sqrt(max(1e-4, f[3] * f[4])) * (1.0 - 0.25 * abs(f[1] - 0.5)),
        reverse=True,
    )
    return faces


def saliency_focus(frames_rgb: list[np.ndarray]):
    if not frames_rgb:
        return 0.5, 0.45, 0.2
    gray = [np.mean(f.astype(np.float32), axis=2) for f in frames_rgb]
    h, w = gray[0].shape
    energy = np.zeros((h, w), dtype=np.float32)
    for idx, g in enumerate(gray):
        gx = np.abs(np.diff(g, axis=1, prepend=g[:, :1]))
        gy = np.abs(np.diff(g, axis=0, prepend=g[:1, :]))
        energy += (gx + gy)
        if idx > 0:
            energy += 2.0 * np.abs(g - gray[idx - 1])
    # Gentle upper-center prior (rule of thirds)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    prior = np.exp(-(((xx / max(1, w - 1) - 0.5) / 0.45) ** 2 + ((yy / max(1, h - 1) - 0.42) / 0.45) ** 2))
    weight = energy * (0.4 + 0.6 * prior)
    total = float(np.sum(weight))
    if total <= 1e-6:
        return 0.5, 0.45, 0.25
    cx = float(np.sum(weight * (xx / max(1, w - 1))) / total)
    cy = float(np.sum(weight * (yy / max(1, h - 1))) / total)
    return cx, cy, 0.45


def sample_frames(ff_bin: str, video_path: str, start: float, end: float, sample_fps: float, max_samples: int = 8):
    ext = Path(video_path).suffix.lower()
    if ext in {".jpg", ".jpeg", ".png", ".webp", ".bmp"}:
        im = Image.open(video_path).convert("RGB")
        im.thumbnail((320, 320))
        return [np.asarray(im, dtype=np.uint8)]
    dur = max(0.05, end - start)
    count = max(1, min(max_samples, int(round(dur * sample_fps)) or 1))
    fps_expr = max(0.1, count / dur)
    cmd = [
        ff_bin, "-nostdin", "-hide_banner", "-loglevel", "error",
        "-protocol_whitelist", "file",
        "-ss", f"{max(0.0, start):.3f}", "-t", f"{dur:.3f}",
        "-i", video_path,
        "-an", "-vf", f"fps={fps_expr:.4f},scale=320:320:force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2",
        "-frames:v", str(count),
        "-f", "image2pipe", "-vcodec", "png", "pipe:1",
    ]
    raw = subprocess.check_output(cmd)
    # Split concatenated PNG streams by signature
    sig = b"\x89PNG\r\n\x1a\n"
    parts = raw.split(sig)[1:]
    frames = []
    from io import BytesIO
    for part in parts:
        im = Image.open(BytesIO(sig + part)).convert("RGB")
        frames.append(np.asarray(im, dtype=np.uint8))
    return frames


def smooth_points(points: list[tuple[float, float]], smooth: float = 0.8):
    if not points:
        return 0.5, 0.45
    alpha = max(0.05, min(1.0, 1.0 - smooth))
    sx, sy = points[0]
    for x, y in points[1:]:
        if abs(x - sx) > 0.025:
            sx = alpha * x + (1.0 - alpha) * sx
        if abs(y - sy) > 0.025:
            sy = alpha * y + (1.0 - alpha) * sy
    return max(0.15, min(0.85, sx)), max(0.2, min(0.75, sy))


def main():
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("ffmpeg")
    parser.add_argument("video")
    parser.add_argument("--model", default="")
    parser.add_argument("--shots", required=True)
    parser.add_argument("--fps", type=float, default=2.0)
    parser.add_argument("--smooth", type=float, default=0.75)
    args = parser.parse_args()

    shots = json.loads(Path(args.shots).read_text(encoding="utf-8"))
    session = load_yunet(args.model) if args.model else None
    results = []
    for s in shots:
        vid = s.get("video") or args.video
        frames = sample_frames(args.ffmpeg, vid, float(s["start"]), float(s["end"]), args.fps)
        face_pts = []
        confs = []
        if session is not None:
            for rgb in frames:
                found = detect_faces_yunet(rgb, session)
                if found:
                    best = found[0]
                    face_pts.append((best[1], best[2]))
                    confs.append(best[0])
        if face_pts:
            fx, fy = smooth_points(face_pts, args.smooth)
            results.append({
                "id": s["id"],
                "focus": [round(fx, 3), round(fy, 3)],
                "confidence": round(float(np.mean(confs)), 3),
                "method": "yunet-onnx",
                "facesDetected": len(face_pts),
                "samples": len(frames),
            })
        else:
            cx, cy, conf = saliency_focus(frames)
            fx, fy = smooth_points([(cx, cy)], args.smooth)
            results.append({
                "id": s["id"],
                "focus": [round(fx, 3), round(fy, 3)],
                "confidence": round(conf, 3),
                "method": "saliency-motion",
                "facesDetected": 0,
                "samples": len(frames),
            })
    print(json.dumps({"model": "yunet-onnx" if session is not None else "saliency-motion", "shots": results}, ensure_ascii=True))


if __name__ == "__main__":
    main()
