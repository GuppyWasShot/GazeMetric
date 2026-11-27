import { useQuery } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'
import { api } from '../lib/api'

export function Stat({ label, nilai, catatan }: { label: string; nilai: ReactNode; catatan?: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="eyebrow">{label}</p>
      <p className="num text-[1.75rem] leading-tight text-ink sm:text-[2rem]">{nilai}</p>
      {catatan && <p className="text-[0.8125rem] text-ink-3">{catatan}</p>}
    </div>
  )
}

export function Peringatan({ judul, children }: { judul: string; children?: ReactNode }) {
  return (
    <div role="alert" className="flex gap-3 rounded-[4px] border border-warn/40 bg-warn-soft px-4 py-3 text-sm text-ink">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
      <div>
        <p className="font-medium">{judul}</p>
        {children && <div className="mt-1 text-ink-2">{children}</div>}
      </div>
    </div>
  )
}

/** Peringatan bila backend mati atau model belum dipasang. Tidak tampil bila semuanya siap. */
export function StatusSistem() {
  const { data, isError } = useQuery({ queryKey: ['health'], queryFn: api.health, staleTime: 10_000 })
  if (isError)
    return (
      <Peringatan judul="Server GazeMetric belum berjalan.">
        Jalankan backend dulu (lihat README di folder <code className="num">web</code>), lalu muat ulang halaman ini.
      </Peringatan>
    )
  if (data && !data.model_ada)
    return (
      <Peringatan judul="Model belum ditemukan.">
        Salin <code className="num">model_fer.keras</code> dan <code className="num">model_fer.json</code> ke{' '}
        <code className="num">web/backend/models/</code>.
      </Peringatan>
    )
  return null
}

export function JudulHalaman({ eyebrow, judul, children }: { eyebrow: string; judul: string; children?: ReactNode }) {
  return (
    <header className="rule-b pb-8 pt-12 sm:pt-16">
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h1 className="max-w-3xl text-[2.25rem] leading-[1.1] font-medium sm:text-[3rem]">{judul}</h1>
      {children && <div className="mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-2">{children}</div>}
    </header>
  )
}
