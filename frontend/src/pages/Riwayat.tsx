import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { JudulHalaman, StatusSistem } from '../components/kecil'
import PitaEkspresi from '../components/PitaEkspresi'
import { api, type Analisis } from '../lib/api'
import { nama } from '../lib/ekspresi'
import { durasi, persen, tanggal } from '../lib/format'

export default function Riwayat() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['analisis'],
    queryFn: api.daftar,
    // selama ada analisis yang berjalan, perbarui daftar secara berkala
    refetchInterval: (q) => (q.state.data?.some((a) => a.status === 'antre' || a.status === 'memproses') ? 2000 : false),
  })

  const hapus = async (a: Analisis) => {
    if (!window.confirm(`Hapus "${a.nama}" beserta videonya? Tindakan ini tidak bisa dibatalkan.`)) return
    await api.hapus(a.id)
    qc.invalidateQueries({ queryKey: ['analisis'] })
  }

  return (
    <div className="wrap">
      <JudulHalaman eyebrow="Riwayat" judul="Analisis yang tersimpan di komputer ini.">
        Video dan hasilnya disimpan di folder <code className="num text-[0.9em]">web/data</code>. Hapus kapan saja; penghapusan bersifat permanen.
      </JudulHalaman>
      <div className="mt-6 max-w-3xl">
        <StatusSistem />
      </div>

      {isLoading ? (
        <p className="mt-10 text-ink-2">Memuat…</p>
      ) : !data?.length ? (
        <div className="mt-12 max-w-lg">
          <p className="font-serif text-[1.5rem]">Belum ada analisis.</p>
          <p className="mt-2 text-ink-2">Unggah satu rekaman untuk memulai. Hasilnya akan tercatat di sini.</p>
          <Link to="/analisis" className="btn btn-primary mt-6">
            Analisis video pertama
          </Link>
        </div>
      ) : (
        <ul className="mt-6">
          {data.map((a) => (
            <li key={a.id} className="grid items-center gap-x-6 gap-y-3 border-b border-rule py-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_auto]">
              <div className="min-w-0">
                <Link to={a.status === 'selesai' ? `/hasil/${a.id}` : `/analisis/${a.id}/proses`} className="block truncate font-serif text-[1.25rem] hover:underline">
                  {a.nama}
                </Link>
                <p className="num mt-1 text-xs text-ink-3">
                  {tanggal(a.dibuat)}
                  {a.durasi_detik ? ` · ${durasi(a.durasi_detik)}` : ''}
                </p>
              </div>

              <div className="min-w-0">
                {a.status === 'selesai' && a.pita_mini ? (
                  <>
                    <PitaEkspresi data={a.pita_mini} tinggi={14} tooltip={false} label={`Pita ekspresi ${a.nama}`} />
                    <p className="mt-1.5 text-xs text-ink-2">
                      Deteksi <span className="num">{persen(a.ringkasan?.tingkat_deteksi)}</span>
                      <span className="mx-1.5 text-ink-3">·</span>
                      dominan {nama(a.ringkasan?.label_dominan).toLowerCase()}
                    </p>
                  </>
                ) : a.status === 'gagal' ? (
                  <p className="text-sm text-warn">Gagal: {a.pesan}</p>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-ink-2">
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    {a.tahap} · <span className="num">{persen(a.progres)}</span>
                  </p>
                )}
              </div>

              <div className="flex gap-2 md:justify-end">
                {a.status === 'selesai' && (
                  <Link to={`/hasil/${a.id}`} className="btn btn-ghost btn-sm">
                    Buka
                  </Link>
                )}
                <button onClick={() => hapus(a)} className="btn btn-sm px-2 text-ink-2 hover:bg-paper-3 hover:text-ink" aria-label={`Hapus ${a.nama}`}>
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
