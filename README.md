# GazeMetric — website

Website lokal untuk analisis temporal ekspresi wajah dari rekaman pembelajaran daring: unggah satu rekaman
webcam, lalu telusuri ekspresi wajah detik demi detik lewat video beranotasi, timeline, dan sorotan otomatis.
Bagian dari proyek PJBL Visual Komputer Cerdas × Pengolahan Citra Digital, Sekolah Vokasi IPB University.

- `backend/` — FastAPI: antrean analisis, penyimpanan lokal (SQLite + folder), API hasil.
- `backend/fer_engagement/` — pipeline: pengambilan bingkai, deteksi wajah Haar Cascade, klasifikasi CNN, agregasi.
- `backend/models/` — model CNN terpilih (FER2013, seed 42) dan metadatanya.
- `backend/kartu_model/` — metrik dan sebaran data hasil pelatihan untuk halaman Cara Kerja.
- `frontend/` — React + TypeScript + Vite + Tailwind CSS.
- `DESIGN.md` — arah desain, token, dan aturan komponen. Baca sebelum mengubah tampilan.
- `data/` — hasil analisis dan video yang diunggah (dibuat otomatis, tidak ikut repo).

## Setup pertama kali (setelah clone)

Yang perlu terpasang: **Python 3.10–3.12**, **Node.js 20+**, dan **Git**. **ffmpeg** disarankan agar video
AVI/MKV bisa diputar di browser (tanpa ffmpeg, MP4 tetap bisa). Model sudah ada di repo
(`backend/models/model_fer.keras`), dataset tidak diperlukan untuk menjalankan website.

Semua perintah dijalankan dari folder utama repo kecuali disebut lain.

**1. Buat lingkungan Python dan pasang dependensi** (sekali, ±1–2 GB karena TensorFlow)

Linux / macOS:

```bash
python3 -m venv .venv
```

```bash
source .venv/bin/activate
```

Windows (PowerShell):

```powershell
py -3.12 -m venv .venv
```

```powershell
.venv\Scripts\Activate.ps1
```

Lalu, di semua sistem:

```bash
pip install -r backend/requirements.txt
```

**2. Pasang dan bangun frontend** (sekali, dan setiap kali ada perubahan di `frontend/` setelah `git pull`)

```bash
cd frontend
```

```bash
npm install
```

```bash
npm run build
```

**3. Jalankan**

Dengan lingkungan Python aktif (langkah 1, perintah `activate`), dari folder utama repo:

```bash
cd backend
```

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Buka **http://localhost:8000**. Dokumentasi API: http://localhost:8000/docs. Hentikan dengan Ctrl+C.

**ffmpeg (opsional):** Windows `winget install Gyan.FFmpeg` · macOS `brew install ffmpeg` · Ubuntu `sudo apt install ffmpeg`.

### Setelah `git pull`

- Ada perubahan di `frontend/`: jalankan lagi `npm install` dan `npm run build` di folder itu.
- Ada perubahan di `backend/requirements.txt`: jalankan lagi perintah `pip install` di langkah 1.
- Lalu jalankan ulang server (langkah 3).

### Masalah yang sering muncul

- **"Server GazeMetric belum berjalan"** di halaman web: backend (langkah 3) belum jalan atau berhenti.
- **Halaman kosong / 404 di localhost:8000**: frontend belum dibangun (`npm run build`), lalu jalankan ulang backend.
- **`ModuleNotFoundError`**: lingkungan Python belum aktif; jalankan perintah `activate` di langkah 1.
- **Video AVI/MKV tidak bisa diputar**: pasang ffmpeg, lalu unggah ulang videonya.

## Mode pengembangan (untuk mengubah tampilan)

Jalankan backend seperti langkah 3, lalu di terminal lain jalankan server Vite dengan hot reload di
http://localhost:5173 (permintaan `/api` diteruskan ke port 8000):

```bash
cd frontend
```

```bash
npm run dev
```

## Tes

```bash
cd backend
```

```bash
python -m pytest -q
```

Frontend (dari `frontend/`): `npx tsc -b` untuk cek tipe dan `npx oxlint src` untuk lint.

## Catatan

- Satu video diproses dalam satu waktu; video berikutnya menunggu di antrean.
- Analisis yang sedang berjalan saat server dimatikan ditandai gagal dan perlu diunggah ulang.
- Hasil analisis tersimpan di `data/` di komputer masing-masing dan tidak ikut repo. Jangan commit rekaman partisipan.
- Data contoh di beranda (`frontend/src/data/contoh.json`) dan gambar di halaman Cara Kerja
  (`frontend/public/metode/`) berasal dari video uji yang disusun dari citra uji FER2013 dan dianalisis dengan model asli.
- Nama dan peran anggota tim diisi di `frontend/src/data/tim.ts`.
- `backend/models/model_fer.keras` adalah model terpilih (seed 42) tanpa state optimizer (23,6 MB); prediksinya sama
  dengan berkas asli hasil Colab.
