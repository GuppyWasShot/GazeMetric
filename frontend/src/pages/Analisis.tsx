import { useQueryClient } from '@tanstack/react-query'
import { FileVideo, Upload, X } from 'lucide-react'
import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { JudulHalaman, Peringatan, StatusSistem } from '../components/kecil'
import { unggahVideo } from '../lib/api'
import { persen } from '../lib/format'

const EKSTENSI = ['.mp4', '.m4v', '.mov', '.avi', '.mkv', '.webm']
const FPS = [
  { nilai: 0.5, label: '0,5', ket: 'lebih cepat, cocok untuk sesi panjang' },
  { nilai: 1, label: '1', ket: 'bawaan, sesuai metode penelitian' },
  { nilai: 2, label: '2', ket: 'lebih rinci, dua kali lebih lama' },
]

function ukuran(b: number) {
  return b > 1e9 ? `${(b / 1e9).toFixed(2).replace('.', ',')} GB` : `${(b / 1e6).toFixed(1).replace('.', ',')} MB`
}

export default function Analisis() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [berkas, setBerkas] = useState<File | null>(null)
  const [nama, setNama] = useState('')
  const [fps, setFps] = useState(1)
  const [seret, setSeret] = useState(false)
  const [progres, setProgres] = useState<number | null>(null)
  const [galat, setGalat] = useState<string | null>(null)

  const pilih = (f: File | undefined) => {
    setGalat(null)
    if (!f) return
    const akhiran = f.name.slice(f.name.lastIndexOf('.')).toLowerCase()
    if (!EKSTENSI.includes(akhiran)) {
      setGalat(`Format ${akhiran} tidak didukung. Gunakan ${EKSTENSI.join(', ')}.`)
      return
    }
    setBerkas(f)
    if (!nama) setNama(f.name.replace(/\.[^.]+$/, ''))
  }

  const lepas = (e: DragEvent) => {
    e.preventDefault()
    setSeret(false)
    pilih(e.dataTransfer.files[0])
  }

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    if (!berkas) return
    setGalat(null)
    setProgres(0)
    try {
      const a = await unggahVideo(berkas, { nama: nama.trim() || undefined, fps }, setProgres)
      qc.invalidateQueries({ queryKey: ['analisis'] })
      navigate(`/analisis/${a.id}/proses`)
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Unggah gagal.')
      setProgres(null)
    }
  }

  const mengunggah = progres != null

  return (
    <div className="wrap">
      <JudulHalaman eyebrow="Analisis baru" judul="Unggah satu rekaman sesi belajar.">
        Video diproses di komputer ini. Setelah selesai, Anda bisa memutarnya kembali dengan kotak wajah dan label ekspresi
        di setiap detik.
      </JudulHalaman>

      <div className="mt-6 max-w-3xl">
        <StatusSistem />
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <form onSubmit={kirim} className="space-y-8 lg:col-span-7">
          {/* Area unggah */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setSeret(true)
            }}
            onDragLeave={() => setSeret(false)}
            onDrop={lepas}
            className={`rounded-[4px] border border-dashed transition-colors ${seret ? 'border-accent bg-accent-soft' : 'border-ink-3 bg-paper-2'}`}
          >
            {berkas ? (
              <div className="flex items-center gap-4 p-5">
                <FileVideo size={28} className="shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{berkas.name}</p>
                  <p className="num text-sm text-ink-3">{ukuran(berkas.size)}</p>
                </div>
                {!mengunggah && (
                  <button type="button" onClick={() => setBerkas(null)} className="p-2 text-ink-2 hover:text-ink" aria-label="Hapus pilihan berkas">
                    <X size={18} />
                  </button>
                )}
              </div>
            ) : (
              <button type="button" onClick={() => input.current?.click()} className="flex w-full flex-col items-center gap-3 px-6 py-14 text-center">
                <Upload size={26} className="text-ink-2" aria-hidden="true" />
                <span className="font-medium">Seret video ke sini, atau pilih berkas</span>
                <span className="num text-xs text-ink-3">{EKSTENSI.join(' · ')}</span>
              </button>
            )}
            <input ref={input} type="file" accept={EKSTENSI.join(',')} className="hidden" onChange={(e) => pilih(e.target.files?.[0])} />
          </div>

          <div>
            <label htmlFor="nama" className="mb-2 block font-medium">
              Nama sesi
            </label>
            <input
              id="nama"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              maxLength={120}
              placeholder="misalnya P01 · Pemrograman Web · pertemuan 5"
              className="h-11 w-full rounded-[2px] border border-rule bg-paper px-3 placeholder:text-ink-3 focus:border-accent focus:outline-none"
            />
            <p className="mt-1.5 text-[0.8125rem] text-ink-3">Gunakan kode partisipan, bukan nama asli.</p>
          </div>

          <fieldset>
            <legend className="mb-2 font-medium">Bingkai dianalisis per detik</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {FPS.map((f) => (
                <label
                  key={f.nilai}
                  className={`cursor-pointer rounded-[2px] border px-3 py-2.5 transition-colors ${fps === f.nilai ? 'border-accent bg-accent-soft' : 'border-rule hover:bg-paper-2'}`}
                >
                  <input type="radio" name="fps" className="sr-only" checked={fps === f.nilai} onChange={() => setFps(f.nilai)} />
                  <span className="num block text-lg">{f.label} fps</span>
                  <span className="block text-[0.8125rem] text-ink-2">{f.ket}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {galat && <Peringatan judul={galat} />}

          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn btn-primary" disabled={!berkas || mengunggah}>
              {mengunggah ? `Mengunggah ${persen(progres)}` : 'Mulai analisis'}
            </button>
            {mengunggah && (
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-paper-3" aria-hidden="true">
                <div className="h-full bg-accent transition-[width]" style={{ width: `${(progres ?? 0) * 100}%` }} />
              </div>
            )}
          </div>
        </form>

        <aside className="lg:col-span-4 lg:col-start-9">
          <p className="eyebrow mb-4">Agar hasilnya bisa dipercaya</p>
          <ol className="space-y-4 text-ink-2">
            {[
              ['Satu orang per video.', 'Bila ada beberapa wajah, sistem memakai wajah terbesar.'],
              ['Wajah menghadap kamera.', 'Haar Cascade dirancang untuk wajah dari depan; wajah menoleh sering tidak terdeteksi.'],
              ['Pencahayaan cukup.', 'Hindari lampu tepat di belakang kepala.'],
              ['Rekaman utuh satu sesi.', 'Interval dengan deteksi di bawah 50% tetap ditampilkan, tetapi tidak dihitung dalam ringkasan.'],
            ].map(([j, k], i) => (
              <li key={j} className="grid grid-cols-[2rem_1fr] border-t border-rule pt-4">
                <span className="num text-ink-3">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="font-medium text-ink">{j}</span> {k}
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  )
}
