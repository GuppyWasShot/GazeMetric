import { useEffect, useRef, type RefObject } from 'react'
import type { Bingkai } from '../lib/api'
import { nama, warna } from '../lib/ekspresi'
import { persen, waktu } from '../lib/format'
import BatangProbabilitas from './BatangProbabilitas'

/**
 * Bingkai yang sedang diputar: potongan wajah 48×48 grayscale (yang benar-benar dilihat CNN),
 * label, keyakinan, dan ketujuh probabilitas.
 */
export default function PanelBingkai({
  detik,
  b,
  videoRef,
}: {
  detik: number
  b: Bingkai | undefined
  videoRef: RefObject<HTMLVideoElement | null>
}) {
  const kanvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = kanvas.current
    const v = videoRef.current
    const ctx = c?.getContext('2d')
    if (!ctx) return
    const gambar = () => {
      ctx.fillStyle = '#e6ddcb'
      ctx.fillRect(0, 0, 48, 48)
      if (!b?.kotak || !v || v.readyState < 2) return
      const [x, y, w, h] = b.kotak
      ctx.filter = 'grayscale(1)'
      ctx.drawImage(v, x, y, w, h, 0, 0, 48, 48)
      ctx.filter = 'none'
    }
    gambar()
    // Bingkai video baru siap setelah seek/pemuatan selesai, jadi gambar ulang saat itu.
    v?.addEventListener('seeked', gambar)
    v?.addEventListener('loadeddata', gambar)
    return () => {
      v?.removeEventListener('seeked', gambar)
      v?.removeEventListener('loadeddata', gambar)
    }
  }, [b, detik, videoRef])

  return (
    <div className="card h-full p-5">
      <div className="flex items-baseline justify-between">
        <p className="eyebrow">Bingkai saat ini</p>
        <p className="num text-sm text-ink-2">{waktu(detik)}</p>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <canvas
          ref={kanvas}
          width={48}
          height={48}
          className="h-24 w-24 shrink-0 rounded-[2px] border border-rule"
          style={{ imageRendering: 'pixelated' }}
          aria-label="Potongan wajah 48 × 48 piksel yang menjadi masukan model"
        />
        <div className="min-w-0">
          {b?.wajah ? (
            <>
              <p className="flex items-center gap-2 font-serif text-[1.75rem] leading-tight">
                <span className="inline-block h-3 w-3 rounded-[1px]" style={{ background: warna(b.label) }} />
                {nama(b.label)}
              </p>
              <p className="num mt-0.5 text-sm text-ink-2">keyakinan {persen(b.skor, 1)}</p>
            </>
          ) : (
            <>
              <p className="font-serif text-[1.375rem] leading-tight text-ink-2">Wajah tidak terdeteksi</p>
              <p className="mt-1 text-sm text-ink-3">Detik ini dicatat tanpa label ekspresi.</p>
            </>
          )}
        </div>
      </div>
      <p className="mt-2 text-[0.75rem] text-ink-3">Masukan model: 48 × 48 piksel, grayscale.</p>
      <div className="mt-5 border-t border-rule pt-4">
        <p className="eyebrow mb-3">Probabilitas tujuh kelas</p>
        <BatangProbabilitas nilai={b?.prob} sorot={b?.label} digit={1} />
      </div>
    </div>
  )
}
