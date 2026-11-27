import importlib
import sys
import time
from pathlib import Path

import cv2
import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import app.config  # noqa: E402,F401  (menambahkan folder backend ke sys.path)
from fer_engagement.konfigurasi import LABEL  # noqa: E402


def tulis_video(path: Path, detik: int, fps: int = 10, ukuran=(320, 240)) -> None:
    out = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"MJPG"), fps, ukuran)
    for i in range(detik * fps):
        bingkai = np.full((ukuran[1], ukuran[0], 3), 128, np.uint8)
        cv2.putText(bingkai, str(i), (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
        out.write(bingkai)
    out.release()


@pytest.fixture
def klien(tmp_path, monkeypatch):
    """TestClient dengan folder data sementara dan model tiruan (tanpa TensorFlow)."""
    monkeypatch.setenv("GAZEMETRIC_DATA", str(tmp_path / "data"))
    monkeypatch.setenv("GAZEMETRIC_FRONTEND", str(tmp_path / "tidak_ada"))
    import app.config
    import app.main
    importlib.reload(app.config)
    importlib.reload(app.main)

    from fer_engagement.pipeline import PengenalEkspresi
    import app.jobs

    tiruan = PengenalEkspresi(lambda x: np.tile(np.eye(len(LABEL))[3], (len(x), 1)))
    monkeypatch.setattr(app.jobs.Pekerja, "pengenal", lambda self: tiruan)

    from fastapi.testclient import TestClient
    with TestClient(app.main.app) as c:
        yield c


def tunggu_selesai(klien, id_, batas=30.0):
    awal = time.monotonic()
    while time.monotonic() - awal < batas:
        a = klien.get(f"/api/analyses/{id_}").json()
        if a["status"] in ("selesai", "gagal"):
            return a
        time.sleep(0.1)
    raise AssertionError("analisis tidak selesai tepat waktu")
