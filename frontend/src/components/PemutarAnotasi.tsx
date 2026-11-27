import { useCallback, useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from 'react'
import type { Bingkai } from '../lib/api'
import { bingkaiPada } from '../lib/bingkai'
import { nama, warna } from '../lib/ekspresi'
import { persen } from '../lib/format'

export interface PemutarHandle {
  seek: (detik: number) => void
}

interface Props {
  src: string
  bingkai: Bingkai[]
  fps: number
  lebarAsli: number
  tinggiAsli: number
  onWaktu: (detik: number) => void
  videoRef: RefObject<HTMLVideoElement | null>
  ref?: Ref<PemutarHandle>
}

/** Video dengan kotak wajah, label ekspresi, dan keyakinan yang digambar di atasnya, tersinkron per bingkai. */
export default function PemutarAnotasi({ src, bingkai, fps, lebarAsli, tinggiAsli, onWaktu, videoRef, ref }: Props) {
  const kanvas = useRef<HTMLCanvasElement>(null)

  const gambar = useCallback(() => {
    const v = videoRef.current
    const c = kanvas.current
    if (!v || !c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
    }
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const b = bingkaiPada(bingkai, fps, v.currentTime)
    onWaktu(v.currentTime)
    if (!b) return
    ctx.font = '500 13px "IBM Plex Sans", system-ui, sans-serif'
    ctx.textBaseline = 'middle'

    if (!b.wajah || !b.kotak) {
      tag(ctx, 10, 10, 'Wajah tidak terdeteksi', '#7d8590')
      return
    }
    const sx = w / (v.videoWidth || lebarAsli)
    const sy = h / (v.videoHeight || tinggiAsli)
    const [x, y, bw, bh] = b.kotak
    const warnaLabel = warna(b.label)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = warnaLabel
    ctx.strokeRect(x * sx, y * sy, bw * sx, bh * sy)
    const teks = `${nama(b.label)} ${persen(b.skor)}`
    const ty = y * sy - 26 < 4 ? y * sy + bh * sy + 6 : y * sy - 26
    tag(ctx, x * sx - 1.25, ty, teks, warnaLabel)
  }, [bingkai, fps, lebarAsli, tinggiAsli, onWaktu, videoRef])

  useImperativeHandle(ref, () => ({
    seek: (detik: number) => {
      const v = videoRef.current
      if (!v) return
      v.currentTime = Math.max(0, detik)
      gambar()
    },
  }), [gambar, videoRef])

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    let handle = 0
    let aktif = true
    const pakaiRvfc = 'requestVideoFrameCallback' in HTMLVideoElement.prototype
    const loop = () => {
      if (!aktif) return
      gambar()
      handle = pakaiRvfc ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop)
    }
    loop()
    const sekali = () => gambar()
    v.addEventListener('seeked', sekali)
    v.addEventListener('loadeddata', sekali)
    window.addEventListener('resize', sekali)
    return () => {
      aktif = false
      if (pakaiRvfc) v.cancelVideoFrameCallback(handle)
      else cancelAnimationFrame(handle)
      v.removeEventListener('seeked', sekali)
      v.removeEventListener('loadeddata', sekali)
      window.removeEventListener('resize', sekali)
    }
  }, [gambar, videoRef])

  return (
    <div className="relative overflow-hidden rounded-[4px] bg-ink" style={{ aspectRatio: `${lebarAsli} / ${tinggiAsli}` }}>
      <video ref={videoRef} src={src} controls playsInline preload="auto" className="absolute inset-0 h-full w-full object-contain" />
      {/* pointer-events-none: klik tembus ke kontrol video di bawah kanvas */}
      <canvas ref={kanvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  )
}

/** Label di atas kotak: latar tinta gelap agar terbaca di atas warna apa pun, garis kiri berwarna ekspresi. */
function tag(ctx: CanvasRenderingContext2D, x: number, y: number, teks: string, aksen: string) {
  const padKiri = 12
  const lebar = ctx.measureText(teks).width + padKiri + 8
  ctx.fillStyle = 'rgba(31, 42, 55, 0.92)'
  ctx.fillRect(x, y, lebar, 22)
  ctx.fillStyle = aksen
  ctx.fillRect(x, y, 5, 22)
  ctx.fillStyle = '#f6f1e7'
  ctx.fillText(teks, x + padKiri, y + 11.5)
}
