import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Trash2 } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import BatangProbabilitas from '../components/BatangProbabilitas'
import GrafikProporsi from '../components/GrafikProporsi'
import KartuSorotan from '../components/KartuSorotan'
import { Peringatan, Stat } from '../components/kecil'
import Legenda from '../components/Legenda'
import PanelBingkai from '../components/PanelBingkai'
import PemutarAnotasi, { type PemutarHandle } from '../components/PemutarAnotasi'
import { bingkaiPada } from '../lib/bingkai'
import PitaEkspresi from '../components/PitaEkspresi'
import { api } from '../lib/api'
import { LABEL, NAMA, nama } from '../lib/ekspresi'
import { durasi as teksDurasi, persen, ribuan, tanggal, waktu } from '../lib/format'

const INTERVAL = [10, 15, 30, 60, 120, 300]

export default function Hasil() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [ivPilihan, setIv] = useState<number | null>(null)
  const [detik, setDetik] = useState(0)
  const pemutar = useRef<PemutarHandle>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const qA = useQuery({ queryKey: ['analisis', id], queryFn: () => api.ambil(id) })
  const siap = qA.data?.status === 'selesai'
  // Interval bawaan menyesuaikan durasi: video pendek memakai interval yang lebih rapat.
  const d0 = qA.data?.durasi_detik ?? 600
  const iv = ivPilihan ?? (d0 < 180 ? 15 : d0 < 600 ? 30 : 60)
  const qB = useQuery({ queryKey: ['bingkai', id], queryFn: () => api.bingkai(id), enabled: siap, staleTime: Infinity })
  const qI = useQuery({ queryKey: ['interval', id, iv], queryFn: () => api.interval(id, iv), enabled: siap, placeholderData: (p) => p })
  const qR = useQuery({ queryKey: ['ringkasan', id, iv], queryFn: () => api.ringkasan(id, iv), enabled: siap, placeholderData: (p) => p })
  const qS = useQuery({ queryKey: ['sorotan', id, iv], queryFn: () => api.sorotan(id, iv), enabled: siap, placeholderData: (p) => p })

  const a = qA.data

  const onWaktu = useCallback((t: number) => setDetik((d) => (Math.abs(d - t) < 0.08 ? d : t)), [])
  const putar = useCallback(
    (t: number) => {
      setDetik(t)
      if (pemutar.current) {
        pemutar.current.seek(t)
        videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    },
    [],
  )

  if (qA.isError) return <Navigate to="/riwayat" replace />
  if (a && a.status !== 'selesai') return <Navigate to={`/analisis/${id}/proses`} replace />

  const hapus = async () => {
    if (!window.confirm(`Hapus "${a?.nama}" beserta videonya? Tindakan ini tidak bisa dibatalkan.`)) return
    await api.hapus(id)
    qc.invalidateQueries({ queryKey: ['analisis'] })
    navigate('/riwayat')
  }

  const bingkai = qB.data ?? []
  const fps = a?.fps_sampel ?? 1
  const durasi = a?.durasi_detik ?? bingkai.length / fps
  const pita = bingkai.map((b) => (b.wajah ? (b.label ?? null) : null))
  const kini = bingkai.length ? bingkaiPada(bingkai, fps, detik) : undefined
  const r = qR.data

  return (
    <div className="wrap">
      {/* Judul */}
      <header className="rule-b flex flex-col gap-6 pb-8 pt-12 sm:pt-14 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow mb-3">
            <Link to="/riwayat" className="hover:text-ink">
              Riwayat
            </Link>{' '}
            / Hasil analisis
          </p>
          <h1 className="text-[2.25rem] leading-[1.1] font-medium sm:text-[2.75rem]">{a?.nama ?? '…'}</h1>
          {a && (
            <p className="num mt-3 text-sm text-ink-2">
              {tanggal(a.dibuat)} · {teksDurasi(durasi)} · {String(fps).replace('.', ',')} bingkai/detik
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <a href={api.urlEkspor(id, iv)} className="btn btn-ghost btn-sm" download>
            <Download size={15} aria-hidden="true" /> Unduh CSV (ZIP)
          </a>
          <button onClick={hapus} className="btn btn-ghost btn-sm">
            <Trash2 size={15} aria-hidden="true" /> Hapus
          </button>
        </div>
      </header>

      {/* Pemutar + bingkai saat ini */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12" aria-label="Pemutar video beranotasi">
        <div className="lg:col-span-8">
          {a?.video_tersedia && a.lebar && a.tinggi && bingkai.length > 0 ? (
            <PemutarAnotasi
              ref={pemutar}
              videoRef={videoRef}
              src={api.urlVideo(id)}
              bingkai={bingkai}
              fps={fps}
              lebarAsli={a.lebar}
              tinggiAsli={a.tinggi}
              onWaktu={onWaktu}
            />
          ) : a && !a.video_tersedia ? (
            <div className="space-y-3">
              <Peringatan judul="Video tidak bisa diputar di browser.">
                Format videonya tidak didukung dan ffmpeg tidak tersedia untuk mengonversinya. Hasil analisis tetap lengkap; berikut bingkai pada detik terpilih.
              </Peringatan>
              <img src={api.urlCuplikan(id, detik)} alt={`Bingkai pada ${waktu(detik)}`} className="w-full rounded-[4px] bg-ink" />
            </div>
          ) : (
            <div className="aspect-video animate-pulse rounded-[4px] bg-paper-3" />
          )}
        </div>
        <div className="lg:col-span-4">
          <PanelBingkai detik={detik} b={kini} videoRef={videoRef} />
        </div>
      </section>

      {/* Timeline */}
      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="judul-timeline">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="judul-timeline" className="text-[1.375rem] font-medium">
              Timeline ekspresi
            </h2>
            <p className="text-sm text-ink-2">Klik di mana saja untuk memutar video dari detik itu.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            Interval
            <select
              value={iv}
              onChange={(e) => setIv(Number(e.target.value))}
              className="num h-9 rounded-[2px] border border-rule bg-paper px-2 text-ink focus:border-accent focus:outline-none"
            >
              {INTERVAL.map((d) => (
                <option key={d} value={d}>
                  {d < 60 ? `${d} detik` : `${d / 60} menit`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="eyebrow mb-2">Ekspresi per detik</p>
        <PitaEkspresi data={pita} detikPerItem={1 / fps} tinggi={36} kursor={detik} onPilih={putar} garisSetiap={iv} />
        <p className="eyebrow mb-2 mt-7">Proporsi per interval</p>
        {qI.data && <GrafikProporsi data={qI.data} durasi={durasi} kursor={detik} onPilih={putar} />}
        <Legenda className="mt-4" />
      </section>

      {/* Sorotan */}
      <section className="mt-16" aria-labelledby="judul-sorotan">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Sorotan otomatis</p>
            <h2 id="judul-sorotan" className="text-[2rem] leading-tight font-medium">
              Bagian sesi yang layak dilihat ulang
            </h2>
          </div>
        </div>
        {qS.data && qS.data.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {qS.data.map((s) => (
              <KartuSorotan key={s.jenis} id={id} s={s} onPutar={putar} />
            ))}
          </div>
        ) : (
          <p className="text-ink-2">Belum ada sorotan: tidak ada interval dengan deteksi wajah yang cukup.</p>
        )}
        <p className="mt-4 text-[0.8125rem] text-ink-3">
          Sorotan dipilih dengan aturan tetap dari interval valid (deteksi ≥ 50%): proporsi senang tertinggi, proporsi negatif
          tertinggi, rentang tanpa wajah terpanjang (≥ 5 detik), dan pergantian ekspresi dominan terbesar antarinterval.
        </p>
      </section>

      {/* Ringkasan */}
      <section className="rule-t mt-16 pt-12" aria-labelledby="judul-ringkasan">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-2">Ringkasan sesi</p>
            <h2 id="judul-ringkasan" className="text-[2rem] leading-tight font-medium">
              {r?.label_dominan ? (
                <>
                  Didominasi ekspresi <em className="italic">{nama(r.label_dominan).toLowerCase()}</em>.
                </>
              ) : (
                'Belum cukup wajah untuk diringkas.'
              )}
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-6">
              <Stat label="Wajah terdeteksi" nilai={persen(r?.tingkat_deteksi, 1)} catatan={`${ribuan(r?.n_wajah)} dari ${ribuan(r?.n_bingkai)} bingkai`} />
              <Stat label="Interval valid" nilai={r ? `${r.n_interval_valid}/${r.n_interval}` : '–'} catatan="deteksi wajah ≥ 50%" />
              <Stat label="Senang" nilai={persen(r?.proporsi.happy, 1)} catatan="dari bingkai berwajah" />
              <Stat label="Negatif" nilai={persen(r?.prop_negatif, 1)} catatan="marah, jijik, takut, sedih" />
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="eyebrow mb-4">Proporsi tiap ekspresi (interval valid)</p>
            <BatangProbabilitas nilai={r?.proporsi} urutkan digit={1} />
            <p className="mt-6 text-[0.8125rem] leading-relaxed text-ink-3">
              Proporsi dihitung dari bingkai berwajah pada interval valid saja. Ini proporsi ekspresi wajah yang dikenali model,
              bukan ukuran emosi atau tingkat keterlibatan.
            </p>
          </div>
        </div>
      </section>

      {/* Tabel data */}
      <details className="card mt-12 p-5 sm:p-6">
        <summary className="cursor-pointer font-medium">Tabel per interval ({qI.data?.length ?? 0} baris)</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="num w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-ink text-left text-ink-2">
                <th className="py-2 pr-3 font-medium">Waktu</th>
                <th className="py-2 pr-3 font-medium">Deteksi</th>
                <th className="py-2 pr-3 font-medium">Dominan</th>
                {LABEL.map((l) => (
                  <th key={l} className="py-2 pr-3 text-right font-medium">
                    {NAMA[l]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {qI.data?.map((x) => (
                <tr key={x.interval} className={`border-b border-rule ${x.valid ? '' : 'text-ink-3'}`}>
                  <td className="py-1.5 pr-3">
                    <button onClick={() => putar(x.mulai)} className="hover:underline">
                      {waktu(x.mulai)}–{waktu(Math.min(x.selesai, durasi))}
                    </button>
                  </td>
                  <td className="py-1.5 pr-3">
                    {persen(x.tingkat_deteksi)}
                    {!x.valid && ' ·tidak valid'}
                  </td>
                  <td className="py-1.5 pr-3 font-sans">{x.label_dominan ? nama(x.label_dominan) : '–'}</td>
                  {LABEL.map((l) => (
                    <td key={l} className="py-1.5 pr-3 text-right">
                      {persen(x.proporsi[l], 1)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
