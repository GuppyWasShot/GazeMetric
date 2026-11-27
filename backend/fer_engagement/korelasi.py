"""Uji korelasi Spearman (Persamaan 6) dengan interval kepercayaan bootstrap."""

from __future__ import annotations

import numpy as np
from scipy import stats


def uji_spearman(x, y, n_bootstrap: int = 1000, alpha: float = 0.05, seed: int = 42) -> dict:
    """Mengembalikan ρ, nilai p (dua sisi), n, dan IK (1−alpha) bootstrap persentil.

    Pasangan dengan nilai kosong dibuang. Peringkat kembar ditangani scipy
    (korelasi Pearson antarperingkat). Sampel bootstrap yang salah satu variabelnya
    konstan dilewati karena ρ tidak terdefinisi.
    """
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    lengkap = ~(np.isnan(x) | np.isnan(y))
    x, y = x[lengkap], y[lengkap]
    n = len(x)
    if n < 3:
        raise ValueError(f"Butuh minimal 3 pasangan data lengkap, tersedia {n}")

    hasil = stats.spearmanr(x, y)
    rng = np.random.default_rng(seed)
    rho_boot = []
    for _ in range(n_bootstrap):
        i = rng.integers(0, n, n)
        if np.ptp(x[i]) == 0 or np.ptp(y[i]) == 0:
            continue
        rho_boot.append(stats.spearmanr(x[i], y[i]).statistic)
    ik_bawah, ik_atas = (np.percentile(rho_boot, [100 * alpha / 2, 100 * (1 - alpha / 2)]) if rho_boot else (np.nan, np.nan))
    return {
        "n": n,
        "rho": float(hasil.statistic),
        "p": float(hasil.pvalue),
        "ik_bawah": float(ik_bawah),
        "ik_atas": float(ik_atas),
        "n_bootstrap_terpakai": len(rho_boot),
        "signifikan": bool(hasil.pvalue < alpha),
    }
