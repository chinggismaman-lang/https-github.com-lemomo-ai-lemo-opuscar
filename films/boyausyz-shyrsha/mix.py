"""Score + foley for the film, synthesised from scratch (no samples). 120 BPM, C major -> out/mix.wav"""
import os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR, DUR = 48000, 30.0
N = int(SR * DUR); rng = np.random.default_rng(7)
mus, fx = np.zeros((N, 2)), np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(bus, x, t, g=1., pan=0.):
    i = int(t * SR); x = x[:max(0, N - i)]; a = (pan + 1) * np.pi / 4
    bus[i:i + len(x)] += np.outer(x, [np.cos(a), np.sin(a)]) * g * 1.414
T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def bell(m, d=1.6):                       # glockenspiel / music box
    t = T(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 3.2), (2.76, .35, 7), (5.4, .13, 14)]) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .05)
def pluck(m, d=1.1):                      # ukulele: decaying harmonics
    t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * n * t + n) * abs(np.sin(n * .55)) / n ** 1.25 * np.exp(-t * (3 + 1.5 * n)) for n in range(1, 10)) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .05)
def reed(m, d, odd=True, br=.02):         # clarinet (odd) / recorder
    t = T(d); f = hz(m); ph = 2 * np.pi * f * t + .06 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .3) * 2
    h = [(1, 1), (3, .32), (5, .13), (7, .05)] if odd else [(1, 1), (2, .16), (3, .06)]
    return (sum(a * np.sin(n * ph) for n, a in h) + br * rng.standard_normal(len(t))) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .08)
def strum(ch, t, g=.13):
    for i, m in enumerate(ch): put(mus, pluck(m), t + i * .012, g, -.25)
C, F, G, Am = [60, 64, 67, 72], [60, 65, 69, 72], [59, 62, 67, 71], [57, 64, 69, 72]
# --- score ---
for t, m in [(1, 76), (1.5, 79), (2, 77), (3, 74), (3.5, 72), (4, 71)]: put(mus, bell(m), t, .15, .2)      # lonely music box
def groove(t0, chords, g=.12, bass=True):
    for b, ch in enumerate(chords):
        t = t0 + b * 2
        for k in (0, .5, .75, 1, 1.5): strum(ch, t + k, g * (1 if k in (0, 1) else .65))
        if bass:
            for k, m in ((0, ch[0] - 12), (1, ch[2] - 24)): put(mus, reed(m, .42), t + k, .11, .25)
groove(5, [C, F]); groove(9, [Am, G])
for t, m, d in [(5, 72, .4), (5.5, 76, .4), (6, 79, .9), (7, 81, .4), (7.5, 79, .4), (8, 76, .9)]: put(mus, reed(m, d, False), t, .10)
for i, m in enumerate([72, 74, 76, 79, 81, 84]): put(mus, bell(m + 12), 10 + i * .5, .15, -.3 + i * .12)     # one note per bauble
for t, m in [(13, 60), (13.5, 64), (14, 67), (14.5, 71)]: put(mus, pluck(m), t, .2)
for t, m in [(15.05, 74), (16.05, 77)]: put(mus, reed(m, .3), t, .1)                                   # hopeful, unresolved
put(mus, reed(65, .35), 16.75, .1); put(mus, reed(62, .5), 17.05, .1)                                 # then silence
for i, (m, d) in enumerate([(55, .5), (60, .5), (64, .5), (67, 1.)]): put(mus, reed(m, d), 18.1 + i * .5, .11)
put(mus, bell(88, 2), 20, .15)                                                                        # star is on; hold the breath until 22
groove(22, [C, F, G], .15)
for t, m, d in [(22, 72, .4), (22.5, 76, .4), (23, 79, .9), (24, 81, .4), (24.5, 84, .4), (25, 81, .9), (26, 79, .4), (26.5, 83, .4), (27, 86, .4), (27.5, 83, .4), (28, 84, 1.6)]:
    put(mus, reed(m, d, False), t, .11); put(mus, bell(m + 12), t, .085, .3)
strum(C, 28, .24); put(mus, reed(48, 1.4), 28, .13); put(mus, bell(96, 1.9), 28.5, .07)
for i in range(12): put(mus, filt(rng.standard_normal(int(.05 * SR)), 5000, 11000) * np.exp(-T(.05) * 70), 22 + i * .5 + .25, .12, .4)  # shaker
# --- foley ---
def crayon(t0, d, rate=7, g=.2, pan=0.):
    t = T(d); s = np.abs(np.sin(np.pi * rate * t)) ** .7 * (.7 + .3 * np.sin(2 * np.pi * .9 * t)); grain = .55 + .45 * np.sign(np.sin(2 * np.pi * 95 * np.cumsum(s) / SR))
    put(fx, filt(rng.standard_normal(len(t)), 900, 4200) * s * grain * np.minimum(1, np.minimum(t, d - t) / .04), t0, g, pan)
def puff(t, g=.5, f=110, pan=0.):
    x = T(.16); put(fx, np.sin(2 * np.pi * f * x * (1 - x * 1.6)) * np.exp(-x * 26) + .5 * filt(rng.standard_normal(len(x)), 300, 1500) * np.exp(-x * 40), t, g, pan)
def whoosh(t, d, lo, hi, g, pan=0.):
    x = T(d); put(fx, filt(rng.standard_normal(len(x)), lo, hi) * np.sin(np.pi * x / d) ** 2, t, g, pan)
crayon(0, .7, 2, .1, -.2); [crayon(a, .8, 3, .11) for a in (.5, .95, 1.4)]; crayon(2.6, 1.8, 4, .05)
[puff(4.5 + .5 * i, .35, 120, -.8 + .15 * i) for i in range(1, 5)]
crayon(6.3, .5, 9, .12); [crayon(6.6 + .75 * i, .85, 9, .16) for i in range(3)]
for i in range(16): whoosh(9 + i * .25, .13, 700, 3000, .12, .5 - i * .05)                                   # wings
for a in (9.15, 9.35, 13.2, 13.38, 22.6, 22.8): x = T(.1); put(fx, np.sin(2 * np.pi * (3200 * x + 9000 * x * x)) * np.sin(np.pi * x / .1), a, .06, -.2)   # chirps
for i in range(6): x = T(.12); put(fx, np.sin(2 * np.pi * 1900 * x) * np.exp(-x * 60), 10 + i * .5, .12)      # bauble click
[puff(12.95 + i / 6, .13, 170, .7 - i * .05) for i in range(9)]                                         # small boots
[whoosh(a, .4, 400, 1800, .13, .3) for a in (15, 16)]; puff(15.55, .5, 100, .3); puff(16.55, .55, 90, .3)
whoosh(16.8, .6, 300, 900, .12, .3)                                                                     # sigh
x = T(1.6); f = 95 + 45 * np.sin(np.pi * x / 1.6) + 6 * np.sin(2 * np.pi * 7 * x); ck = np.maximum(0, np.sin(2 * np.pi * np.cumsum(f / 7) / SR)) ** 18
put(fx, filt(ck * rng.standard_normal(len(x)) + .4 * ck * np.sin(2 * np.pi * np.cumsum(f * 5) / SR), 250, 2200) * np.sin(np.pi * x / 1.6), 18, .55, .05)  # trunk creak
puff(20, .3, 260, .3); whoosh(20.45, .45, 500, 3500, .28, 0); whoosh(20.95, .35, 500, 2500, .12, -.1)
whoosh(21.75, .5, 2000, 9000, .1); [put(fx, bell(m, 1.3), 22 + i * .045, .06, i * .08 - .3) for i, m in enumerate([84, 88, 91, 96, 100, 103])]
crayon(22, 2.2, 8, .13, -.3); crayon(22.1, 2.1, 7, .13, .3); crayon(24, .7, 6, .13, -.5); crayon(24.75, .95, 6, .13, .5)
[puff(22.5 + .5 * i, .2, 120, -.4) for i in range(14)]
wind = filt(rng.standard_normal(N), 200, 700) * (.6 + .4 * np.sin(2 * np.pi * np.arange(N) / SR / 7)); put(fx, wind, 0, .012)
# --- room + master ---
ir = np.exp(-T(.9) * 7)[:, None] * rng.standard_normal((int(.9 * SR), 2)); ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(mus[:, c] + .4 * fx[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
out = mus + fx * .9 + wet * .16
out[-int(.8 * SR):] *= np.linspace(1, 0, int(.8 * SR))[:, None] ** 1.5
out = np.tanh(out / np.abs(out).max() * 1.25) * .75
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(here + '/out', exist_ok=True)
sf.write(here + '/out/mix.wav', out, SR)
for a in range(0, 30, 2): s = out[a * SR:(a + 2) * SR]; print(f'{a:2d}-{a+2:2d}s rms {20*np.log10(np.sqrt((s**2).mean())+1e-9):6.1f} dB')
s = out[int(17.6 * SR):int(18 * SR)]; print('silence 17.6-18', round(20 * np.log10(np.sqrt((s ** 2).mean())), 1), ' 21.3-21.7', round(20 * np.log10(np.sqrt((out[int(21.3*SR):int(21.7*SR)] ** 2).mean())), 1))
