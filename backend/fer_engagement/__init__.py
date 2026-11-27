"""Analisis temporal ekspresi wajah dari rekaman pembelajaran daring.

Modul:
- konfigurasi: label kelas, ukuran masukan, parameter bawaan
- pipeline: video → bingkai 1 fps → deteksi wajah → klasifikasi CNN → data per bingkai
- agregasi: data per bingkai → proporsi ekspresi per interval dan indikator per sesi
- korelasi: uji Spearman dengan interval kepercayaan bootstrap
"""

__version__ = "0.1.0"
