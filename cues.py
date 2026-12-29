"""47 log-spaced bands and transient candidates for a short, authorized audio excerpt."""
import json
import sys

import numpy as np


def analyse(samples, fps):
    rate = 48000
    count = (len(samples) * fps + rate - 1) // rate
    padded = np.pad(samples, (2304, 2304))
    window = np.hanning(4608)
    freqs = np.fft.rfftfreq(8192, 1 / rate)
    edges = np.geomspace(28, 13500, 48)
    boundaries = np.searchsorted(freqs, edges)
    levels = []
    for i in range(count):
        at = i * rate // fps
        spectrum = np.abs(np.fft.rfft(padded[at:at + 4608] * window, n=8192))
        energy = np.concatenate(([0.], np.cumsum(spectrum ** 2)))
        levels.append(np.sqrt(np.maximum(0, np.diff(energy[boundaries]))))
    s = np.asarray(levels)
    if s.max() > 0.001:
        scale = np.maximum(s.max(axis=0) ** .6 * s.max() ** .4, .0001)
        s = np.clip((20 * np.log10(np.maximum(s, 1e-12) / scale) + 52) / 52, 0, 1)
    else:
        s[:] = 0
    flux = np.maximum(0, np.diff(s, axis=0, prepend=np.zeros((1, 47)))).mean(axis=1)
    peaks = []
    radius = max(1, round(fps * .085))
    threshold = max(.025, flux.mean() + .65 * flux.std())
    for i, value in enumerate(flux):
        if value <= threshold:
            continue
        start = max(0, i - radius)
        if start + int(flux[start:i + radius + 1].argmax()) == i:
            peaks.append(dict(frame=i, seconds=round(i / fps, 4), strength=round(float(value), 4)))
    for i in range(1, count):
        s[i] = np.maximum(s[i], s[i - 1] * (.926 ** (30 / fps)))
    return dict(frames=count, fps=fps, candidates=peaks, levels=s.round(3).tolist(),
                bandEdgesHz=edges.round(1).tolist())


if __name__ == '__main__':
    pcm = np.frombuffer(sys.stdin.buffer.read(), dtype='<f4').astype(float)
    pcm = np.clip(np.nan_to_num(pcm), -1, 1)
    if not len(pcm):
        raise ValueError("no samples")
    print(json.dumps(analyse(pcm, int(sys.argv[1])), allow_nan=False))
