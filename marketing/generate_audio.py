import math
import os
import wave
import numpy as np

SAMPLE_RATE = 48000
DURATION = 24.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION)

t = np.linspace(0.0, DURATION, NUM_SAMPLES, endpoint=False)
left = np.zeros(NUM_SAMPLES, dtype=np.float64)
right = np.zeros(NUM_SAMPLES, dtype=np.float64)

def add_pad_chord(start, end, freqs, amp=0.055, fade_in=1.1, fade_out=1.2):
    i0 = int(max(0, start) * SAMPLE_RATE)
    i1 = int(min(DURATION, end) * SAMPLE_RATE)
    if i1 <= i0:
        return
    seg_t = t[i0:i1] - start
    dur = end - start
    env = np.ones_like(seg_t)
    fi = min(fade_in, dur * 0.45)
    fo = min(fade_out, dur * 0.45)
    in_mask = seg_t < fi
    out_mask = seg_t > (dur - fo)
    env[in_mask] = 0.5 - 0.5 * np.cos(np.pi * seg_t[in_mask] / fi)
    env[out_mask] = 0.5 - 0.5 * np.cos(np.pi * (dur - seg_t[out_mask]) / fo)
    # Gentle breathing LFO
    breath = 0.88 + 0.12 * np.sin(2 * np.pi * 0.35 * seg_t)
    sig_l = np.zeros_like(seg_t)
    sig_r = np.zeros_like(seg_t)
    for idx, f in enumerate(freqs):
        detune = 0.45 if idx % 2 == 0 else -0.45
        w_l = np.sin(2 * np.pi * (f + detune * 0.3) * seg_t) + 0.28 * np.sin(2 * np.pi * (f * 2.0) * seg_t)
        w_r = np.sin(2 * np.pi * (f - detune * 0.3) * seg_t) + 0.24 * np.sin(2 * np.pi * (f * 2.0) * seg_t)
        sig_l += w_l
        sig_r += w_r
    norm = len(freqs) * 1.3
    left[i0:i1] += (sig_l / norm) * env * breath * amp
    right[i0:i1] += (sig_r / norm) * env * breath * amp

def add_chime(at_time, freqs, dur=1.25, amp=0.085, spread=0.045):
    for idx, f in enumerate(freqs):
        t0 = at_time + idx * spread
        i0 = int(t0 * SAMPLE_RATE)
        i1 = int(min(DURATION, t0 + dur) * SAMPLE_RATE)
        if i1 <= i0 or i0 < 0:
            continue
        seg_t = t[i0:i1] - t0
        attack = np.minimum(1.0, seg_t / 0.012)
        decay = np.exp(-seg_t * 3.6)
        env = attack * decay
        tone = (
            np.sin(2 * np.pi * f * seg_t)
            + 0.25 * np.sin(2 * np.pi * (f * 2.0) * seg_t) * np.exp(-seg_t * 5.0)
            + 0.08 * np.sin(2 * np.pi * (f * 3.0) * seg_t) * np.exp(-seg_t * 7.5)
        )
        pan = 0.5 + (0.14 if idx % 2 == 0 else -0.14)
        left[i0:i1] += tone * env * amp * (1.0 - pan * 0.3)
        right[i0:i1] += tone * env * amp * (0.7 + pan * 0.3)

def add_ui_click(at_time, amp=0.14):
    i0 = int(at_time * SAMPLE_RATE)
    dur = 0.045
    i1 = int(min(DURATION, at_time + dur) * SAMPLE_RATE)
    if i1 <= i0 or i0 < 0:
        return
    seg_t = t[i0:i1] - at_time
    click = np.sin(2 * np.pi * (1450.0 - 900.0 * (seg_t / dur)) * seg_t) * np.exp(-seg_t * 110.0)
    left[i0:i1] += click * amp
    right[i0:i1] += click * amp

def add_soft_pulse(at_time, freq=98.0, dur=0.55, amp=0.09):
    i0 = int(at_time * SAMPLE_RATE)
    i1 = int(min(DURATION, at_time + dur) * SAMPLE_RATE)
    if i1 <= i0 or i0 < 0:
        return
    seg_t = t[i0:i1] - at_time
    env = np.minimum(1.0, seg_t / 0.04) * np.exp(-seg_t * 5.2)
    sub = np.sin(2 * np.pi * freq * seg_t)
    left[i0:i1] += sub * env * amp
    right[i0:i1] += sub * env * amp

# Subtle institutional fintech ambient progression (D minor 9 -> Bb maj 7 -> C add 9 -> D maj 9 resolution)
add_pad_chord(0.0, 4.6, [146.83, 220.00, 261.63, 329.63], amp=0.09, fade_in=0.5, fade_out=1.0)
add_pad_chord(4.0, 8.2, [116.54, 174.61, 220.00, 293.66], amp=0.11, fade_in=0.9, fade_out=1.0)
add_pad_chord(7.4, 12.6, [130.81, 196.00, 246.94, 293.66], amp=0.105, fade_in=0.9, fade_out=1.0)
add_pad_chord(12.0, 19.1, [146.83, 220.00, 261.63, 349.23], amp=0.11, fade_in=0.9, fade_out=1.1)
add_pad_chord(18.6, 21.5, [130.81, 196.00, 293.66, 329.63], amp=0.105, fade_in=0.7, fade_out=0.9)
add_pad_chord(21.0, 24.0, [146.83, 220.00, 293.66, 369.99, 440.00], amp=0.125, fade_in=0.8, fade_out=1.4)

# Scene transition subtle sub pulses
for pulse_t, f in [(0.15, 73.4), (4.2, 87.3), (7.5, 98.0), (12.2, 98.0), (18.8, 110.0), (21.2, 73.4)]:
    add_soft_pulse(pulse_t, freq=f, dur=0.65, amp=0.095)

# Scene 2: Introducing TierShield shimmer
add_chime(4.25, [440.0, 587.33], dur=1.4, amp=0.065, spread=0.06)

# Scene 3: Milestones appearing + Lock Vault click & chime
add_ui_click(8.15, amp=0.06)
add_ui_click(8.60, amp=0.06)
add_ui_click(9.05, amp=0.06)
add_ui_click(10.48, amp=0.16)
add_chime(10.58, [523.25, 659.25, 783.99], dur=1.4, amp=0.075, spread=0.05)

# Scene 4: Approve & Release 2,500 USDC hero click + bright settlement chime
add_ui_click(15.08, amp=0.18)
add_chime(15.18, [587.33, 739.99, 880.0, 1174.66], dur=1.8, amp=0.085, spread=0.055)

# Scene 5: Three proof pillars subtle ticks
add_ui_click(19.10, amp=0.07)
add_ui_click(19.28, amp=0.07)
add_ui_click(19.46, amp=0.07)

# Scene 6: Brand resolution chime
add_chime(21.25, [440.0, 587.33, 739.99, 880.0], dur=2.2, amp=0.075, spread=0.07)

# Master gentle soft-clip & fade-out tail
stereo = np.stack([left, right], axis=1)
peak = np.max(np.abs(stereo))
if peak > 0.85:
    stereo = stereo * (0.85 / peak)

# Ensure exact 0 silence at very end
tail_len = int(0.4 * SAMPLE_RATE)
stereo[-tail_len:] *= np.linspace(1.0, 0.0, tail_len)[:, None]

pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
out_wav = os.path.join(os.path.dirname(os.path.abspath(__file__)), "soundtrack.wav")
with wave.open(out_wav, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SAMPLE_RATE)
    wf.writeframes(pcm.tobytes())

print(f"Generated soundtrack.wav: {out_wav} ({os.path.getsize(out_wav) / 1024:.1f} KB)")
