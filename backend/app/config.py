"""Lokasi berkas dan pengaturan. Bisa ditimpa lewat variabel lingkungan GAZEMETRIC_*."""

from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
WEB_DIR = BACKEND_DIR.parent

# Paket fer_engagement (pipeline, agregasi) ada di folder backend; pastikan bisa diimpor dari mana pun
# server dijalankan.
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

DATA_DIR = Path(os.environ.get("GAZEMETRIC_DATA", WEB_DIR / "data"))
MODEL_PATH = Path(os.environ.get("GAZEMETRIC_MODEL", BACKEND_DIR / "models" / "model_fer.keras"))
# Keluaran notebook pelatihan (metrik, sebaran data, audit) untuk halaman Cara Kerja.
TRAINING_DIR = Path(os.environ.get("GAZEMETRIC_TRAINING", BACKEND_DIR / "kartu_model"))
FRONTEND_DIST = Path(os.environ.get("GAZEMETRIC_FRONTEND", WEB_DIR / "frontend" / "dist"))

EKSTENSI_VIDEO = {".mp4", ".m4v", ".mov", ".avi", ".mkv", ".webm"}
FPS_PILIHAN = (0.5, 1.0, 2.0)
INTERVAL_MIN, INTERVAL_MAKS = 10, 600
