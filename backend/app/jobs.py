"""Antrean analisis video yang berjalan di satu thread latar belakang.

Satu pekerja saja: model TensorFlow dimuat sekali dan video diproses bergiliran, sehingga laptop tidak
kehabisan memori bila beberapa video diunggah sekaligus.
"""

from __future__ import annotations

import logging
import queue
import threading
import time
from typing import Callable

from fer_engagement.konfigurasi import KonfigurasiPipeline
from fer_engagement.pipeline import PengenalEkspresi, info_video, proses_video

from . import config, hasil, video
from .storage import Penyimpanan

log = logging.getLogger("gazemetric.jobs")


class Dibatalkan(Exception):
    pass


class Pekerja:
    def __init__(self, simpan: Penyimpanan, muat_pengenal: Callable[[], PengenalEkspresi] | None = None):
        self.simpan = simpan
        self._muat_pengenal = muat_pengenal or (lambda: PengenalEkspresi.muat(config.MODEL_PATH))
        self._pengenal: PengenalEkspresi | None = None
        self._antrean: queue.Queue[str] = queue.Queue()
        self._batal: set[str] = set()
        self._thread = threading.Thread(target=self._jalan, name="gazemetric-pekerja", daemon=True)

    def mulai(self) -> None:
        # Analisis yang terputus karena server dimatikan: yang sedang diproses ditandai gagal,
        # yang masih antre dilanjutkan.
        for a in self.simpan.belum_selesai():
            if a["status"] == "memproses":
                self.simpan.perbarui(a["id"], status="gagal", tahap="Terhenti",
                                     pesan="Server dihentikan sebelum analisis selesai. Unggah ulang videonya.")
            else:
                self._antrean.put(a["id"])
        self._thread.start()

    def tambah(self, id_: str) -> None:
        self._antrean.put(id_)

    def batalkan(self, id_: str) -> None:
        self._batal.add(id_)

    @property
    def model_siap(self) -> bool:
        return self._pengenal is not None

    def pengenal(self) -> PengenalEkspresi:
        if self._pengenal is None:
            self._pengenal = self._muat_pengenal()
        return self._pengenal

    # ------------------------------------------------------------------------
    def _jalan(self) -> None:
        while True:
            id_ = self._antrean.get()
            if id_ in self._batal or self.simpan.ambil(id_) is None:
                self._batal.discard(id_)
                continue
            try:
                self._proses(id_)
            except Dibatalkan:
                log.info("Analisis %s dibatalkan", id_)
            except Exception as e:  # noqa: BLE001 — kegagalan satu video tidak boleh mematikan pekerja
                log.exception("Analisis %s gagal", id_)
                if self.simpan.ambil(id_):
                    self.simpan.perbarui(id_, status="gagal", tahap="Gagal", pesan=str(e) or e.__class__.__name__)
            finally:
                self._batal.discard(id_)

    def _cek_batal(self, id_: str) -> None:
        if id_ in self._batal:
            raise Dibatalkan()

    def _proses(self, id_: str) -> None:
        a = self.simpan.ambil(id_)
        folder = self.simpan.folder(id_)
        asli = folder / a["berkas_asli"]

        self.simpan.perbarui(id_, status="memproses", tahap="Membaca video", progres=0.02, pesan=None)
        info = info_video(asli)
        if not info["durasi_detik"]:
            raise ValueError("Durasi video tidak terbaca. Coba ubah ke MP4 lalu unggah ulang.")
        self.simpan.perbarui(id_, durasi_detik=info["durasi_detik"], lebar=info["lebar"], tinggi=info["tinggi"])

        self.simpan.perbarui(id_, tahap="Menyiapkan pemutar", progres=0.04)
        putar = video.siapkan_putar(asli, folder / "putar.mp4")
        self.simpan.perbarui(id_, berkas_putar=putar.name if putar else None)
        self._cek_batal(id_)

        self.simpan.perbarui(id_, tahap="Memuat model", progres=0.06)
        pengenal = self.pengenal()

        terakhir = [0.0]

        def progres(f: float) -> None:
            self._cek_batal(id_)
            sekarang = time.monotonic()
            if sekarang - terakhir[0] >= 0.4 or f >= 1.0:
                terakhir[0] = sekarang
                self.simpan.perbarui(id_, tahap="Mendeteksi wajah dan mengklasifikasikan ekspresi",
                                     progres=0.08 + 0.87 * f)

        df = proses_video(asli, pengenal, KonfigurasiPipeline(fps_sampel=a["fps_sampel"]), progres=progres)

        self.simpan.perbarui(id_, tahap="Merangkum hasil", progres=0.97)
        self.simpan.simpan_bingkai(id_, df)
        self.simpan.perbarui(
            id_, status="selesai", tahap="Selesai", progres=1.0,
            ringkasan=hasil.ringkasan_json(df), pita_mini=hasil.pita_mini(df),
        )
