import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Fragment } from 'react'
import { JudulHalaman, Stat } from '../components/kecil'
import { api, type KartuModel } from '../lib/api'
import { NAMA, WARNA, type Label } from '../lib/ekspresi'
import { desimal, persen, ribuan } from '../lib/format'

const ALUR = [
  ['Rekaman', 'video satu wajah'],
  ['Ambil bingkai', '1 per detik'],
  ['Deteksi wajah', 'Haar Cascade, wajah terbesar'],
  ['Potong & ubah', 'grayscale 48 × 48'],
  ['Klasifikasi', 'CNN, 7 ekspresi'],
  ['Agregasi', 'proporsi per interval'],
]

const LANGKAH_CITRA = [
  ['1-bingkai.png', 'Bingkai video', 'Satu bingkai diambil setiap detik dari rekaman.'],
  ['2-deteksi.png', 'Deteksi wajah', 'Haar Cascade mencari wajah; bila lebih dari satu, dipilih yang terbesar.'],
  ['3-potong.png', 'Potong wajah', 'Area wajah dipotong dan diubah ke grayscale.'],
  ['4-masukan.png', 'Masukan CNN', 'Diperkecil menjadi 48 × 48 piksel, ukuran yang sama dengan FER2013.'],
]

export default function Metode() {
  const { data: m } = useQuery({ queryKey: ['model'], queryFn: api.model, staleTime: Infinity })

  return (
    <div className="wrap">
      <JudulHalaman eyebrow="Cara kerja" judul="Dari bingkai video ke proporsi ekspresi.">
        GazeMetric memakai CNN yang dirancang dan dilatih sendiri pada FER2013. Halaman ini menjelaskan alurnya, langkah
        pengolahan citra, dan kinerja model apa adanya, termasuk kelemahannya.
      </JudulHalaman>

      {/* Alur */}
      <section className="mt-14" aria-labelledby="alur">
        <h2 id="alur" className="text-[1.75rem] font-medium">
          Alur sistem
        </h2>
        <ol className="mt-6 grid gap-px overflow-hidden rounded-[4px] border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
          {ALUR.map(([j, k], i) => (
            <li key={j} className="relative bg-paper-2 p-4">
              <p className="num text-xs text-ink-3">{String(i + 1).padStart(2, '0')}</p>
              <p className="mt-2 font-medium">{j}</p>
              <p className="mt-0.5 text-sm text-ink-2">{k}</p>
              {i < ALUR.length - 1 && <ArrowRight size={14} className="absolute right-3 top-4 hidden text-ink-3 lg:block" aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-3xl text-ink-2">
          Bingkai tanpa wajah tetap dicatat dengan status "wajah tidak terdeteksi" dan tidak diberi label, sehingga tidak
          terbaca sebagai ekspresi netral. Interval dengan deteksi wajah di bawah 50% ditandai dan tidak dihitung dalam ringkasan sesi.
        </p>
      </section>

      {/* Pengolahan citra */}
      <section className="mt-20" aria-labelledby="citra">
        <h2 id="citra" className="text-[1.75rem] font-medium">
          Langkah pengolahan citra
        </h2>
        <p className="mt-2 max-w-3xl text-ink-2">Contoh nyata dari video uji, detik ke-12.</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {LANGKAH_CITRA.map(([f, j, k], i) => (
            <figure key={f}>
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[4px] border border-rule bg-paper-3">
                <img src={`/metode/${f}`} alt={j} className={`max-h-full ${i === 3 ? 'h-32 w-32' : 'w-full'} object-contain`} style={i === 3 ? { imageRendering: 'pixelated' } : undefined} />
              </div>
              <figcaption className="mt-3">
                <span className="num text-xs text-ink-3">{String(i + 1).padStart(2, '0')}</span>
                <span className="ml-2 font-medium">{j}</span>
                <p className="mt-1 text-sm text-ink-2">{k}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {m && <KartuModelBagian m={m} />}

      {/* Keterbatasan */}
      <section className="rule-t mt-20 pt-12" aria-labelledby="batas">
        <div className="grid gap-8 lg:grid-cols-12">
          <h2 id="batas" className="text-[1.75rem] font-medium lg:col-span-4">
            Keterbatasan yang perlu diingat
          </h2>
          <ul className="space-y-4 text-ink-2 lg:col-span-8">
            {[
              'FER2013 berisi foto wajah dari internet. Wajah di depan kamera laptop bisa berbeda pose, pencahayaan, dan intensitas ekspresinya, sehingga akurasi pada rekaman belum tentu sama dengan akurasi uji.',
              'Haar Cascade dirancang untuk wajah dari depan. Wajah yang menoleh, menunduk, atau tertutup tangan sering tidak terdeteksi.',
              'Kelas takut dan sedih paling sering tertukar (F1 di bawah 0,52). Proporsi kedua kelas ini sebaiknya dibaca bersama-sama sebagai ekspresi negatif.',
              'Ekspresi wajah tidak selalu mencerminkan emosi yang dirasakan. Hasil GazeMetric adalah indikator ekspresi, bukan penilaian keterlibatan atau pemahaman seseorang.',
            ].map((t) => (
              <li key={t} className="border-t border-rule pt-4 leading-relaxed first:border-t-0 first:pt-0">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

function KartuModelBagian({ m }: { m: KartuModel }) {
  const audit = m.audit
  return (
    <>
      <section className="mt-20" aria-labelledby="kartu">
        <p className="eyebrow mb-2">Kartu model</p>
        <h2 id="kartu" className="text-[1.75rem] font-medium">
          CNN empat blok konvolusi
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-6 border-y border-rule py-6 lg:grid-cols-4">
          <Stat label="Akurasi uji" nilai={persen(m.model.akurasi_uji, 1)} catatan="model terpilih, seed 42" />
          <Stat label="Macro-F1 uji" nilai={desimal(m.model.macro_f1_uji, 3)} catatan="rerata F1 ketujuh kelas" />
          <Stat label="Citra uji" nilai={audit ? ribuan(audit.jumlah_setelah_audit.uji) : '–'} catatan="setelah audit duplikat" />
          <Stat label="Parameter" nilai={`${desimal(m.model.jumlah_parameter / 1e6, 2)} jt`} catatan="dirancang sendiri, tanpa pretrained" />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="mb-3 text-[1.25rem] font-medium">Arsitektur</h3>
            <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-ink text-left text-ink-2">
                  <th className="py-2 pr-3 font-medium">Blok</th>
                  <th className="py-2 pr-3 font-medium">Lapisan</th>
                  <th className="num py-2 text-right font-medium">Keluaran</th>
                </tr>
              </thead>
              <tbody>
                {m.arsitektur.map((a) => (
                  <tr key={a.blok} className="border-b border-rule align-top">
                    <td className="py-2 pr-3 font-medium whitespace-nowrap">{a.blok}</td>
                    <td className="py-2 pr-3 text-ink-2">{a.lapisan}</td>
                    <td className="num py-2 text-right whitespace-nowrap">{a.keluaran}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
          <div className="lg:col-span-5">
            <h3 className="mb-3 text-[1.25rem] font-medium">Pelatihan</h3>
            <dl className="text-sm">
              {m.pelatihan.map((p) => (
                <div key={p.nama} className="grid grid-cols-[9rem_1fr] gap-3 border-b border-rule py-2">
                  <dt className="text-ink-2">{p.nama}</dt>
                  <dd>{p.nilai}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {audit && (
        <section className="mt-16" aria-labelledby="data">
          <h3 id="data" className="text-[1.25rem] font-medium">
            Dataset dan audit
          </h3>
          <p className="mt-2 max-w-3xl text-ink-2">
            Dari {ribuan(audit.jumlah_awal.latih)} citra latih dan {ribuan(audit.jumlah_awal.uji)} citra uji FER2013, audit
            membuang citra kosong, duplikat, dan duplikat dengan label berbeda. Sebanyak{' '}
            <span className="num">{ribuan(audit.uji_identik_dengan_latih_dibuang)}</span> citra uji yang identik dengan citra latih juga
            dibuang agar evaluasi tidak bocor.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="num w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-ink text-left text-ink-2">
                  <th className="py-2 pr-3 font-sans font-medium">Kelas</th>
                  <th className="py-2 pr-3 text-right font-medium">Latih awal</th>
                  <th className="py-2 pr-3 text-right font-medium">Uji awal</th>
                  <th className="py-2 pr-3 text-right font-medium">Latih</th>
                  <th className="py-2 pr-3 text-right font-medium">Validasi</th>
                  <th className="py-2 text-right font-medium">Uji</th>
                </tr>
              </thead>
              <tbody>
                {m.sebaran.map((s) => (
                  <tr key={s.kelas} className={`border-b border-rule ${s.kelas === 'total' ? 'font-medium' : ''}`}>
                    <td className="py-1.5 pr-3 font-sans">{s.kelas === 'total' ? 'Total' : NAMA[s.kelas as Label]}</td>
                    <td className="py-1.5 pr-3 text-right">{ribuan(s.latih_awal)}</td>
                    <td className="py-1.5 pr-3 text-right">{ribuan(s.uji_awal)}</td>
                    <td className="py-1.5 pr-3 text-right">{ribuan(s.latih)}</td>
                    <td className="py-1.5 pr-3 text-right">{ribuan(s.validasi)}</td>
                    <td className="py-1.5 text-right">{ribuan(s.uji)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mt-16 grid gap-12 lg:grid-cols-12" aria-label="Kinerja per kelas">
        <div className="lg:col-span-5">
          <h3 className="text-[1.25rem] font-medium">F1 per kelas</h3>
          <p className="mt-1 text-sm text-ink-2">Data uji teraudit, model terpilih.</p>
          <ul className="mt-5 space-y-2.5">
            {[...m.per_kelas]
              .sort((a, b) => b.f1 - a.f1)
              .map((k) => (
                <li key={k.kelas} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-3 text-sm">
                  <span className="text-ink-2">{NAMA[k.kelas]}</span>
                  <span className="h-2.5 overflow-hidden rounded-[1px] bg-paper-3">
                    <span className="block h-full rounded-r-[4px]" style={{ width: `${k.f1 * 100}%`, background: WARNA[k.kelas] }} />
                  </span>
                  <span className="num text-right">{desimal(k.f1, 2)}</span>
                </li>
              ))}
          </ul>
          <table className="num mt-6 w-full text-xs">
            <thead>
              <tr className="border-b border-ink text-left text-ink-2">
                <th className="py-1.5 font-sans font-medium">Kelas</th>
                <th className="py-1.5 text-right font-medium">Precision</th>
                <th className="py-1.5 text-right font-medium">Recall</th>
                <th className="py-1.5 text-right font-medium">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {m.per_kelas.map((k) => (
                <tr key={k.kelas} className="border-b border-rule">
                  <td className="py-1 font-sans">{NAMA[k.kelas]}</td>
                  <td className="py-1 text-right">{desimal(k.precision, 3)}</td>
                  <td className="py-1 text-right">{desimal(k.recall, 3)}</td>
                  <td className="py-1 text-right">{ribuan(k.jumlah)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="lg:col-span-7">
          <h3 className="text-[1.25rem] font-medium">Confusion matrix</h3>
          <p className="mt-1 text-sm text-ink-2">Baris: label sebenarnya. Kolom: prediksi. Warna menunjukkan proporsi per baris; angka kecil adalah jumlah citra.</p>
          <Confusion m={m} />
        </div>
      </section>

      <section className="mt-16" aria-labelledby="seed">
        <h3 id="seed" className="text-[1.25rem] font-medium">
          Stabilitas antar-seed
        </h3>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Model dilatih tiga kali dengan pembagian data yang sama. Model untuk aplikasi dipilih dari macro-F1 validasi tertinggi, tanpa melihat data uji.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="num w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-ink text-left text-ink-2">
                <th className="py-2 pr-3 font-medium">Seed</th>
                <th className="py-2 pr-3 text-right font-medium">Epoch terbaik / total</th>
                <th className="py-2 pr-3 text-right font-medium">Durasi</th>
                <th className="py-2 pr-3 text-right font-medium">Akurasi val.</th>
                <th className="py-2 pr-3 text-right font-medium">Macro-F1 val.</th>
                <th className="py-2 pr-3 text-right font-medium">Akurasi uji</th>
                <th className="py-2 text-right font-medium">Macro-F1 uji</th>
              </tr>
            </thead>
            <tbody>
              {m.seed.map((s) => (
                <tr key={String(s.seed)} className={`border-b border-rule ${String(s.seed) === String(m.model.seed_terpilih) ? 'bg-accent-soft' : ''}`}>
                  <td className="py-1.5 pr-3">{s.seed === 'simpangan_baku' ? 'Simpangan baku' : s.seed === 'rerata' ? 'Rerata' : s.seed}</td>
                  <td className="py-1.5 pr-3 text-right">{s.epoch_terbaik != null ? `${s.epoch_terbaik} / ${s.epoch_dijalankan}` : ''}</td>
                  <td className="py-1.5 pr-3 text-right">{s.durasi_menit != null ? `${desimal(s.durasi_menit, 1)} mnt` : ''}</td>
                  <td className="py-1.5 pr-3 text-right">{persen(s.akurasi_validasi, 1)}</td>
                  <td className="py-1.5 pr-3 text-right">{desimal(s.macro_f1_validasi, 3)}</td>
                  <td className="py-1.5 pr-3 text-right">{persen(s.akurasi_uji, 1)}</td>
                  <td className="py-1.5 text-right">{desimal(s.macro_f1_uji, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

/** Satu rona (sage), terang → gelap, sesuai aturan skala sekuensial. */
function warnaSel(v: number) {
  const a = [246, 241, 231]
  const b = [47, 74, 55]
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * Math.min(1, v)))
  return `rgb(${c.join(',')})`
}

function Confusion({ m }: { m: KartuModel }) {
  const { label, matriks } = m.confusion
  return (
    <div className="mt-4 overflow-x-auto">
      <div className="grid min-w-[520px] gap-[2px]" style={{ gridTemplateColumns: `5.5rem repeat(${label.length}, minmax(0, 1fr))` }}>
        <div />
        {label.map((l) => (
          <div key={l} className="pb-1 text-center text-[0.75rem] text-ink-2">
            {NAMA[l]}
          </div>
        ))}
        {matriks.map((baris, i) => {
          const total = baris.reduce((s, x) => s + x, 0)
          return (
            <Fragment key={label[i]}>
              <div className="flex items-center text-[0.8125rem] text-ink-2">{NAMA[label[i]]}</div>
              {baris.map((n, j) => {
                const v = total ? n / total : 0
                return (
                  <div
                    key={j}
                    className={`flex aspect-square flex-col items-center justify-center rounded-[2px] ${i === j ? 'ring-1 ring-ink/40 ring-inset' : ''}`}
                    style={{ background: warnaSel(v), color: v > 0.45 ? '#f6f1e7' : '#1f2a37' }}
                    title={`${NAMA[label[i]]} → ${NAMA[label[j]]}: ${n} citra (${persen(v, 1)})`}
                  >
                    <span className="num text-[0.8125rem]">{desimal(v, 2)}</span>
                    <span className="num text-[0.625rem] opacity-75">{n}</span>
                  </div>
                )
              })}
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
