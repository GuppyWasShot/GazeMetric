import { ArrowRight, Lock } from 'lucide-react'
import { Link } from 'react-router'
import GrafikProporsi from '../components/GrafikProporsi'
import Legenda from '../components/Legenda'
import PitaEkspresi from '../components/PitaEkspresi'
import contohJson from '../data/contoh.json'
import type { Interval, Ringkasan } from '../lib/api'
import type { Label } from '../lib/ekspresi'
import { nama } from '../lib/ekspresi'
import { persen, waktu } from '../lib/format'

const contoh = contohJson as { keterangan: string; pita: (Label | null)[]; interval: Interval[]; ringkasan: Ringkasan }

const LANGKAH = [
  {
    no: '01',
    judul: 'Unggah rekaman',
    isi: 'Satu video untuk satu orang: rekaman webcam selama sesi belajar daring. MP4, MOV, AVI, MKV, atau WebM.',
    detail: 'video → server lokal',
  },
  {
    no: '02',
    judul: 'Setiap detik dibaca',
    isi: 'Satu bingkai per detik. Wajah dicari dengan Haar Cascade, dipotong menjadi 48 × 48 piksel grayscale, lalu diklasifikasikan CNN ke tujuh ekspresi.',
    detail: 'Haar Cascade · CNN 7 kelas',
  },
  {
    no: '03',
    judul: 'Telusuri waktunya',
    isi: 'Hasil disusun per interval. Klik bagian mana pun di timeline untuk memutar video tepat di detik itu, lengkap dengan kotak wajah dan labelnya.',
    detail: 'timeline · sorotan · CSV',
  },
]

export default function Beranda() {
  const durasi = contoh.pita.length
  return (
    <>
      {/* Hero */}
      <section className="wrap grid gap-12 pb-20 pt-14 sm:pt-20 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-6 lg:pt-6">
          <p className="eyebrow mb-5">Analisis temporal ekspresi wajah</p>
          <h1 className="text-[2.5rem] leading-[1.05] font-medium sm:text-[3.5rem] lg:text-[3.25rem] xl:text-[3.75rem]">
            Lihat <em className="font-normal italic">kapan</em> ekspresi berubah selama sesi belajar.
          </h1>
          <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-2">
            GazeMetric membaca rekaman webcam detik demi detik, lalu menunjukkan bagian sesi yang paling banyak senyum,
            paling banyak raut negatif, dan saat wajah menghilang dari kamera. Semua berjalan di komputer Anda.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/analisis" className="btn btn-primary">
              Analisis video <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/metode" className="btn btn-ghost">
              Cara kerjanya
            </Link>
          </div>
        </div>

        {/* Lembar contoh: data asli dari video uji */}
        <figure className="card self-start p-5 sm:p-6 lg:col-span-6">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <p className="eyebrow">Contoh hasil · 4 menit</p>
            <p className="num text-xs text-ink-3">1 bingkai / detik</p>
          </div>
          <PitaEkspresi data={contoh.pita} tinggi={44} garisSetiap={30} />
          <div className="num mt-1.5 flex justify-between text-[11px] text-ink-3">
            <span>0:00</span>
            <span>{waktu(durasi / 2)}</span>
            <span>{waktu(durasi)}</span>
          </div>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-rule pt-5">
            <div>
              <dt className="eyebrow">Wajah terdeteksi</dt>
              <dd className="num mt-1 text-2xl">{persen(contoh.ringkasan.tingkat_deteksi)}</dd>
            </div>
            <div>
              <dt className="eyebrow">Dominan</dt>
              <dd className="mt-1 font-serif text-2xl">{nama(contoh.ringkasan.label_dominan)}</dd>
            </div>
            <div>
              <dt className="eyebrow">Senang</dt>
              <dd className="num mt-1 text-2xl">{persen(contoh.ringkasan.proporsi.happy)}</dd>
            </div>
          </dl>
          <figcaption className="mt-5 text-[0.8125rem] leading-relaxed text-ink-3">
            {contoh.keterangan} Abu-abu berarti tidak ada wajah terdeteksi pada detik itu.
          </figcaption>
        </figure>
      </section>

      {/* Cara kerja */}
      <section className="rule-t">
        <div className="wrap py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="eyebrow mb-3">Cara kerja</p>
              <h2 className="text-[2rem] leading-tight font-medium">Dari rekaman ke timeline dalam tiga langkah.</h2>
            </div>
            <ol className="lg:col-span-8">
              {LANGKAH.map((l) => (
                <li key={l.no} className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-rule py-6 first:border-t-0 first:pt-0 sm:grid-cols-[4.5rem_1fr_12rem]">
                  <span className="num text-[1.75rem] leading-none text-ink-3">{l.no}</span>
                  <div>
                    <h3 className="text-[1.375rem] font-medium">{l.judul}</h3>
                    <p className="mt-2 leading-relaxed text-ink-2">{l.isi}</p>
                  </div>
                  <p className="num col-start-2 text-xs text-ink-3 sm:col-start-3 sm:pt-2 sm:text-right">{l.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Cuplikan halaman hasil */}
      <section className="bg-paper-2 rule-t rule-b">
        <div className="wrap py-20">
          <div className="mb-10 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="eyebrow mb-3">Halaman hasil</p>
              <h2 className="text-[2rem] leading-tight font-medium">Proporsi ekspresi per interval, bukan satu angka rata-rata.</h2>
            </div>
            <p className="leading-relaxed text-ink-2 lg:col-span-6 lg:col-start-7 lg:pt-8">
              Setiap batang adalah satu interval. Interval dengan deteksi wajah di bawah 50% diarsir dan tidak ikut
              dihitung, supaya kamera yang kosong tidak terbaca sebagai ekspresi netral. Arahkan kursor ke batang untuk
              melihat angkanya.
            </p>
          </div>
          <div className="card bg-paper p-5 sm:p-6">
            <GrafikProporsi data={contoh.interval} durasi={durasi} tinggi={240} />
            <Legenda className="mt-4" tanpaWajah={false} />
          </div>
        </div>
      </section>

      {/* Batas klaim */}
      <section className="wrap py-20">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow mb-3">Batas yang jelas</p>
            <h2 className="text-[2rem] leading-tight font-medium">Yang dibaca, dan yang tidak.</h2>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8">
            <div>
              <p className="mb-3 font-medium">Dibaca GazeMetric</p>
              <ul className="space-y-3 text-ink-2">
                <li className="border-t border-rule pt-3">Tujuh kategori ekspresi wajah per detik, beserta keyakinan model.</li>
                <li className="border-t border-rule pt-3">Perubahan komposisi ekspresi dari interval ke interval.</li>
                <li className="border-t border-rule pt-3">Berapa lama wajah tidak terlihat di kamera.</li>
              </ul>
            </div>
            <div>
              <p className="mb-3 font-medium">Bukan klaim GazeMetric</p>
              <ul className="space-y-3 text-ink-2">
                <li className="border-t border-rule pt-3">Emosi yang sebenarnya dirasakan. Ekspresi tidak selalu sama dengan perasaan.</li>
                <li className="border-t border-rule pt-3">Tingkat pemahaman, perhatian, atau nilai keterlibatan seseorang.</li>
                <li className="border-t border-rule pt-3">Penilaian individu. Hasil paling bermakna dibaca bersama konteks sesinya.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Model + privasi */}
      <section className="rule-t">
        <div className="wrap grid gap-12 py-20 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-3">Model</p>
            <h2 className="text-[2rem] leading-tight font-medium">CNN yang dilatih pada FER2013, diuji pada data yang bersih dari duplikat.</h2>
            <dl className="mt-8 grid grid-cols-3 gap-6">
              <div>
                <dt className="eyebrow">Akurasi uji</dt>
                <dd className="num mt-1 text-[2rem]">63,0%</dd>
              </div>
              <div>
                <dt className="eyebrow">Macro-F1</dt>
                <dd className="num mt-1 text-[2rem]">0,603</dd>
              </div>
              <div>
                <dt className="eyebrow">Citra uji</dt>
                <dd className="num mt-1 text-[2rem]">6.566</dd>
              </div>
            </dl>
            <Link to="/metode" className="link mt-6 inline-block">
              Lihat kartu model lengkap
            </Link>
          </div>
          <div className="card self-start p-6 lg:col-span-4 lg:col-start-9">
            <Lock size={20} className="text-accent" aria-hidden="true" />
            <h3 className="mt-3 text-[1.375rem] font-medium">Berjalan di komputer Anda</h3>
            <p className="mt-2 leading-relaxed text-ink-2">
              Video diproses oleh server lokal. Tidak ada yang dikirim ke layanan luar, dan setiap analisis bisa dihapus
              permanen dari halaman Riwayat.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap">
        <div className="flex flex-col items-start justify-between gap-6 border-y border-ink py-10 sm:flex-row sm:items-center">
          <p className="max-w-xl font-serif text-[1.75rem] leading-snug">Siapkan satu rekaman webcam, lalu lihat jejak ekspresinya.</p>
          <Link to="/analisis" className="btn btn-primary">
            Mulai analisis <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  )
}
