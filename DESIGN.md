# GazeMetric — Design

Sumber kebenaran desain website. Setiap halaman dan komponen mengikuti dokumen ini.
Rencana produk lengkap: `../docs/rencana-website.md`.

## Konsep: catatan pengamatan

GazeMetric adalah alat pengamatan, bukan aplikasi pemasaran. Tampilannya meminjam bahasa visual buku catatan
peneliti dan jurnal akademik: kertas krem, tinta biru tua, garis tipis seperti tabel jurnal, judul serif,
angka monospace. Warnanya sejalan dengan deck presentasi (krem, sage, biru tua).

**Motif khas — pita ekspresi.** Strip tipis berisi warna ekspresi dominan per detik (abu-abu tipis untuk detik
tanpa wajah). Dipakai di hero beranda, kartu riwayat, dan timeline hasil. Selalu dari data asli.

## Token

| Token | Nilai | Pakai |
|---|---|---|
| `paper` | `#F6F1E7` | latar halaman, permukaan grafik |
| `paper-2` | `#EFE8DA` | panel, kartu |
| `paper-3` | `#E6DDCB` | hover, isian lembut |
| `ink` | `#1F2A37` | teks utama, judul |
| `ink-2` | `#4F5A66` | teks sekunder |
| `ink-3` | `#7D8590` | keterangan, sumbu |
| `rule` | `#D6CCB8` | garis tipis, batas kartu |
| `accent` | `#4E6E57` | tombol utama, tautan, fokus |
| `accent-soft` | `#DCE5D8` | latar sorotan aksen |
| `warn` | `#A9502B` | peringatan, interval tidak valid (selalu dengan ikon + teks) |

**Warna ekspresi** (urutan tetap, lolos validator dataviz di atas `paper`; kontras < 3:1 untuk beberapa
warna sehingga setiap grafik wajib punya label teks dan tabel data):

| Ekspresi | Hex |
|---|---|
| Marah (angry) | `#2a78d6` |
| Jijik (disgust) | `#eb6834` |
| Takut (fear) | `#1baf7a` |
| Senang (happy) | `#eda100` |
| Netral (neutral) | `#e87ba4` |
| Sedih (sad) | `#008300` |
| Terkejut (surprise) | `#6250d6` |
| tanpa wajah | `#CFC6B4` |

Warna ekspresi hanya untuk data. Teks tidak pernah memakai warna ekspresi; teks memakai `ink`/`ink-2`.

## Tipografi

- Judul: **Fraunces** (serif variabel), bobot 500–600, *optical size* tinggi untuk judul besar.
- Teks: **IBM Plex Sans** 400/500/600.
- Angka, stempel waktu, kode: **IBM Plex Mono** 400/500, `font-variant-numeric: tabular-nums`.
- Skala (rem): 0,75 · 0,875 · 1 · 1,125 · 1,375 · 1,75 · 2,25 · 3 · 4.
- Lebar baris teks 60–72 karakter. Desimal koma (63,0%).

## Tata letak

- Grid 12 kolom, lebar maksimum konten 1200 px, gutter 24 px (16 px di ponsel).
- Ruang vertikal antarbagian 96–128 px di beranda, 48–64 px di halaman kerja.
- Sudut: 2 px untuk kontrol, 4 px untuk kartu. Tanpa bayangan besar; kedalaman dari garis `rule` dan `paper-2`.
- Header: logotype "GazeMetric" (serif) kiri, navigasi kanan, garis bawah tipis.

## Komponen

- **Tombol utama:** isi `accent`, teks `paper`, tinggi 44 px. **Tombol sekunder:** garis `ink`, latar transparan.
- **Kartu:** latar `paper-2`, garis 1 px `rule`, padding 24 px.
- **Label kecil (eyebrow):** Plex Mono 12 px huruf kapital, spasi huruf 0,08em, warna `ink-3`.
- **Angka besar (stat):** Plex Mono 32–40 px `ink`, label di atas dalam eyebrow.
- **Ikon:** Lucide, garis 1,5 px, 16–20 px, seperlunya.
- **Fokus keyboard:** cincin 2 px `accent` dengan jarak 2 px.

## Grafik (mengikuti skill dataviz)

- Pita ekspresi: tinggi 12–40 px, celah 0 antar detik, batas interval ditandai garis tipis `rule`.
- Area proporsi per interval: bertumpuk 0–100%, celah 2 px warna `paper` antarsegmen, interval tidak valid
  diarsir garis miring `ink-3` tipis + label "deteksi < 50%".
- Batang probabilitas: horizontal, ujung membulat 4 px di sisi nilai, label nama + persen dalam teks `ink`.
- Selalu ada legenda; selalu ada tampilan tabel data; tooltip saat hover.

## Gerak

- Durasi 150–250 ms, *ease-out*. Pita ekspresi terisi bertahap selama proses analisis.
- Hormati `prefers-reduced-motion`: semua animasi non-esensial dimatikan.

## Nada teks

- Bahasa Indonesia baku, kalimat pendek, spesifik dengan angka.
- Jujur soal batas: "ekspresi wajah, bukan emosi atau nilai keterlibatan".
- Hindari: "revolusioner", "berbasis AI canggih", emoji, tanda seru.

## Dilarang

Gradasi ungu–biru, teks gradasi, glassmorphism, glow, blob, hero tengah + tiga kartu ikon generik, ilustrasi 3D,
foto stok, angka contoh karangan, komponen UI dengan gaya bawaan pustaka tanpa disesuaikan.
