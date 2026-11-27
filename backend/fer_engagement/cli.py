"""Pemrosesan rekaman lewat terminal, satu video atau satu folder sekaligus.

Contoh:
    python -m fer_engagement.cli rekaman/P01.mp4 --model models/model_fer.keras
    python -m fer_engagement.cli rekaman/ --model models/model_fer.keras --keluaran hasil/

Untuk setiap video <id>.mp4 ditulis:
    hasil/<id>_bingkai.csv    data per bingkai
    hasil/<id>_interval.csv   proporsi ekspresi per interval
dan satu berkas hasil/ringkasan_sesi.csv berisi indikator per sesi (id = nama berkas video),
yang nanti digabung dengan skor instrumen untuk uji korelasi.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import pandas as pd

from .agregasi import agregasi_interval, indikator_sesi
from .konfigurasi import KonfigurasiAgregasi, KonfigurasiPipeline
from .pipeline import PengenalEkspresi, proses_video

EKSTENSI_VIDEO = {".mp4", ".avi", ".mov", ".mkv", ".webm", ".m4v"}


def daftar_video(sumber: Path) -> list[Path]:
    if sumber.is_dir():
        return sorted(p for p in sumber.iterdir() if p.suffix.lower() in EKSTENSI_VIDEO)
    return [sumber]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Analisis temporal ekspresi wajah dari rekaman video.")
    ap.add_argument("sumber", type=Path, help="berkas video atau folder berisi video")
    ap.add_argument("--model", type=Path, default=Path("models/model_fer.keras"))
    ap.add_argument("--keluaran", type=Path, default=Path("hasil"))
    ap.add_argument("--interval", type=int, default=KonfigurasiAgregasi.interval_detik, help="detik per interval")
    ap.add_argument("--batas-deteksi", type=float, default=KonfigurasiAgregasi.batas_deteksi)
    ap.add_argument("--fps", type=float, default=KonfigurasiPipeline.fps_sampel, help="bingkai dianalisis per detik")
    args = ap.parse_args(argv)

    video = daftar_video(args.sumber)
    if not video:
        print(f"Tidak ada video di {args.sumber}", file=sys.stderr)
        return 1
    args.keluaran.mkdir(parents=True, exist_ok=True)
    pengenal = PengenalEkspresi.muat(args.model)
    cfg_p = KonfigurasiPipeline(fps_sampel=args.fps)
    cfg_a = KonfigurasiAgregasi(interval_detik=args.interval, batas_deteksi=args.batas_deteksi)

    ringkasan = []
    for i, path in enumerate(video, 1):
        print(f"[{i}/{len(video)}] {path.name}", flush=True)
        df = proses_video(path, pengenal, cfg_p)
        df.to_csv(args.keluaran / f"{path.stem}_bingkai.csv", index=False)
        agregasi_interval(df, cfg_a).to_csv(args.keluaran / f"{path.stem}_interval.csv", index=False)
        sesi = {"id": path.stem, **indikator_sesi(df, cfg_a)}
        ringkasan.append(sesi)
        print(f"    {sesi['n_bingkai']} bingkai, deteksi wajah {sesi['tingkat_deteksi']:.1%}, "
              f"interval valid {sesi['n_interval_valid']}/{sesi['n_interval']}")

    path_ringkasan = args.keluaran / "ringkasan_sesi.csv"
    pd.DataFrame(ringkasan).to_csv(path_ringkasan, index=False)
    print(f"Ringkasan: {path_ringkasan}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
