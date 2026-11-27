import pandas as pd
import pytest

from fer_engagement.konfigurasi import LABEL

from app import hasil


def data_bingkai(label_per_detik):
    baris = []
    for detik, lab in enumerate(label_per_detik):
        r = {"detik": float(detik), "wajah": lab is not None, "x": 1 if lab else None, "y": 2 if lab else None,
             "w": 30 if lab else None, "h": 30 if lab else None, "label": lab, "skor": 0.9 if lab else None}
        r.update({f"p_{n}": (0.9 if n == lab else 0.1 / 6) if lab else None for n in LABEL})
        baris.append(r)
    return pd.DataFrame(baris)


def test_sorotan_mengikuti_aturan():
    # interval 10 s: [senang 10] [sedih 8 + 2 tanpa wajah] [tanpa wajah 10] [netral 10]
    df = data_bingkai(["happy"] * 10 + ["sad"] * 8 + [None] * 12 + ["neutral"] * 10)
    s = {x["jenis"]: x for x in hasil.sorotan_json(df, 10)}
    assert s["senang_tertinggi"]["mulai"] == 0 and s["senang_tertinggi"]["nilai"] == pytest.approx(1.0)
    assert s["negatif_tertinggi"]["mulai"] == 10 and s["negatif_tertinggi"]["label"] == "sad"
    assert s["tanpa_wajah"]["mulai"] == 18 and s["tanpa_wajah"]["nilai"] == pytest.approx(12)
    # interval 0→1 berganti happy→sad (berurutan dan valid); 2 tidak valid, jadi 1→3 tidak dihitung
    assert s["perubahan_terbesar"]["mulai"] == 0 and s["perubahan_terbesar"]["label"] == "sad"


def test_bingkai_json_hanya_memuat_detail_bila_ada_wajah():
    f = hasil.bingkai_json(data_bingkai(["happy", None]))
    assert f[0]["kotak"] == [1, 2, 30, 30] and f[0]["label"] == "happy"
    assert set(f[1]) == {"detik", "wajah"}


def test_pita_mini_memadatkan_ke_segmen():
    p = hasil.pita_mini(data_bingkai(["happy"] * 300 + ["sad"] * 300), segmen=6)
    assert p == ["happy"] * 3 + ["sad"] * 3


def test_ringkasan_aman_untuk_json_tanpa_wajah():
    r = hasil.ringkasan_json(data_bingkai([None] * 5))
    assert r["tingkat_deteksi"] == 0 and r["label_dominan"] is None
    assert all(v is None for v in r["proporsi"].values())
