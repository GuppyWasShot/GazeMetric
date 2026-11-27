/** Format angka dan waktu berbahasa Indonesia (desimal koma). */

export function persen(x: number | null | undefined, digit = 0): string {
  if (x == null || Number.isNaN(x)) return '–'
  return `${(x * 100).toFixed(digit).replace('.', ',')}%`
}

export function desimal(x: number | null | undefined, digit = 1): string {
  if (x == null || Number.isNaN(x)) return '–'
  return x.toFixed(digit).replace('.', ',')
}

export function ribuan(x: number | null | undefined): string {
  if (x == null) return '–'
  return x.toLocaleString('id-ID')
}

/** 75 → "1:15", 3725 → "1:02:05" */
export function waktu(detik: number | null | undefined): string {
  if (detik == null || Number.isNaN(detik)) return '–'
  const d = Math.max(0, Math.floor(detik))
  const j = Math.floor(d / 3600)
  const m = Math.floor((d % 3600) / 60)
  const s = d % 60
  return j > 0 ? `${j}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}

/** Durasi dalam kata: 185 → "3 menit 5 detik" */
export function durasi(detik: number | null | undefined): string {
  if (detik == null) return '–'
  const d = Math.round(detik)
  const m = Math.floor(d / 60)
  const s = d % 60
  if (m === 0) return `${s} detik`
  return s === 0 ? `${m} menit` : `${m} menit ${s} detik`
}

export function tanggal(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}
