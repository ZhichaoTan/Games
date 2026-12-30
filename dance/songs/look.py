"""Pictures and numbers of a finished mix (nobody can hear it here): python3 songs/look.py <stems folder> <picture folder> <id> ...
Needs renders made with STEMS=<folder> python3 songs/build.py <id>."""
import sys, os
import numpy as np
try: import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
except ImportError: from unittest.mock import MagicMock; plt = None          # then only the numbers
from scipy.signal import stft
import build, render
from render import SR, LEAD, bands, REF, lufs, blocks
def look(f, stems, pics):
    S = f(); d_ = os.path.join(stems, S.id); z = type('Z', (dict,), dict(__getitem__=lambda q, n: np.load(os.path.join(d_, n + '.npy'))))(); x = z['mix'].astype(float); T16 = lambda a: int((LEAD + S.sec_t(a)) * SR)
    fig, ax = plt.subplots(4, 1, figsize=(20, 20), gridspec_kw=dict(height_ratios=[1, 2.6, 1.6, 1.8])) if plt else (0, [MagicMock() for _ in range(4)]); t = np.arange(0, x.shape[1], 50) / SR; ax[0].plot(t, x[0, ::50], lw=.3); b = blocks(x, .8, .1); ax0 = ax[0].twinx(); ax0.plot(np.arange(len(b)) * .1 + .4, -.691 + 10 * np.log10(b), 'r', lw=1.2); ax0.set_ylim(-30, -5); ax[0].set_xlim(0, t[-1])
    fr, tt, Z = stft(x.mean(0), SR, nperseg=4096, noverlap=3072); P = 20 * np.log10(np.abs(Z) + 1e-7) + 4.5 * np.log2(np.maximum(fr, 30) / 1000)[:, None]; ax[1].pcolormesh(tt[::4], fr[1:], P[1:, ::4], vmin=-85, vmax=-35, cmap='magma', shading='nearest'); ax[1].set_yscale('log'); ax[1].set_ylim(30, 18000)
    rel = lambda c, q: (lambda d: d - d[(c > 45) & (c < 12000)].mean())(q - np.interp(np.log(c), np.log(REF[:, 0]), REF[:, 1])); print('==', S.id, f'loudness {lufs(x):.1f}, peak {20 * np.log10(np.abs(x).max()):.1f} dB, crest {20 * np.log10(np.abs(x).max() / np.sqrt((x ** 2).mean())):.1f} dB, left/right {np.corrcoef(x)[0, 1]:.2f}, side {10 * np.log10(((x[0] - x[1]) ** 2).mean() / ((x[0] + x[1]) ** 2).mean()):.1f} dB')
    names = [n for n in S.tr if os.path.exists(os.path.join(d_, n + '.npy')) and S.ev[n]]; tab = {n: [] for n in names}; heads = []
    for a, n, k, e in S.secs:
        i, j = T16(a * 4), T16((a + n) * 4); c, q = bands(x[:, i:j]); d = rel(c, q); ax[2].semilogx(c, d, label=f'{k}@{a}'); ax[0].axvline(i / SR, color='k', lw=.6); ax[1].axvline(i / SR, color='w', lw=.5); y = x[:, i:j]; heads.append(f'{k[:5]}{a}'); print(f'  {k:7s}@{a:3d} {lufs(y):6.1f} LUFS  peak/loud {20 * np.log10(np.abs(y).max()) - lufs(y):.1f}  low {d[(c > 40) & (c < 120)].mean():+.1f} lowmid {d[(c > 160) & (c < 500)].mean():+.1f} mid {d[(c > 600) & (c < 2500)].mean():+.1f} high {d[(c > 4000) & (c < 12000)].mean():+.1f}')
        for m in names: tab[m].append(lufs(z[m][:, i:j].astype(float)))
    ax[2].legend(fontsize=8); ax[2].set_ylim(-15, 15); ax[2].grid(alpha=.3)
    print('  track     ' + ' '.join(f'{h:>8s}' for h in heads)); [print(f'  {n:9s} ' + ' '.join('       .' if v < -60 else f'{v:8.1f}' for v in tab[n])) for n in names]
    # is the melody covered? its strongest bands against everything else, note by note
    lead = [n for n in names if n in ('vox', 'lead', 'brass', 'mute', 'clar', 'dizi', 'zheng', 'pluck', 'mar', 'bell', 'flute', 'erhu')]; L = sum(z[n].astype(float) for n in lead); R = sum(z[n].astype(float) for n in names if n not in lead); r = {}
    for a, l, m in S.main:
        if a >= S.bars * 16: continue
        i = T16(a) + int(.02 * SR); j = max(i + 2048, min(T16(a + l), i + int(.25 * SR))); w = np.hanning(j - i); A, B = (np.abs(np.fft.rfft(q[:, i:j].mean(0) * w, 1 << 15)) ** 2 for q in (L, R)); fq = np.arange(len(A)) * SR / (1 << 15); f0 = 440 * 2 ** ((m - 69) / 12); s = [10 * np.log10(A[(fq > f0 * h * .97) & (fq < f0 * h * 1.03)].sum() / (B[(fq > f0 * h * .92) & (fq < f0 * h * 1.08)].sum() + 1e-9) + 1e-9) for h in range(1, 7)]; k = [s_[2] for s_ in S.secs if s_[0] * 4 <= a][-1]; r.setdefault(k, []).append(sorted(s)[-3])
    print('  melody over the rest, dB in its third best partial (median, weakest tenth): ' + ', '.join(f'{k} {np.median(v):.0f}/{np.percentile(v, 10):.0f}' for k, v in r.items()))
    i, j = T16(S.secs[3][0] * 4), T16(S.secs[3][0] * 4 + 32); fr, tt, Z = stft(x[:, i:j].mean(0), SR, nperseg=2048, noverlap=1800); P = 20 * np.log10(np.abs(Z) + 1e-7) + 4.5 * np.log2(np.maximum(fr, 30) / 1000)[:, None]; ax[3].pcolormesh(tt, fr[1:], P[1:], vmin=-80, vmax=-30, cmap='magma', shading='nearest'); ax[3].set_yscale('log'); ax[3].set_ylim(40, 16000)
    if plt: plt.tight_layout(); plt.savefig(os.path.join(pics, S.id + '.png'), dpi=60); plt.close()
if __name__ == '__main__':
    for f in build.ALL:
        if f.__name__ in sys.argv[3:]: look(f, sys.argv[1], sys.argv[2])
