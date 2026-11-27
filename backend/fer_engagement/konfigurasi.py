"""Konstanta bersama untuk notebook pelatihan, pipeline, dan dashboard."""

from dataclasses import dataclass

# Urutan alfabetis nama folder FER2013 (sama dengan urutan indeks keluaran model).
# Model yang disimpan notebook juga menyimpan urutan ini di berkas metadata .json;
# pipeline selalu memakai urutan dari metadata model bila tersedia.
LABEL = ("angry", "disgust", "fear", "happy", "neutral", "sad", "surprise")
LABEL_ID = {
    "angry": "Marah",
    "disgust": "Jijik",
    "fear": "Takut",
    "happy": "Senang",
    "neutral": "Netral",
    "sad": "Sedih",
    "surprise": "Terkejut",
}
LABEL_NEGATIF = ("angry", "disgust", "fear", "sad")

UKURAN_MASUKAN = 48  # piksel, grayscale


@dataclass
class KonfigurasiPipeline:
    """Parameter pemrosesan video (Metode: Pemrosesan Video dan Analisis Temporal)."""

    fps_sampel: float = 1.0          # bingkai yang dianalisis per detik
    scale_factor: float = 1.1        # Haar Cascade detectMultiScale
    min_neighbors: int = 5
    ukuran_wajah_min: int = 30       # piksel, sisi terpendek
    batch_size: int = 64             # inferensi CNN


@dataclass
class KonfigurasiAgregasi:
    """Parameter agregasi temporal."""

    interval_detik: int = 60         # panjang interval
    batas_deteksi: float = 0.5       # interval dengan tingkat deteksi di bawah ini ditandai tidak valid
