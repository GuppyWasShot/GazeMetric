"""Utilitas video: cek apakah browser bisa memutar, konversi ke MP4 H.264, dan cuplikan bingkai."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import cv2

BISA_DIPUTAR = {".mp4", ".m4v", ".mov"}


def ffmpeg_ada() -> bool:
    return shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None


def codec_video(path: Path) -> str | None:
    try:
        keluar = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name",
             "-of", "default=nw=1:nk=1", str(path)],
            capture_output=True, text=True, timeout=60, check=True,
        )
        return keluar.stdout.strip() or None
    except (subprocess.SubprocessError, FileNotFoundError):
        return None


def siapkan_putar(asli: Path, tujuan: Path) -> Path | None:
    """Mengembalikan berkas yang bisa diputar browser, mengonversi bila perlu. None bila tidak bisa."""
    if not ffmpeg_ada():
        return asli if asli.suffix.lower() in BISA_DIPUTAR else None
    if asli.suffix.lower() in BISA_DIPUTAR and codec_video(asli) == "h264":
        return asli
    perintah = [
        "ffmpeg", "-y", "-v", "error", "-i", str(asli),
        "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",  # ukuran asli dipertahankan agar kotak wajah tetap pas
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(tujuan),
    ]
    try:
        subprocess.run(perintah, capture_output=True, timeout=3600, check=True)
        return tujuan
    except (subprocess.SubprocessError, FileNotFoundError):
        tujuan.unlink(missing_ok=True)
        return asli if asli.suffix.lower() in BISA_DIPUTAR else None


def cuplikan(asli: Path, detik: float, kotak: tuple[int, int, int, int] | None, lebar: int = 640) -> bytes | None:
    """JPEG satu bingkai pada detik tertentu, dengan kotak wajah bila ada."""
    cap = cv2.VideoCapture(str(asli))
    if not cap.isOpened():
        return None
    try:
        cap.set(cv2.CAP_PROP_POS_MSEC, detik * 1000.0)
        ok, bingkai = cap.read()
    finally:
        cap.release()
    if not ok:
        return None
    if kotak is not None:
        x, y, w, h = kotak
        tebal = max(2, bingkai.shape[1] // 320)
        cv2.rectangle(bingkai, (x, y), (x + w, y + h), (87, 110, 78), tebal)  # BGR dari warna aksen
    skala = lebar / bingkai.shape[1]
    if skala < 1:
        bingkai = cv2.resize(bingkai, None, fx=skala, fy=skala, interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", bingkai, [cv2.IMWRITE_JPEG_QUALITY, 85])
    return buf.tobytes() if ok else None
