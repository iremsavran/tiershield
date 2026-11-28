import os
import wave
import numpy as np

SAMPLE_RATE = 48000
DURATION = 13.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION)

t = np.linspace(0.0, DURATION, NUM_SAMPLES, endpoint=False)
left = np.zeros(NUM_SAMPLES, dtype=np.float64)
right = np.zeros(NUM_SAMPLES, dtype=np.float64)

def add_drone(start, end, base_freq=55.0, amp=0.14, rise=True):
    i0 = int(max(0, start) * SAMPLE_RATE)
    i1 = int(min(DURATION, end) * SAMPLE_RATE)
    if i1 <= i0:
        return
    seg_t = t[i0:i1] - start
    dur = end - start
    env = np.minimum(1.0, seg_t / 0.8) * np.minimum(1.0, (dur - seg_t) / 0.35)
    swell = np.linspace(0.45, 1.15, len(seg_t)) if rise else np.linspace(1.0, 0.3, len(seg_t))
    w_l = (
        np.sin(2 * np.pi * base_freq * seg_t)
        + 0.42 * np.sin(2 * np.pi * (base_freq * 1.5) * seg_t)
        + 0.22 * np.sin(2 * np.pi * (base_freq * 2.004) * seg_t)
    )
    w_r = (
        np.sin(2 * np.pi * (base_freq + 0.25) * seg_t)
        + 0.42 * np.sin(2 * np.pi * (base_freq * 1.5 - 0.2) * seg_t)
        + 0.22 * np.sin(2 * np.pi * (base_freq * 1.996) * seg_t)
    )
    left[i0:i1] += (w_l / 1.65) * env * swell * amp
    right[i0:i1] += (w_r / 1.65) * env * swell * amp

def add_sub_hit(at_time, f_start=125.0, f_end=44.0, dur=0.55, amp=0.28):
    i0 = int(at_time * SAMPLE_RATE)
    i1 = int(min(DURATION, at_time + dur) * SAMPLE_RATE)
    if i1 <= i0 or i0 < 0:
        return
    seg_t = t[i0:i1] - at_time
    freq_curve = f_end + (f_start - f_end) * np.exp(-seg_t * 14.0)
    phase = 2 * np.pi * np.cumsum(freq_curve) / SAMPLE_RATE
    env = np.minimum(1.0, seg_t / 0.008) * np.exp(-seg_t * 6.0)
    sig = np.sin(phase) + 0.18 * np.sin(phase * 2.0) * np.exp(-seg_t * 16.0)
    left[i0:i1] += sig * env * amp
    right[i0:i1] += sig * env * amp

def add_riser(start, end, amp=0.09):
    i0 = int(start * SAMPLE_RATE)
    i1 = int(min(DURATION, end) * SAMPLE_RATE)
    if i1 <= i0:
        return
    seg_t = t[i0:i1] - start
    dur = end - start
    p = np.clip(seg_t / dur, 0.0, 1.0)
    freq = 160.0 + 420.0 * (p ** 2.2)
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    env = (p ** 1.7) * np.clip((dur - seg_t) / 0.08, 0.0, 1.0)
    left[i0:i1] += np.sin(phase) * env * amp
    right[i0:i1] += np.sin(phase * 1.003) * env * amp

def add_shimmer_chord(at_time, dur, freqs, amp=0.12):
    i0 = int(at_time * SAMPLE_RATE)
    i1 = int(min(DURATION, at_time + dur) * SAMPLE_RATE)
    if i1 <= i0 or i0 < 0:
        return
    seg_t = t[i0:i1] - at_time
    env = np.minimum(1.0, seg_t / 0.08) * np.exp(-seg_t * 0.65)
    sig_l = np.zeros_like(seg_t)
    sig_r = np.zeros_like(seg_t)
    for idx, f in enumerate(freqs):
        det = 0.55 if idx % 2 == 0 else -0.55
        sig_l += np.sin(2 * np.pi * (f + det * 0.3) * seg_t) + 0.22 * np.sin(2 * np.pi * (f * 2.0) * seg_t)
        sig_r += np.sin(2 * np.pi * (f - det * 0.3) * seg_t) + 0.20 * np.sin(2 * np.pi * (f * 2.0) * seg_t)
    norm = len(freqs) * 1.25
    left[i0:i1] += (sig_l / norm) * env * amp
    right[i0:i1] += (sig_r / norm) * env * amp

def add_metallic_snap(at_time, amp=0.14):
    i0 = int(at_time * SAMPLE_RATE)
    dur = 0.32
    i1 = int(min(DURATION, at_time + dur) * SAMPLE_RATE)
    if i1 <= i0 or i0 < 0:
        return
    seg_t = t[i0:i1] - at_time
    env = np.minimum(1.0, seg_t / 0.004) * np.exp(-seg_t * 14.0)
    sig = np.sin(2 * np.pi * 880.0 * seg_t) + 0.6 * np.sin(2 * np.pi * 1318.5 * seg_t)
    left[i0:i1] += sig * env * amp
    right[i0:i1] += sig * env * amp

# 0.0 - 8.0s: Deep dark tension drone (breaks briefly at 8.0-8.25s for dramatic trailer breath!)
add_drone(0.0, 8.02, base_freq=55.0, amp=0.15, rise=True)

# Opening low pulse
add_sub_hit(0.15, f_start=105.0, f_end=46.0, dur=0.7, amp=0.22)

# Three razor-sharp rhythm hits: Lock. (2.70s), Deliver. (3.50s), Settle. (4.30s)
add_sub_hit(2.70, f_start=130.0, f_end=48.0, dur=0.45, amp=0.26)
add_sub_hit(3.50, f_start=145.0, f_end=50.0, dur=0.45, amp=0.28)
add_sub_hit(4.30, f_start=165.0, f_end=52.0, dur=0.55, amp=0.30)

# Macro vault glimpse (5.2 - 8.0s): subtle riser + crisp lock-to-settled snap at 6.58s
add_sub_hit(5.20, f_start=120.0, f_end=45.0, dur=0.5, amp=0.20)
add_metallic_snap(6.58, amp=0.15)
add_riser(6.4, 8.02, amp=0.08)

# 8.25s: Dramatic TierShield Emblem Ignition + Full Reveal Resonance
add_sub_hit(8.25, f_start=150.0, f_end=42.0, dur=1.2, amp=0.34)
add_shimmer_chord(8.28, 4.7, [110.0, 164.81, 220.0, 277.18, 329.63, 440.0], amp=0.16)
add_shimmer_chord(10.00, 3.0, [220.0, 329.63, 440.0, 554.37], amp=0.10)

# Master level & clean fade out
stereo = np.stack([left, right], axis=1)
peak = np.max(np.abs(stereo))
if peak > 0.88:
    stereo = stereo * (0.88 / peak)

tail = int(0.55 * SAMPLE_RATE)
stereo[-tail:] *= np.linspace(1.0, 0.0, tail)[:, None]

pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
out_wav = os.path.join(os.path.dirname(os.path.abspath(__file__)), "teaser_soundtrack.wav")
with wave.open(out_wav, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SAMPLE_RATE)
    wf.writeframes(pcm.tobytes())

print(f"Generated teaser_soundtrack.wav: {out_wav} ({os.path.getsize(out_wav) / 1024:.1f} KB)")
