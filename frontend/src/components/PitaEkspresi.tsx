import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { nama, warna, type Label } from '../lib/ekspresi'
import { waktu } from '../lib/format'

interface Props {
  data: (Label | null)[]
  /** detik yang diwakili satu item (1 / fps sampel) */
  detikPerItem?: number
  tinggi?: number
  /** posisi pemutaran dalam detik */
  kursor?: number
  onPilih?: (detik: number) => void
  /** garis tipis setiap n detik, misalnya batas interval */
  garisSetiap?: number
  tooltip?: boolean
  label?: string
}

/** Motif khas GazeMetric: ekspresi dominan per detik sebagai strip warna. */
export default function PitaEkspresi({
  data,
  detikPerItem = 1,
  tinggi = 28,
  kursor,
  onPilih,
  garisSetiap,
  tooltip = true,
  label = 'Pita ekspresi per detik',
}: Props) {
  const [hover, setHover] = useState<{ i: number; x: number } | null>(null)
  const n = data.length
  const durasi = n * detikPerItem

  // Gabungkan detik berurutan dengan label yang sama menjadi satu persegi panjang.
  const runs = useMemo(() => {
    const r: { mulai: number; panjang: number; label: Label | null }[] = []
    data.forEach((l, i) => {
      const akhir = r[r.length - 1]
      if (akhir && akhir.label === l) akhir.panjang++
      else r.push({ mulai: i, panjang: 1, label: l })
    })
    return r
  }, [data])

  if (n === 0) return null

  const indeksDari = (e: MouseEvent<HTMLDivElement>) => {
    const kotak = e.currentTarget.getBoundingClientRect()
    const f = Math.min(0.9999, Math.max(0, (e.clientX - kotak.left) / kotak.width))
    return { i: Math.floor(f * n), x: e.clientX - kotak.left }
  }

  const keyboard = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onPilih) return
    const sekarang = kursor ?? 0
    if (e.key === 'ArrowRight') onPilih(Math.min(durasi - detikPerItem, sekarang + 5))
    if (e.key === 'ArrowLeft') onPilih(Math.max(0, sekarang - 5))
    if (e.key === 'Home') onPilih(0)
  }

  return (
    <div
      className={`relative select-none ${onPilih ? 'cursor-pointer' : ''}`}
      style={{ height: tinggi }}
      onMouseMove={(e) => tooltip && setHover(indeksDari(e))}
      onMouseLeave={() => setHover(null)}
      onClick={(e) => onPilih?.(indeksDari(e).i * detikPerItem)}
      onKeyDown={keyboard}
      tabIndex={onPilih ? 0 : undefined}
      role={onPilih ? 'slider' : 'img'}
      aria-label={label}
      aria-valuemin={onPilih ? 0 : undefined}
      aria-valuemax={onPilih ? Math.round(durasi) : undefined}
      aria-valuenow={onPilih ? Math.round(kursor ?? 0) : undefined}
      aria-valuetext={onPilih ? waktu(kursor ?? 0) : undefined}
    >
      <svg className="block h-full w-full" viewBox={`0 0 ${n} 1`} preserveAspectRatio="none" aria-hidden="true">
        {runs.map((r) => (
          <rect key={r.mulai} x={r.mulai} y={0} width={r.panjang + 0.02} height={1} fill={warna(r.label)} />
        ))}
        {garisSetiap &&
          Array.from({ length: Math.floor(durasi / garisSetiap) }, (_, k) => (k + 1) * garisSetiap)
            .filter((d) => d < durasi)
            .map((d) => (
              <line key={d} x1={d / detikPerItem} x2={d / detikPerItem} y1={0} y2={1} stroke="#f6f1e7" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            ))}
      </svg>
      {kursor != null && (
        <div className="pointer-events-none absolute -bottom-1 -top-1 w-0.5 bg-ink" style={{ left: `${(kursor / durasi) * 100}%` }} />
      )}
      {hover && tooltip && (
        <div
          className="pointer-events-none absolute bottom-full z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-ink px-2 py-1 text-xs text-paper"
          style={{ left: Math.max(40, hover.x) }}
        >
          <span className="num">{waktu(hover.i * detikPerItem)}</span>
          <span className="mx-1.5 opacity-50">·</span>
          {nama(data[hover.i])}
        </div>
      )}
    </div>
  )
}
