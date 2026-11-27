import { Link } from 'react-router'
import { JudulHalaman } from '../components/kecil'
import { TIM } from '../data/tim'

const TEKNOLOGI = [
  ['Model', 'CNN (TensorFlow/Keras), dilatih pada FER2013 di Google Colab'],
  ['Deteksi wajah', 'OpenCV Haar Cascade'],
  ['Backend', 'Python, FastAPI, SQLite'],
  ['Frontend', 'React, TypeScript, Vite, Tailwind CSS'],
  ['Konversi video', 'ffmpeg (H.264) untuk pemutar di browser'],
]

export default function Tentang() {
  return (
    <div className="wrap">
      <JudulHalaman eyebrow="Tentang" judul="Proyek PJBL tentang ekspresi wajah dalam pembelajaran daring.">
        GazeMetric dibuat untuk mata kuliah Visual Komputer Cerdas dan Pengolahan Citra Digital, Sekolah Vokasi IPB
        University, periode November 2026 – Januari 2027.
      </JudulHalaman>

      <div className="mt-14 grid gap-14 lg:grid-cols-12">
        <section className="space-y-5 leading-relaxed text-ink-2 lg:col-span-7" aria-labelledby="latar">
          <h2 id="latar" className="text-[1.75rem] font-medium text-ink">
            Latar
          </h2>
          <p>
            Di kelas daring, pengajar kehilangan banyak isyarat nonverbal yang biasa terlihat di ruang kelas. Keterlibatan
            emosional mahasiswa biasanya hanya ditanyakan lewat kuesioner setelah sesi selesai, sehingga perubahan yang terjadi
            selama sesi tidak terlihat.
          </p>
          <p>
            GazeMetric mencoba mengisi celah itu dengan cara yang terbatas dan terukur: mengenali ekspresi wajah setiap detik,
            lalu menyusunnya menjadi timeline yang bisa ditelusuri. Penelitian yang menyertainya menguji apakah indikator ekspresi
            ini berhubungan dengan keterlibatan emosional yang diukur secara independen.
          </p>
          <p>
            Penjelasan lengkap tentang data, model, dan keterbatasannya ada di halaman{' '}
            <Link to="/metode" className="link">
              Cara Kerja
            </Link>
            .
          </p>
        </section>

        <section className="lg:col-span-4 lg:col-start-9" aria-labelledby="privasi">
          <h2 id="privasi" className="text-[1.75rem] font-medium">
            Privasi
          </h2>
          <ul className="mt-5 space-y-3 text-ink-2">
            <li className="border-t border-rule pt-3">Semua pemrosesan berjalan di komputer ini.</li>
            <li className="border-t border-rule pt-3">Video dan hasil disimpan lokal di folder data dan bisa dihapus permanen.</li>
            <li className="border-t border-rule pt-3">Gunakan kode partisipan sebagai nama sesi, bukan nama asli.</li>
            <li className="border-t border-rule pt-3">Rekam hanya orang yang telah memberi persetujuan.</li>
          </ul>
        </section>
      </div>

      <section className="rule-t mt-16 pt-12" aria-labelledby="tim">
        <h2 id="tim" className="text-[1.75rem] font-medium">
          Tim
        </h2>
        {TIM.length ? (
          <ul className="mt-6 grid gap-6 sm:grid-cols-3">
            {TIM.map((a) => (
              <li key={a.nama} className="border-t border-ink pt-4">
                <p className="font-serif text-[1.25rem]">{a.nama}</p>
                {a.nim && <p className="num text-sm text-ink-3">{a.nim}</p>}
                <p className="mt-2 text-ink-2">{a.peran}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">Susunan tim belum diisi.</p>
        )}
      </section>

      <section className="rule-t mt-16 pt-12" aria-labelledby="teknologi">
        <h2 id="teknologi" className="text-[1.75rem] font-medium">
          Teknologi
        </h2>
        <dl className="mt-6 max-w-3xl">
          {TEKNOLOGI.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-rule py-3">
              <dt className="text-ink-2">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
