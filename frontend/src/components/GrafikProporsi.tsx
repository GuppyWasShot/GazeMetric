import { useState } from 'react'
import type { Interval } from '../lib/api'
import { LABEL, NAMA, WARNA } from '../lib/ekspresi'
import { persen, waktu } from '../lib/format'
import { useLebar } from '../lib/useLebar'

interface Props {
  data: Interval[]
  durasi: number
  tinggi?: number
  kursor?: number
  onPilih?: (detik: number) => void
}

const KIRI = 36
const ATAS = 6
const BAWAH = 22

/** Proporsi ekspresi per interval: batang bertumpuk 0–100%, interval tidak valid diarsir. */
export default function GrafikProporsi({ data, durasi, tinggi = 220, kursor, onPilih }: Props) {
  const [ref, lebar] = useLebar<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const w = Math.max(0, lebar - KIRI)
  const h = tinggi - ATAS - BAWAH
  const x = (d: number) => KIRI + (Math.min(d, durasi) / durasi) * w
  const celah = 2

  const tick = langkahTick(durasi)
  const ticks = Array.from({ length: Math.floor(durasi / tick) + 1 }, (_, i) => i * tick)
  const aktif = hover != null ? data[hover] : null

  return (
    <div ref={ref} className="relative" onMouseLeave={() => setHover(null)}>
      {lebar > 0 && (
        <svg width={lebar} height={tinggi} role="img" aria-label="Grafik proporsi ekspresi per interval">
          <defs>
            <pattern id="arsir" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#7d8590" strokeWidth="1" opacity="0.55" />
            </pattern>
          </defs>
          {[0, 0.5, 1].map((p) => (
            <g key={p}>
              <line x1={KIRI} x2={lebar} y1={ATAS + h * (1 - p)} y2={ATAS + h * (1 - p)} stroke="#d6ccb8" strokeWidth={1} />
              <text x={KIRI - 6} y={ATAS + h * (1 - p) + 4} textAnchor="end" className="num" fontSize={11} fill="#7d8590">
                {p * 100}%
              </text>
            </g>
          ))}
          {data.map((iv, i) => {
            const x0 = x(iv.mulai) + celah / 2
            const lebarBar = Math.max(1, x(iv.selesai) - x(iv.mulai) - celah)
            if (!iv.valid) {
              return (
                <g key={iv.interval} onMouseEnter={() => setHover(i)} onClick={() => onPilih?.(iv.mulai)} className={onPilih ? 'cursor-pointer' : ''}>
                  <rect x={x0} y={ATAS} width={lebarBar} height={h} fill="url(#arsir)" />
                  <rect x={x0} y={ATAS} width={lebarBar} height={h} fill="transparent" />
                </g>
              )
            }
            let y = ATAS + h
            return (
              <g key={iv.interval} onMouseEnter={() => setHover(i)} onClick={() => onPilih?.(iv.mulai)} className={onPilih ? 'cursor-pointer' : ''}>
                {LABEL.map((l) => {
                  const p = iv.proporsi[l] ?? 0
                  if (p <= 0) return null
                  const tinggiSeg = p * h
                  y -= tinggiSeg
                  return (
                    <rect
                      key={l}
                      x={x0}
                      y={y + celah / 2}
                      width={lebarBar}
                      height={Math.max(0, tinggiSeg - celah)}
                      fill={WARNA[l]}
                      opacity={hover == null || hover === i ? 1 : 0.55}
                    />
                  )
                })}
              </g>
            )
          })}
          {ticks.map((t) => (
            <text key={t} x={x(t)} y={tinggi - 6} textAnchor={t === 0 ? 'start' : 'middle'} className="num" fontSize={11} fill="#7d8590">
              {waktu(t)}
            </text>
          ))}
          {kursor != null && <line x1={x(kursor)} x2={x(kursor)} y1={ATAS - 4} y2={ATAS + h + 4} stroke="#1f2a37" strokeWidth={2} />}
        </svg>
      )}
      {aktif && (
        <div
          className="pointer-events-none absolute top-0 z-20 w-56 rounded-[2px] bg-ink p-3 text-xs text-paper shadow-sm"
          style={{ left: Math.min(Math.max(0, x((aktif.mulai + aktif.selesai) / 2) - 112), Math.max(0, lebar - 224)) }}
        >
          <p className="num mb-1.5 opacity-80">
            {waktu(aktif.mulai)}–{waktu(Math.min(aktif.selesai, durasi))} · deteksi {persen(aktif.tingkat_deteksi)}
          </p>
          {aktif.valid ? (
            <ul className="space-y-0.5">
              {LABEL.filter((l) => (aktif.proporsi[l] ?? 0) > 0)
                .sort((a, b) => (aktif.proporsi[b] ?? 0) - (aktif.proporsi[a] ?? 0))
                .map((l) => (
                  <li key={l} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[1px]" style={{ background: WARNA[l] }} />
                      {NAMA[l]}
                    </span>
                    <span className="num">{persen(aktif.proporsi[l], 1)}</span>
                  </li>
                ))}
            </ul>
          ) : (
            <p>Deteksi wajah di bawah 50%. Interval ini tidak dihitung dalam ringkasan sesi.</p>
          )}
        </div>
      )}
    </div>
  )
}

function langkahTick(durasi: number): number {
  const kandidat = [10, 15, 30, 60, 120, 300, 600, 900, 1800]
  return kandidat.find((k) => durasi / k <= 8) ?? 3600
}
