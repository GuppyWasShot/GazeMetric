import type { Bingkai } from './api'

/** Mencari hasil analisis untuk detik pemutaran. Bingkai k mewakili rentang [k/fps, (k+1)/fps). */
export function bingkaiPada(bingkai: Bingkai[], fps: number, detik: number): Bingkai | undefined {
  const k = Math.min(bingkai.length - 1, Math.max(0, Math.floor(detik * fps + 1e-6)))
  return bingkai[k]
}
