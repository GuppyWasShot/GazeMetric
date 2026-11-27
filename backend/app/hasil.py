"""Mengubah data per bingkai menjadi bentuk yang dipakai halaman hasil.

Semua angka berasal dari fungsi agregasi prototipe (fer_engagement.agregasi), jadi sama dengan CLI dan artikel.
Sorotan memakai aturan tetap yang bisa dijelaskan, bukan tebakan.
"""

from __future__ import annotations

import math

import numpy as np
import pandas as pd

from fer_engagement.agregasi import agregasi_interval, indikator_sesi, label_dari_kolom
from fer_engagement.konfigurasi import LABEL_ID, LABEL_NEGATIF, KonfigurasiAgregasi

BATAS_DETEKSI = 0.5
TANPA_WAJAH_MIN_DETIK = 5  # rentang tanpa wajah yang lebih pendek tidak dijadikan sorotan
PITA_MINI_SEGMEN = 120


def _angka(v):
    """NaN/NA → None agar aman untuk JSON."""
    if v is None:
        return None
    if isinstance(v, (float, np.floating)):
        return None if math.isnan(v) else float(v)
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.bool_,)):
        return bool(v)
    if v is pd.NA:
        return None
    return v


def bingkai_json(df: pd.DataFrame) -> list[dict]:
    label = label_dari_kolom(df)
    hasil = []
    for r in df.itertuples(index=False):
        d = r._asdict()
        item = {"detik": float(d["detik"]), "wajah": bool(d["wajah"])}
        if item["wajah"]:
            item["kotak"] = [int(d[k]) for k in "xywh"]
            item["label"] = d["label"]
            item["skor"] = float(d["skor"])
            item["prob"] = {n: float(d[f"p_{n}"]) for n in label}
        hasil.append(item)
    return hasil


def interval_json(df: pd.DataFrame, interval_detik: int) -> list[dict]:
    per = agregasi_interval(df, KonfigurasiAgregasi(interval_detik=interval_detik, batas_deteksi=BATAS_DETEKSI))
    label = label_dari_kolom(df)
    hasil = []
    for r in per.to_dict("records"):
        hasil.append({
            "interval": int(r["interval"]),
            "mulai": int(r["mulai"]),
            "selesai": int(r["selesai"]),
            "n_bingkai": int(r["n_bingkai"]),
            "n_wajah": int(r["n_wajah"]),
            "tingkat_deteksi": float(r["tingkat_deteksi"]),
            "valid": bool(r["valid"]),
            "label_dominan": r["label_dominan"] if isinstance(r["label_dominan"], str) else None,
            "proporsi": {n: _angka(r[f"prop_{n}"]) for n in label},
        })
    return hasil


def ringkasan_json(df: pd.DataFrame, interval_detik: int = 60) -> dict:
    s = indikator_sesi(df, KonfigurasiAgregasi(interval_detik=interval_detik, batas_deteksi=BATAS_DETEKSI))
    label = label_dari_kolom(df)
    return {
        "interval_detik": interval_detik,
        "durasi_detik": _angka(s["durasi_detik"]),
        "n_bingkai": int(s["n_bingkai"]),
        "n_wajah": int(s["n_wajah"]),
        "tingkat_deteksi": _angka(s["tingkat_deteksi"]),
        "n_interval": int(s["n_interval"]),
        "n_interval_valid": int(s["n_interval_valid"]),
        "proporsi": {n: _angka(s[f"prop_{n}"]) for n in label},
        "prop_negatif": _angka(s["prop_negatif"]),
        "label_dominan": s["label_dominan"] if isinstance(s["label_dominan"], str) else None,
    }


def pita_mini(df: pd.DataFrame, segmen: int = PITA_MINI_SEGMEN) -> list[str | None]:
    """Ekspresi dominan per segmen waktu untuk pita ekspresi kecil di kartu riwayat."""
    if df.empty:
        return []
    n = min(segmen, len(df))
    hasil = []
    for idx in np.array_split(np.arange(len(df)), n):
        b = df.iloc[idx]
        lab = b.loc[b["wajah"], "label"]
        hasil.append(lab.value_counts().idxmax() if len(lab) else None)
    return hasil


def _waktu(detik: float) -> str:
    detik = int(round(detik))
    return f"{detik // 60}:{detik % 60:02d}"


def _persen(x: float) -> str:
    return f"{x * 100:.0f}%".replace(".", ",")


def _detik_cuplikan(df: pd.DataFrame, mulai: float, selesai: float, label: str | None) -> float:
    """Bingkai paling mewakili: wajah terdeteksi dengan label itu dan keyakinan tertinggi."""
    bagian = df[(df["detik"] >= mulai) & (df["detik"] < selesai) & df["wajah"]]
    if label is not None:
        cocok = bagian[bagian["label"] == label]
        if len(cocok):
            return float(cocok.loc[cocok["skor"].idxmax(), "detik"])
    if len(bagian):
        return float(bagian.iloc[len(bagian) // 2]["detik"])
    return float(mulai)


def sorotan_json(df: pd.DataFrame, interval_detik: int = 60) -> list[dict]:
    """Empat jenis sorotan dengan aturan tetap.

    1. Interval valid dengan proporsi *happy* tertinggi.
    2. Interval valid dengan proporsi ekspresi negatif (angry+disgust+fear+sad) tertinggi.
    3. Rentang terpanjang tanpa wajah terdeteksi (minimal 5 detik).
    4. Perubahan ekspresi dominan terbesar antara dua interval valid berurutan
       (jarak total variasi antar-vektor proporsi).
    """
    if df.empty:
        return []
    label = label_dari_kolom(df)
    per = agregasi_interval(df, KonfigurasiAgregasi(interval_detik=interval_detik, batas_deteksi=BATAS_DETEKSI))
    valid = per[per["valid"]].copy()
    hasil: list[dict] = []

    if len(valid) and "happy" in label and valid["prop_happy"].max() > 0:
        r = valid.loc[valid["prop_happy"].idxmax()]
        hasil.append({
            "jenis": "senang_tertinggi",
            "judul": "Ekspresi senang paling sering",
            "kalimat": f"{_persen(r['prop_happy'])} bingkai berwajah di menit {_waktu(r['mulai'])}–{_waktu(r['selesai'])} berlabel senang.",
            "mulai": int(r["mulai"]), "selesai": int(r["selesai"]), "nilai": float(r["prop_happy"]),
            "label": "happy", "detik_cuplikan": _detik_cuplikan(df, r["mulai"], r["selesai"], "happy"),
        })

    negatif = [n for n in LABEL_NEGATIF if n in label]
    if len(valid) and negatif:
        valid["prop_negatif"] = valid[[f"prop_{n}" for n in negatif]].sum(axis=1)
        if valid["prop_negatif"].max() > 0:
            r = valid.loc[valid["prop_negatif"].idxmax()]
            dominan_neg = max(negatif, key=lambda n: r[f"prop_{n}"])
            hasil.append({
                "jenis": "negatif_tertinggi",
                "judul": "Ekspresi negatif paling sering",
                "kalimat": (f"{_persen(r['prop_negatif'])} bingkai berwajah di menit {_waktu(r['mulai'])}–{_waktu(r['selesai'])} "
                            f"berlabel marah, jijik, takut, atau sedih; terbanyak {LABEL_ID[dominan_neg].lower()}."),
                "mulai": int(r["mulai"]), "selesai": int(r["selesai"]), "nilai": float(r["prop_negatif"]),
                "label": dominan_neg, "detik_cuplikan": _detik_cuplikan(df, r["mulai"], r["selesai"], dominan_neg),
            })

    # rentang tanpa wajah terpanjang
    langkah = float(np.median(np.diff(df["detik"]))) if len(df) > 1 else 1.0
    terbaik, awal = (0.0, None, None), None
    for detik, wajah in zip(df["detik"], df["wajah"]):
        if not wajah and awal is None:
            awal = detik
        if wajah and awal is not None:
            if detik - awal > terbaik[0]:
                terbaik = (detik - awal, awal, detik)
            awal = None
    if awal is not None:
        akhir = float(df["detik"].iloc[-1]) + langkah
        if akhir - awal > terbaik[0]:
            terbaik = (akhir - awal, awal, akhir)
    if terbaik[0] >= TANPA_WAJAH_MIN_DETIK:
        lama, mulai, selesai = terbaik
        hasil.append({
            "jenis": "tanpa_wajah",
            "judul": "Wajah tidak terdeteksi paling lama",
            "kalimat": f"Tidak ada wajah terdeteksi selama {lama:.0f} detik, mulai {_waktu(mulai)}.",
            "mulai": float(mulai), "selesai": float(selesai), "nilai": float(lama),
            "label": None, "detik_cuplikan": float(mulai),
        })

    # perubahan terbesar antarinterval valid berurutan
    if len(valid) >= 2:
        kol = [f"prop_{n}" for n in label]
        terbesar = None
        for (_, a), (_, b) in zip(valid.iterrows(), valid.iloc[1:].iterrows()):
            if b["interval"] != a["interval"] + 1 or a["label_dominan"] == b["label_dominan"]:
                continue
            jarak = 0.5 * float(np.nansum(np.abs(b[kol].to_numpy(float) - a[kol].to_numpy(float))))
            if terbesar is None or jarak > terbesar[0]:
                terbesar = (jarak, a, b)
        if terbesar:
            jarak, a, b = terbesar
            hasil.append({
                "jenis": "perubahan_terbesar",
                "judul": "Perubahan ekspresi terbesar",
                "kalimat": (f"Ekspresi dominan berganti dari {LABEL_ID[a['label_dominan']].lower()} ke "
                            f"{LABEL_ID[b['label_dominan']].lower()} pada {_waktu(b['mulai'])}; "
                            f"{_persen(jarak)} komposisi ekspresi berubah."),
                "mulai": int(a["mulai"]), "selesai": int(b["selesai"]), "nilai": jarak,
                "label": b["label_dominan"], "detik_cuplikan": _detik_cuplikan(df, b["mulai"], b["selesai"], b["label_dominan"]),
            })
    return hasil
