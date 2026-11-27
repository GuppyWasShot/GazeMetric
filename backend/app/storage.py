"""Penyimpanan lokal: SQLite untuk daftar analisis, satu folder per analisis untuk berkasnya.

data/
├── gazemetric.db
└── analyses/<id>/
    ├── asli.<ext>        video yang diunggah
    ├── putar.mp4         salinan H.264 untuk pemutar (bila video asli tidak bisa diputar browser)
    ├── bingkai.csv       hasil per bingkai (format sama dengan CLI)
    └── cuplikan/         bingkai JPEG untuk sorotan, dibuat saat diminta
"""

from __future__ import annotations

import json
import shutil
import sqlite3
import threading
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from . import config

_KOLOM = (
    "id", "nama", "berkas_asli", "dibuat", "status", "tahap", "progres", "pesan",
    "fps_sampel", "durasi_detik", "lebar", "tinggi", "berkas_putar", "ringkasan", "pita_mini",
)


class Penyimpanan:
    def __init__(self, data_dir: Path | None = None):
        self.data_dir = Path(data_dir or config.DATA_DIR)
        (self.data_dir / "analyses").mkdir(parents=True, exist_ok=True)
        self._kunci = threading.Lock()
        self._db = sqlite3.connect(self.data_dir / "gazemetric.db", check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        self._db.execute(
            """CREATE TABLE IF NOT EXISTS analisis (
                id TEXT PRIMARY KEY, nama TEXT NOT NULL, berkas_asli TEXT NOT NULL, dibuat TEXT NOT NULL,
                status TEXT NOT NULL, tahap TEXT, progres REAL DEFAULT 0, pesan TEXT,
                fps_sampel REAL NOT NULL, durasi_detik REAL, lebar INTEGER, tinggi INTEGER,
                berkas_putar TEXT, ringkasan TEXT, pita_mini TEXT)"""
        )
        self._db.commit()

    # --- folder ---------------------------------------------------------------
    def folder(self, id_: str) -> Path:
        return self.data_dir / "analyses" / id_

    def path_bingkai(self, id_: str) -> Path:
        return self.folder(id_) / "bingkai.csv"

    # --- baris ----------------------------------------------------------------
    def buat(self, id_: str, nama: str, berkas_asli: str, fps_sampel: float) -> None:
        with self._kunci:
            self._db.execute(
                "INSERT INTO analisis (id, nama, berkas_asli, dibuat, status, tahap, progres, fps_sampel) "
                "VALUES (?, ?, ?, ?, 'antre', 'Menunggu giliran', 0, ?)",
                (id_, nama, berkas_asli, datetime.now(timezone.utc).isoformat(timespec="seconds"), fps_sampel),
            )
            self._db.commit()

    def perbarui(self, id_: str, **kolom) -> None:
        if not kolom:
            return
        for k in ("ringkasan", "pita_mini"):
            if k in kolom and not isinstance(kolom[k], (str, type(None))):
                kolom[k] = json.dumps(kolom[k], ensure_ascii=False)
        sets = ", ".join(f"{k} = ?" for k in kolom)
        with self._kunci:
            self._db.execute(f"UPDATE analisis SET {sets} WHERE id = ?", (*kolom.values(), id_))
            self._db.commit()

    def ambil(self, id_: str) -> dict | None:
        with self._kunci:
            r = self._db.execute(f"SELECT {', '.join(_KOLOM)} FROM analisis WHERE id = ?", (id_,)).fetchone()
        return _ke_dict(r) if r else None

    def daftar(self) -> list[dict]:
        with self._kunci:
            rows = self._db.execute(f"SELECT {', '.join(_KOLOM)} FROM analisis ORDER BY dibuat DESC").fetchall()
        return [_ke_dict(r) for r in rows]

    def hapus(self, id_: str) -> None:
        with self._kunci:
            self._db.execute("DELETE FROM analisis WHERE id = ?", (id_,))
            self._db.commit()
        shutil.rmtree(self.folder(id_), ignore_errors=True)

    def belum_selesai(self) -> list[dict]:
        return [a for a in self.daftar() if a["status"] in ("antre", "memproses")]

    # --- hasil per bingkai ----------------------------------------------------
    def simpan_bingkai(self, id_: str, df: pd.DataFrame) -> None:
        df.to_csv(self.path_bingkai(id_), index=False)

    def muat_bingkai(self, id_: str) -> pd.DataFrame:
        df = pd.read_csv(self.path_bingkai(id_))
        df["wajah"] = df["wajah"].astype(str).str.lower().isin(["true", "1"])
        return df


def _ke_dict(r: sqlite3.Row) -> dict:
    d = dict(r)
    for k in ("ringkasan", "pita_mini"):
        d[k] = json.loads(d[k]) if d.get(k) else None
    return d
