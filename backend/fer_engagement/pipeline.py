"""Video rekaman → data ekspresi per bingkai.

Alur (Gambar 2 artikel): ambil 1 bingkai per detik → deteksi wajah Haar Cascade →
potong, grayscale, 48×48 → klasifikasi CNN → satu baris data per bingkai.
Bingkai tanpa wajah tetap dicatat (wajah=False) dan tidak diberi label ekspresi.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Callable, Iterator, Sequence

import cv2
import numpy as np
import pandas as pd

from .konfigurasi import LABEL, UKURAN_MASUKAN, KonfigurasiPipeline

LEBAR_DETEKSI_MAKS = 960  # bingkai lebih lebar diperkecil dulu agar deteksi wajah cepat


class PengenalEkspresi:
    """Membungkus model Keras hasil notebook 01 beserta metadatanya.

    Model menerima citra grayscale 48×48 bernilai 0–255 (normalisasi ada di dalam model)
    dan mengeluarkan probabilitas softmax untuk setiap label.
    """

    def __init__(self, prediksi: Callable[[np.ndarray], np.ndarray], label: Sequence[str] = LABEL):
        self._prediksi = prediksi
        self.label = tuple(label)

    @classmethod
    def muat(cls, path_model: str | Path) -> "PengenalEkspresi":
        import keras  # impor di sini agar modul lain bisa dipakai tanpa TensorFlow

        path_model = Path(path_model)
        model = keras.models.load_model(path_model)
        label = LABEL
        path_meta = path_model.with_suffix(".json")
        if path_meta.exists():
            label = tuple(json.loads(path_meta.read_text(encoding="utf-8"))["label"])
        if model.output_shape[-1] != len(label):
            raise ValueError(f"Model mengeluarkan {model.output_shape[-1]} kelas, metadata berisi {len(label)} label")
        return cls(lambda x: model.predict(x, verbose=0), label)

    def prediksi(self, wajah: np.ndarray) -> np.ndarray:
        """wajah: (n, 48, 48) uint8 → probabilitas (n, jumlah label)."""
        x = wajah.astype("float32")[..., np.newaxis]
        return np.asarray(self._prediksi(x))


def info_video(path: str | Path) -> dict:
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise ValueError(f"Video tidak dapat dibuka: {path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 0.0
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    info = {
        "fps": fps,
        "jumlah_bingkai": n,
        "durasi_detik": n / fps if fps > 0 else None,
        "lebar": int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
        "tinggi": int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
    }
    cap.release()
    return info


def ambil_bingkai(path: str | Path, fps_sampel: float = 1.0) -> Iterator[tuple[float, np.ndarray]]:
    """Menghasilkan (detik, bingkai BGR) setiap 1/fps_sampel detik.

    Video dibaca berurutan (grab) dan hanya bingkai sasaran yang didekode (retrieve),
    karena seek pada banyak codec tidak presisi.
    """
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise ValueError(f"Video tidak dapat dibuka: {path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 0.0
    jarak = 1.0 / fps_sampel
    sasaran = 0.0
    indeks = 0
    try:
        while cap.grab():
            detik = indeks / fps if fps > 0 else cap.get(cv2.CAP_PROP_POS_MSEC) / 1000.0
            if detik + 1e-6 >= sasaran:
                ok, bingkai = cap.retrieve()
                if ok:
                    yield round(sasaran, 3), bingkai
                sasaran += jarak
            indeks += 1
    finally:
        cap.release()


def buat_detektor() -> cv2.CascadeClassifier:
    path = Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml"
    detektor = cv2.CascadeClassifier(str(path))
    if detektor.empty():
        raise RuntimeError(f"Haar Cascade tidak dapat dimuat: {path}")
    return detektor


def deteksi_wajah(abu: np.ndarray, detektor: cv2.CascadeClassifier, cfg: KonfigurasiPipeline) -> tuple[int, int, int, int] | None:
    """Mengembalikan kotak (x, y, w, h) wajah terbesar pada citra grayscale, atau None."""
    skala = 1.0
    citra = abu
    if abu.shape[1] > LEBAR_DETEKSI_MAKS:
        skala = LEBAR_DETEKSI_MAKS / abu.shape[1]
        citra = cv2.resize(abu, None, fx=skala, fy=skala, interpolation=cv2.INTER_AREA)
    ukuran_min = max(1, int(round(cfg.ukuran_wajah_min * skala)))
    kotak = detektor.detectMultiScale(
        citra, scaleFactor=cfg.scale_factor, minNeighbors=cfg.min_neighbors, minSize=(ukuran_min, ukuran_min)
    )
    if len(kotak) == 0:
        return None
    x, y, w, h = max(kotak, key=lambda k: k[2] * k[3])  # satu partisipan per rekaman → wajah terbesar
    return tuple(int(round(v / skala)) for v in (x, y, w, h))


def potong_wajah(abu: np.ndarray, kotak: tuple[int, int, int, int]) -> np.ndarray:
    x, y, w, h = kotak
    wajah = abu[max(0, y): y + h, max(0, x): x + w]
    return cv2.resize(wajah, (UKURAN_MASUKAN, UKURAN_MASUKAN), interpolation=cv2.INTER_AREA)


def proses_video(
    path: str | Path,
    pengenal: PengenalEkspresi,
    cfg: KonfigurasiPipeline | None = None,
    progres: Callable[[float], None] | None = None,
) -> pd.DataFrame:
    """Memproses satu video dan mengembalikan data per bingkai.

    Kolom: detik, wajah, x, y, w, h, label, skor, p_<label> untuk setiap label.
    progres(f) dipanggil dengan f di 0–1 bila durasi video diketahui.
    """
    cfg = cfg or KonfigurasiPipeline()
    detektor = buat_detektor()
    durasi = info_video(path)["durasi_detik"]

    baris: list[dict] = []
    antrean: list[tuple[int, np.ndarray]] = []  # (indeks baris, wajah 48×48) menunggu inferensi

    def kosongkan_antrean() -> None:
        if not antrean:
            return
        probs = pengenal.prediksi(np.stack([w for _, w in antrean]))
        for (i, _), p in zip(antrean, probs):
            k = int(np.argmax(p))
            baris[i]["label"] = pengenal.label[k]
            baris[i]["skor"] = float(p[k])
            for nama, nilai in zip(pengenal.label, p):
                baris[i][f"p_{nama}"] = float(nilai)
        antrean.clear()

    for detik, bingkai in ambil_bingkai(path, cfg.fps_sampel):
        abu = cv2.cvtColor(bingkai, cv2.COLOR_BGR2GRAY)
        kotak = deteksi_wajah(abu, detektor, cfg)
        data = {"detik": detik, "wajah": kotak is not None, "x": None, "y": None, "w": None, "h": None, "label": None, "skor": None}
        data.update({f"p_{nama}": None for nama in pengenal.label})
        if kotak is not None:
            data.update(dict(zip("xywh", kotak)))
            antrean.append((len(baris), potong_wajah(abu, kotak)))
        baris.append(data)
        if len(antrean) >= cfg.batch_size:
            kosongkan_antrean()
        if progres and durasi:
            progres(min(1.0, detik / durasi))
    kosongkan_antrean()
    if progres:
        progres(1.0)

    kolom = ["detik", "wajah", "x", "y", "w", "h", "label", "skor"] + [f"p_{n}" for n in pengenal.label]
    df = pd.DataFrame(baris, columns=kolom)
    for k in "xywh":
        df[k] = df[k].astype("Int64")
    df["wajah"] = df["wajah"].astype(bool)
    return df
