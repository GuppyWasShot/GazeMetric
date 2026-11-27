"""Kartu model untuk halaman Cara Kerja, dibaca dari keluaran notebook pelatihan (backend/kartu_model/)."""

from __future__ import annotations

import json
from functools import lru_cache

import pandas as pd

from fer_engagement.konfigurasi import LABEL

from . import config

# Confusion matrix model terpilih (seed 42) pada 6.566 citra uji teraudit, dari confusion_matrix.png notebook 01.
# Baris = label sebenarnya, kolom = prediksi, urutan LABEL.
CONFUSION_SEED42 = [
    [515, 21, 77, 20, 117, 105, 32],
    [18, 48, 5, 2, 2, 3, 1],
    [136, 10, 358, 24, 127, 164, 106],
    [63, 5, 43, 1396, 120, 34, 49],
    [69, 3, 71, 61, 787, 160, 31],
    [125, 3, 171, 58, 247, 576, 20],
    [20, 2, 61, 15, 19, 11, 455],
]
JUMLAH_PARAMETER = 5_872_455  # model.count_params() pada models/model_fer.keras

ARSITEKTUR = [
    {"blok": "Masukan", "lapisan": "Citra grayscale, nilai 0–255 dinormalisasi di dalam model", "filter": None, "keluaran": "48 × 48 × 1"},
    {"blok": "Konvolusi 1", "lapisan": "2 × (Conv 3×3, BatchNorm, ReLU), MaxPool 2×2, Dropout 0,25", "filter": 64, "keluaran": "24 × 24 × 64"},
    {"blok": "Konvolusi 2", "lapisan": "2 × (Conv 3×3, BatchNorm, ReLU), MaxPool 2×2, Dropout 0,25", "filter": 128, "keluaran": "12 × 12 × 128"},
    {"blok": "Konvolusi 3", "lapisan": "2 × (Conv 3×3, BatchNorm, ReLU), MaxPool 2×2, Dropout 0,25", "filter": 256, "keluaran": "6 × 6 × 256"},
    {"blok": "Konvolusi 4", "lapisan": "2 × (Conv 3×3, BatchNorm, ReLU), MaxPool 2×2, Dropout 0,25", "filter": 512, "keluaran": "3 × 3 × 512"},
    {"blok": "Klasifikasi", "lapisan": "Flatten, Dense 256, BatchNorm, ReLU, Dropout 0,5", "filter": 256, "keluaran": "256"},
    {"blok": "Keluaran", "lapisan": "Dense 7, softmax", "filter": 7, "keluaran": "7"},
]

PELATIHAN = [
    {"nama": "Optimizer", "nilai": "Adam, learning rate awal 0,001"},
    {"nama": "Penurunan learning rate", "nilai": "× 0,5 bila loss validasi tidak membaik 5 epoch"},
    {"nama": "Batch size", "nilai": "64"},
    {"nama": "Epoch", "nilai": "maksimal 100, early stopping patience 10"},
    {"nama": "Loss", "nilai": "cross-entropy berbobot kelas"},
    {"nama": "Augmentasi", "nilai": "rotasi ±10°, geser 10%, zoom 10%, flip horizontal"},
    {"nama": "Seed", "nilai": "42, 123, 2026 (pembagian data tetap)"},
    {"nama": "Perangkat", "nilai": "Google Colab, GPU Tesla T4"},
]


def _csv(nama: str) -> pd.DataFrame | None:
    path = config.TRAINING_DIR / nama
    return pd.read_csv(path) if path.exists() else None


@lru_cache(maxsize=1)
def kartu_model() -> dict:
    meta_path = config.MODEL_PATH.with_suffix(".json")
    meta = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}
    audit_path = config.TRAINING_DIR / "audit_dataset.json"
    audit = json.loads(audit_path.read_text(encoding="utf-8")) if audit_path.exists() else None

    sebaran = _csv("sebaran_kelas.csv")
    seed = _csv("ringkasan_seed.csv")
    laporan = _csv("laporan_per_kelas.csv")

    per_kelas = []
    if laporan is not None:
        laporan = laporan.rename(columns={laporan.columns[0]: "kelas"})
        for r in laporan.to_dict("records"):
            if r["kelas"] in LABEL:
                per_kelas.append({"kelas": r["kelas"], "precision": r["precision"], "recall": r["recall"],
                                  "f1": r["f1-score"], "jumlah": int(r["support"])})

    seed_rows = []
    if seed is not None:
        for r in seed.to_dict("records"):
            seed_rows.append({k: (None if pd.isna(v) else v) for k, v in r.items()
                              if k in ("seed", "epoch_dijalankan", "epoch_terbaik", "durasi_menit", "akurasi_validasi",
                                       "macro_f1_validasi", "akurasi_uji", "macro_f1_uji")})

    return {
        "model": {
            "label": meta.get("label", list(LABEL)),
            "seed_terpilih": meta.get("seed_terpilih"),
            "akurasi_uji": meta.get("akurasi_uji"),
            "macro_f1_uji": meta.get("macro_f1_uji"),
            "tensorflow": meta.get("tensorflow"),
            "jumlah_parameter": JUMLAH_PARAMETER,
        },
        "arsitektur": ARSITEKTUR,
        "pelatihan": PELATIHAN,
        "audit": audit,
        "sebaran": sebaran.to_dict("records") if sebaran is not None else [],
        "seed": seed_rows,
        "per_kelas": per_kelas,
        "confusion": {"label": list(LABEL), "matriks": CONFUSION_SEED42},
    }
