import io
import zipfile

from conftest import tulis_video, tunggu_selesai


def test_health(klien):
    r = klien.get("/api/health").json()
    assert r["status"] == "ok"


def test_unggah_format_salah_ditolak(klien):
    r = klien.post("/api/analyses", files={"berkas": ("catatan.txt", b"halo", "text/plain")})
    assert r.status_code == 415


def test_alur_lengkap_video_tanpa_wajah(klien, tmp_path):
    path = tmp_path / "polos.avi"
    tulis_video(path, detik=12)
    with open(path, "rb") as f:
        r = klien.post("/api/analyses", files={"berkas": ("sesi uji.avi", f, "video/x-msvideo")}, data={"fps_sampel": "1.0"})
    assert r.status_code == 201
    id_ = r.json()["id"]
    assert r.json()["nama"] == "sesi uji"

    a = tunggu_selesai(klien, id_)
    assert a["status"] == "selesai", a["pesan"]
    assert a["ringkasan"]["n_bingkai"] == 12
    assert a["ringkasan"]["n_wajah"] == 0
    assert len(a["pita_mini"]) == 12 and all(p is None for p in a["pita_mini"])

    frames = klien.get(f"/api/analyses/{id_}/frames").json()
    assert len(frames) == 12 and not any(f["wajah"] for f in frames)

    per = klien.get(f"/api/analyses/{id_}/intervals", params={"detik": 10}).json()
    assert [p["valid"] for p in per] == [False, False]

    sorot = klien.get(f"/api/analyses/{id_}/highlights", params={"detik": 10}).json()
    assert [s["jenis"] for s in sorot] == ["tanpa_wajah"]
    assert sorot[0]["nilai"] == 12

    assert klien.get(f"/api/analyses/{id_}/intervals", params={"detik": 5}).status_code == 422

    snap = klien.get(f"/api/analyses/{id_}/snapshot", params={"detik": 3})
    assert snap.status_code == 200 and snap.headers["content-type"] == "image/jpeg"

    z = zipfile.ZipFile(io.BytesIO(klien.get(f"/api/analyses/{id_}/export.zip").content))
    assert sorted(z.namelist()) == ["bingkai.csv", "interval_60s.csv", "ringkasan_sesi.csv"]

    assert any(x["id"] == id_ for x in klien.get("/api/analyses").json())
    assert klien.delete(f"/api/analyses/{id_}").status_code == 204
    assert klien.get(f"/api/analyses/{id_}").status_code == 404


def test_video_rusak_gagal_dengan_pesan(klien):
    r = klien.post("/api/analyses", files={"berkas": ("rusak.mp4", b"bukan video", "video/mp4")})
    a = tunggu_selesai(klien, r.json()["id"])
    assert a["status"] == "gagal" and a["pesan"]


def test_kartu_model(klien):
    m = klien.get("/api/model").json()
    assert len(m["confusion"]["matriks"]) == 7
    assert sum(map(sum, m["confusion"]["matriks"])) == 6566
