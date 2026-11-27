"""Data per bingkai → proporsi ekspresi per interval (Persamaan 2) dan indikator per sesi (Tabel 5)."""

from __future__ import annotations

import numpy as np
import pandas as pd

from .konfigurasi import LABEL_NEGATIF, KonfigurasiAgregasi


def label_dari_kolom(df: pd.DataFrame) -> list[str]:
    """Label diambil dari kolom p_<label> agar mengikuti urutan model yang dipakai."""
    return [c[2:] for c in df.columns if c.startswith("p_")]


def agregasi_interval(df: pd.DataFrame, cfg: KonfigurasiAgregasi | None = None) -> pd.DataFrame:
    """Satu baris per interval waktu.

    prop_<label> = bingkai berlabel <label> / bingkai dengan wajah terdeteksi pada interval itu.
    Interval dengan tingkat deteksi < batas_deteksi ditandai valid=False.
    """
    cfg = cfg or KonfigurasiAgregasi()
    label = label_dari_kolom(df)
    kolom = ["interval", "mulai", "selesai", "n_bingkai", "n_wajah", "tingkat_deteksi", "valid", "label_dominan"] + [f"prop_{n}" for n in label]
    if df.empty:
        return pd.DataFrame(columns=kolom)

    ke = (df["detik"] // cfg.interval_detik).astype(int)
    hasil = []
    for i, bagian in df.groupby(ke, sort=True):
        wajah = bagian[bagian["wajah"]]
        n_bingkai, n_wajah = len(bagian), len(wajah)
        hitung = wajah["label"].value_counts()
        prop = {f"prop_{n}": (hitung.get(n, 0) / n_wajah if n_wajah else np.nan) for n in label}
        tingkat = n_wajah / n_bingkai
        hasil.append({
            "interval": int(i),
            "mulai": int(i) * cfg.interval_detik,
            "selesai": (int(i) + 1) * cfg.interval_detik,
            "n_bingkai": n_bingkai,
            "n_wajah": n_wajah,
            "tingkat_deteksi": tingkat,
            "valid": bool(tingkat >= cfg.batas_deteksi),
            "label_dominan": hitung.idxmax() if n_wajah else None,
            **prop,
        })
    return pd.DataFrame(hasil, columns=kolom)


def indikator_sesi(df: pd.DataFrame, cfg: KonfigurasiAgregasi | None = None) -> dict:
    """Indikator satu sesi untuk uji korelasi.

    Tingkat deteksi dihitung dari seluruh bingkai. Proporsi ekspresi dihitung hanya dari
    bingkai pada interval valid, sesuai Metode.
    """
    cfg = cfg or KonfigurasiAgregasi()
    label = label_dari_kolom(df)
    per_interval = agregasi_interval(df, cfg)
    n_bingkai = len(df)
    n_wajah = int(df["wajah"].sum()) if n_bingkai else 0

    valid = set(per_interval.loc[per_interval["valid"], "interval"])
    ke = (df["detik"] // cfg.interval_detik).astype(int) if n_bingkai else pd.Series(dtype=int)
    wajah_valid = df[ke.isin(valid) & df["wajah"]] if n_bingkai else df
    n_valid = len(wajah_valid)
    hitung = wajah_valid["label"].value_counts() if n_valid else pd.Series(dtype=int)

    hasil = {
        "durasi_detik": float(df["detik"].max() + 1.0) if n_bingkai else 0.0,
        "n_bingkai": n_bingkai,
        "n_wajah": n_wajah,
        "tingkat_deteksi": n_wajah / n_bingkai if n_bingkai else np.nan,
        "n_interval": len(per_interval),
        "n_interval_valid": len(valid),
        "n_wajah_interval_valid": n_valid,
    }
    for n in label:
        hasil[f"prop_{n}"] = hitung.get(n, 0) / n_valid if n_valid else np.nan
    negatif = [n for n in LABEL_NEGATIF if n in label]
    hasil["prop_negatif"] = sum(hitung.get(n, 0) for n in negatif) / n_valid if n_valid else np.nan
    hasil["label_dominan"] = hitung.idxmax() if n_valid else None
    return hasil
