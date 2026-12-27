"""
Generate a warm, seamlessly loopable 24-second Studio Ghibli-inspired pastoral BGM
in F Major (harp arpeggios + soft celesta melody + gentle warm pad) for the orchard math app.
"""
import math
import subprocess
from pathlib import Path

import numpy as np
from scipy.io import wavfile

SR = 44100
DUR = 24.0
OUT_MP3 = Path(__file__).resolve().parent.parent / "public" / "audio" / "bgm_orchard.mp3"
TMP_WAV = Path("/tmp/bgm_orchard.wav")


def note_freq(midi: int) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def add_harp(buf: np.ndarray, t0: float, midi: int, amp: float, pan: float = 0.5) -> None:
    f = note_freq(midi)
    length = min(2.6, DUR - t0)
    if length <= 0:
        return
    n = int(length * SR)
    t = np.arange(n, dtype=np.float32) / SR
    tone = (
        0.70 * np.sin(2 * math.pi * f * t)
        + 0.22 * np.sin(4 * math.pi * f * t) * np.exp(-t * 3.0)
        + 0.08 * np.sin(6 * math.pi * f * t) * np.exp(-t * 5.0)
    )
    env = np.clip(t / 0.015, 0.0, 1.0) * np.exp(-t * 2.2)
    sig = tone * env * amp
    start = int(t0 * SR)
    # Circular add for seamless loop tail
    idx = (start + np.arange(n)) % buf.shape[0]
    buf[idx, 0] += sig * (1.0 - 0.35 * pan)
    buf[idx, 1] += sig * (0.65 + 0.35 * pan)


def add_celesta(buf: np.ndarray, t0: float, midi: int, amp: float, dur: float = 1.6, pan: float = 0.5) -> None:
    f = note_freq(midi)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    tone = (
        0.82 * np.sin(2 * math.pi * f * t)
        + 0.14 * np.sin(4 * math.pi * f * t) * np.exp(-t * 4.5)
        + 0.04 * np.sin(6 * math.pi * f * t) * np.exp(-t * 6.5)
    )
    env = np.clip(t / 0.012, 0.0, 1.0) * np.exp(-t * 2.8)
    sig = tone * env * amp
    start = int(t0 * SR)
    idx = (start + np.arange(n)) % buf.shape[0]
    buf[idx, 0] += sig * (1.0 - 0.4 * pan)
    buf[idx, 1] += sig * (0.6 + 0.4 * pan)


def add_pad(buf: np.ndarray, t0: float, chord: list, dur: float, amp: float) -> None:
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    env = np.sin(math.pi * np.clip(t / dur, 0.0, 1.0)) ** 0.85
    sig = np.zeros(n, dtype=np.float32)
    for midi in chord:
        f = note_freq(midi)
        sig += (0.8 * np.sin(2 * math.pi * f * t) + 0.2 * np.sin(4 * math.pi * f * t)) / len(chord)
    sig *= env * amp
    start = int(t0 * SR)
    idx = (start + np.arange(n)) % buf.shape[0]
    buf[idx, 0] += sig * 0.94
    buf[idx, 1] += sig * 0.94


def main() -> None:
    n_total = int(DUR * SR)
    buf = np.zeros((n_total, 2), dtype=np.float32)

    # 8 bars x 3.0s per bar = 24.0s waltz feel (Fmaj7 - Dm7 - Bbmaj7 - C7 x2)
    chords = [
        [53, 57, 60, 64],  # Fmaj7
        [50, 53, 57, 60],  # Dm7
        [46, 50, 53, 57],  # Bbmaj7
        [48, 52, 55, 58],  # C7
        [53, 57, 60, 64],  # Fmaj7
        [57, 60, 64, 67],  # Am7
        [46, 50, 53, 57],  # Bbmaj7
        [48, 52, 55, 60],  # Csus/C
    ]
    bar_sec = DUR / len(chords)

    for bi, chord in enumerate(chords):
        t0 = bi * bar_sec
        add_pad(buf, t0, [c - 12 for c in chord[:3]], bar_sec + 0.35, 0.045)
        pattern = [0, 1, 2, 3, 2, 1]
        for si, idx in enumerate(pattern):
            st = t0 + si * (bar_sec / 6.0)
            pan = 0.25 + 0.5 * (si % 2)
            add_harp(buf, st, chord[idx] + 12, 0.055 if si == 0 else 0.040, pan)

    # Gentle whimsical music-box / celesta melody floating over the harp
    melody = [
        (0.0, 77, 1.5), (1.5, 76, 1.0), (2.5, 72, 1.0),
        (3.0, 74, 1.5), (4.5, 72, 1.0), (5.5, 69, 1.0),
        (6.0, 70, 1.5), (7.5, 72, 1.0), (8.5, 74, 1.0),
        (9.0, 76, 2.2), (11.2, 72, 1.0),
        (12.0, 77, 1.5), (13.5, 79, 1.0), (14.5, 81, 1.0),
        (15.0, 79, 1.5), (16.5, 76, 1.0), (17.5, 72, 1.0),
        (18.0, 74, 1.5), (19.5, 77, 1.0), (20.5, 76, 1.0),
        (21.0, 72, 2.6),
    ]
    for i, (t0, midi, dur) in enumerate(melody):
        add_celesta(buf, t0, midi, 0.055, dur=dur, pan=0.35 + 0.3 * ((i % 3) / 2.0))

    # Normalize softly so background never competes with narration
    peak = float(np.max(np.abs(buf)))
    if peak > 0:
        buf = buf * (0.42 / peak)

    OUT_MP3.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(buf * 32767.0, -32767, 32767).astype(np.int16)
    wavfile.write(str(TMP_WAV), SR, pcm)

    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(TMP_WAV),
            "-ar", "32000", "-ac", "2", "-b:a", "64k",
            str(OUT_MP3),
        ],
        check=True,
    )
    print(f"OK {OUT_MP3.name} ({OUT_MP3.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
