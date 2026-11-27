"""GazeMetric API.

Jalankan dari folder web/backend:
    ../../.venv/bin/uvicorn app.main:app --port 8000
Dokumentasi interaktif: http://localhost:8000/docs
"""

from __future__ import annotations

import asyncio
import io
import json
import logging
import shutil
import uuid
import zipfile
from contextlib import asynccontextmanager
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from fer_engagement.agregasi import agregasi_interval
from fer_engagement.konfigurasi import LABEL, LABEL_ID, KonfigurasiAgregasi

from . import config, hasil, video
from .jobs import Pekerja
from .model_card import kartu_model
from .storage import Penyimpanan

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    simpan = Penyimpanan()
    pekerja = Pekerja(simpan)
    pekerja.mulai()
    app.state.simpan = simpan
    app.state.pekerja = pekerja
    yield


app = FastAPI(
    title="GazeMetric API",
    version="1.0.0",
    description="Analisis temporal ekspresi wajah dari rekaman pembelajaran. Berjalan lokal; video tidak dikirim ke luar.",
    lifespan=lifespan,
)
app.add_middleware(  # hanya untuk server pengembangan Vite
    CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"], allow_headers=["*"],
)


def _simpan(request: Request) -> Penyimpanan:
    return request.app.state.simpan


def _analisis(request: Request, id_: str) -> dict:
    a = _simpan(request).ambil(id_)
    if a is None:
        raise HTTPException(404, "Analisis tidak ditemukan")
    return a


def _selesai(request: Request, id_: str) -> dict:
    a = _analisis(request, id_)
    if a["status"] != "selesai":
        raise HTTPException(409, "Analisis belum selesai")
    return a


def _publik(a: dict) -> dict:
    """Bentuk analisis yang dikirim ke frontend (tanpa nama berkas internal)."""
    return {
        "id": a["id"], "nama": a["nama"], "dibuat": a["dibuat"], "status": a["status"], "tahap": a["tahap"],
        "progres": a["progres"], "pesan": a["pesan"], "fps_sampel": a["fps_sampel"], "durasi_detik": a["durasi_detik"],
        "lebar": a["lebar"], "tinggi": a["tinggi"], "video_tersedia": bool(a["berkas_putar"]),
        "ringkasan": a["ringkasan"], "pita_mini": a["pita_mini"],
    }


def _cek_interval(detik: int) -> int:
    if not config.INTERVAL_MIN <= detik <= config.INTERVAL_MAKS:
        raise HTTPException(422, f"Interval harus {config.INTERVAL_MIN}–{config.INTERVAL_MAKS} detik")
    return detik


# --- sistem -------------------------------------------------------------------
@app.get("/api/health", tags=["sistem"])
def health(request: Request):
    return {
        "status": "ok",
        "model_ada": config.MODEL_PATH.exists(),
        "model_dimuat": request.app.state.pekerja.model_siap,
        "ffmpeg": video.ffmpeg_ada(),
    }


@app.get("/api/labels", tags=["sistem"])
def labels():
    return [{"kode": n, "nama": LABEL_ID[n]} for n in LABEL]


@app.get("/api/model", tags=["sistem"])
def model():
    return kartu_model()


# --- analisis -----------------------------------------------------------------
@app.post("/api/analyses", status_code=201, tags=["analisis"])
def buat_analisis(
    request: Request,
    berkas: UploadFile = File(..., description="Video rekaman satu wajah"),
    nama: str | None = Form(None, max_length=120),
    fps_sampel: float = Form(1.0),
):
    akhiran = Path(berkas.filename or "").suffix.lower()
    if akhiran not in config.EKSTENSI_VIDEO:
        raise HTTPException(415, f"Format {akhiran or 'tanpa ekstensi'} tidak didukung. Gunakan {', '.join(sorted(config.EKSTENSI_VIDEO))}.")
    if fps_sampel not in config.FPS_PILIHAN:
        raise HTTPException(422, f"fps_sampel harus salah satu dari {config.FPS_PILIHAN}")

    simpan = _simpan(request)
    id_ = uuid.uuid4().hex[:12]
    folder = simpan.folder(id_)
    folder.mkdir(parents=True)
    berkas_asli = f"asli{akhiran}"
    with open(folder / berkas_asli, "wb") as f:
        shutil.copyfileobj(berkas.file, f, length=1024 * 1024)
    judul = (nama or "").strip() or Path(berkas.filename).stem
    simpan.buat(id_, judul, berkas_asli, fps_sampel)
    request.app.state.pekerja.tambah(id_)
    return _publik(simpan.ambil(id_))


@app.get("/api/analyses", tags=["analisis"])
def daftar_analisis(request: Request):
    return [_publik(a) for a in _simpan(request).daftar()]


@app.get("/api/analyses/{id_}", tags=["analisis"])
def ambil_analisis(request: Request, id_: str):
    return _publik(_analisis(request, id_))


@app.patch("/api/analyses/{id_}", tags=["analisis"])
def ganti_nama(request: Request, id_: str, nama: str = Form(..., min_length=1, max_length=120)):
    _analisis(request, id_)
    _simpan(request).perbarui(id_, nama=nama.strip())
    return _publik(_analisis(request, id_))


@app.delete("/api/analyses/{id_}", status_code=204, tags=["analisis"])
def hapus_analisis(request: Request, id_: str):
    _analisis(request, id_)
    request.app.state.pekerja.batalkan(id_)
    _simpan(request).hapus(id_)
    return Response(status_code=204)


@app.get("/api/analyses/{id_}/events", tags=["analisis"])
async def progres_analisis(request: Request, id_: str):
    """Server-Sent Events: status analisis setiap ±0,5 detik sampai selesai atau gagal."""
    _analisis(request, id_)

    async def aliran():
        sebelumnya = None
        while True:
            if await request.is_disconnected():
                return
            a = _simpan(request).ambil(id_)
            if a is None:
                yield "event: hilang\ndata: {}\n\n"
                return
            data = json.dumps(_publik(a), ensure_ascii=False)
            if data != sebelumnya:
                yield f"data: {data}\n\n"
                sebelumnya = data
            if a["status"] in ("selesai", "gagal"):
                return
            await asyncio.sleep(0.5)

    return StreamingResponse(aliran(), media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.get("/api/analyses/{id_}/frames", tags=["hasil"])
def bingkai(request: Request, id_: str):
    _selesai(request, id_)
    return hasil.bingkai_json(_simpan(request).muat_bingkai(id_))


@app.get("/api/analyses/{id_}/intervals", tags=["hasil"])
def interval(request: Request, id_: str, detik: int = Query(60)):
    _selesai(request, id_)
    return hasil.interval_json(_simpan(request).muat_bingkai(id_), _cek_interval(detik))


@app.get("/api/analyses/{id_}/summary", tags=["hasil"])
def ringkasan(request: Request, id_: str, detik: int = Query(60)):
    _selesai(request, id_)
    return hasil.ringkasan_json(_simpan(request).muat_bingkai(id_), _cek_interval(detik))


@app.get("/api/analyses/{id_}/highlights", tags=["hasil"])
def sorotan(request: Request, id_: str, detik: int = Query(60)):
    _selesai(request, id_)
    return hasil.sorotan_json(_simpan(request).muat_bingkai(id_), _cek_interval(detik))


@app.get("/api/analyses/{id_}/snapshot", tags=["hasil"])
def cuplikan(request: Request, id_: str, detik: float = Query(..., ge=0)):
    """Bingkai JPEG pada detik tertentu, dengan kotak wajah dari hasil analisis bila ada."""
    a = _selesai(request, id_)
    simpan = _simpan(request)
    cache = simpan.folder(id_) / "cuplikan" / f"{detik:.2f}.jpg"
    if cache.exists():
        return FileResponse(cache, media_type="image/jpeg")
    df = simpan.muat_bingkai(id_)
    terdekat = df.iloc[(df["detik"] - detik).abs().argsort()[:1]]
    kotak = None
    if len(terdekat) and bool(terdekat["wajah"].iloc[0]):
        kotak = tuple(int(terdekat[k].iloc[0]) for k in "xywh")
    data = video.cuplikan(simpan.folder(id_) / a["berkas_asli"], detik, kotak)
    if data is None:
        raise HTTPException(404, "Bingkai tidak dapat dibaca")
    cache.parent.mkdir(exist_ok=True)
    cache.write_bytes(data)
    return Response(data, media_type="image/jpeg")


@app.get("/api/analyses/{id_}/video", tags=["hasil"])
def video_putar(request: Request, id_: str):
    a = _analisis(request, id_)
    if not a["berkas_putar"]:
        raise HTTPException(404, "Video tidak tersedia untuk diputar")
    path = _simpan(request).folder(id_) / a["berkas_putar"]
    return FileResponse(path, media_type="video/mp4" if path.suffix == ".mp4" else None)


@app.get("/api/analyses/{id_}/export.zip", tags=["hasil"])
def ekspor(request: Request, id_: str, detik: int = Query(60)):
    a = _selesai(request, id_)
    df = _simpan(request).muat_bingkai(id_)
    _cek_interval(detik)
    per = agregasi_interval(df, KonfigurasiAgregasi(interval_detik=detik, batas_deteksi=hasil.BATAS_DETEKSI))
    sesi = hasil.ringkasan_json(df, detik)
    baris_sesi = {k: v for k, v in sesi.items() if k != "proporsi"} | {f"prop_{n}": v for n, v in sesi["proporsi"].items()}

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("bingkai.csv", df.to_csv(index=False))
        z.writestr(f"interval_{detik}s.csv", per.to_csv(index=False))
        z.writestr("ringkasan_sesi.csv", pd.DataFrame([{"nama": a["nama"], **baris_sesi}]).to_csv(index=False))
    aman = "".join(c if c.isalnum() or c in "-_" else "_" for c in a["nama"])[:60] or id_
    return Response(buf.getvalue(), media_type="application/zip",
                    headers={"Content-Disposition": f'attachment; filename="gazemetric_{aman}.zip"'})


# --- frontend hasil build ---------------------------------------------------------
if config.FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=config.FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith("api/"):
            raise HTTPException(404)
        berkas = (config.FRONTEND_DIST / path).resolve()
        if path and berkas.is_file() and berkas.is_relative_to(config.FRONTEND_DIST.resolve()):
            return FileResponse(berkas)
        return FileResponse(config.FRONTEND_DIST / "index.html")
