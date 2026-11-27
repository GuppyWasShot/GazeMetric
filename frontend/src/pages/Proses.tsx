import { useQueryClient } from '@tanstack/react-query'
import { Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { JudulHalaman, Peringatan } from '../components/kecil'
import { api, type Analisis } from '../lib/api'
import { durasi as teksDurasi, persen } from '../lib/format'

// Tahapan sesuai urutan di backend (app/jobs.py).
const TAHAP = [
  'Menunggu giliran',
  'Membaca video',
  'Menyiapkan pemutar',
  'Memuat model',
  'Mendeteksi wajah dan mengklasifikasikan ekspresi',
  'Merangkum hasil',
]

export default function Proses() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [a, setA] = useState<Analisis | null>(null)
  const [putus, setPutus] = useState(false)
  const [sisa, setSisa] = useState<number | null>(null)

  useEffect(() => {
    const es = new EventSource(`/api/analyses/${id}/events`)
    let mulai: { t: number; p: number } | null = null
    es.onmessage = (e) => {
      const data: Analisis = JSON.parse(e.data)
      setA(data)
      // perkiraan sisa waktu dari laju sejak pesan pertama
      if (mulai === null) mulai = { t: Date.now(), p: data.progres }
      const laju = (data.progres - mulai.p) / ((Date.now() - mulai.t) / 1000)
      setSisa(data.progres > 0.12 && laju > 0 && data.status !== 'selesai' ? (1 - data.progres) / laju : null)
      setPutus(false)
      if (data.status === 'selesai') {
        es.close()
        qc.invalidateQueries({ queryKey: ['analisis'] })
        setTimeout(() => navigate(`/hasil/${id}`, { replace: true }), 700)
      }
      if (data.status === 'gagal') es.close()
    }
    es.addEventListener('hilang', () => {
      es.close()
      navigate('/riwayat', { replace: true })
    })
    es.onerror = () => setPutus(true)
    return () => es.close()
  }, [id, navigate, qc])

  const batalkan = async () => {
    await api.hapus(id)
    qc.invalidateQueries({ queryKey: ['analisis'] })
    navigate('/analisis')
  }

  const indeks = a ? Math.max(0, TAHAP.indexOf(a.tahap ?? '')) : 0
  const selesai = a?.status === 'selesai'
  const progres = a?.progres ?? 0

  return (
    <div className="wrap">
      <JudulHalaman eyebrow="Sedang dianalisis" judul={a?.nama ?? 'Menyiapkan…'}>
        {a?.durasi_detik ? `Video ${teksDurasi(a.durasi_detik)}, ${String(a.fps_sampel).replace('.', ',')} bingkai per detik.` : 'Halaman ini akan berpindah ke hasil secara otomatis.'}
      </JudulHalaman>

      <div className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {a?.status === 'gagal' ? (
            <div className="space-y-6">
              <Peringatan judul="Analisis gagal.">{a.pesan}</Peringatan>
              <div className="flex gap-3">
                <Link to="/analisis" className="btn btn-primary">
                  Coba video lain
                </Link>
                <button onClick={batalkan} className="btn btn-ghost">
                  Hapus dari riwayat
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between">
                <p className="num text-[3rem] leading-none">{persen(progres)}</p>
                <p className="num text-sm text-ink-3">{sisa != null ? `± ${teksDurasi(sisa)} lagi` : selesai ? 'selesai' : ''}</p>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-paper-3" role="progressbar" aria-valuenow={Math.round(progres * 100)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-accent transition-[width] duration-500" style={{ width: `${progres * 100}%` }} />
              </div>

              <ol className="mt-10">
                {TAHAP.map((t, i) => {
                  const lewat = selesai || i < indeks
                  const kini = !selesai && i === indeks
                  return (
                    <li key={t} className={`flex items-center gap-3 border-t border-rule py-3.5 ${lewat || kini ? 'text-ink' : 'text-ink-3'}`}>
                      <span className="flex h-5 w-5 items-center justify-center">
                        {lewat ? <Check size={16} className="text-accent" /> : kini ? <Loader2 size={16} className="animate-spin" /> : <span className="h-1.5 w-1.5 rounded-full bg-rule" />}
                      </span>
                      {t}
                    </li>
                  )
                })}
              </ol>

              {putus && <p className="mt-4 text-sm text-warn">Koneksi ke server terputus, mencoba lagi…</p>}

              {!selesai && (
                <button onClick={batalkan} className="mt-8 text-sm text-ink-2 underline underline-offset-4 hover:text-ink">
                  Batalkan dan hapus
                </button>
              )}
            </>
          )}
        </div>

        <aside className="text-ink-2 lg:col-span-4 lg:col-start-9">
          <p className="eyebrow mb-4">Yang sedang terjadi</p>
          <p className="leading-relaxed">
            Untuk setiap bingkai, wajah terbesar dicari dengan Haar Cascade, dipotong, diubah ke grayscale 48 × 48 piksel,
            lalu diberi label oleh CNN. Bingkai tanpa wajah dicatat tersendiri dan tidak dianggap netral.
          </p>
          <p className="mt-4 leading-relaxed">Anda boleh meninggalkan halaman ini. Analisis tetap berjalan dan hasilnya muncul di Riwayat.</p>
        </aside>
      </div>
    </div>
  )
}
