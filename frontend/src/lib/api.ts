/** Klien API GazeMetric. Tipe mengikuti respons backend (web/backend/app/main.py). */
import type { Label } from './ekspresi'

export type Status = 'antre' | 'memproses' | 'selesai' | 'gagal'

export interface Ringkasan {
  interval_detik: number
  durasi_detik: number | null
  n_bingkai: number
  n_wajah: number
  tingkat_deteksi: number | null
  n_interval: number
  n_interval_valid: number
  proporsi: Record<Label, number | null>
  prop_negatif: number | null
  label_dominan: Label | null
}

export interface Analisis {
  id: string
  nama: string
  dibuat: string
  status: Status
  tahap: string | null
  progres: number
  pesan: string | null
  fps_sampel: number
  durasi_detik: number | null
  lebar: number | null
  tinggi: number | null
  video_tersedia: boolean
  ringkasan: Ringkasan | null
  pita_mini: (Label | null)[] | null
}

export interface Bingkai {
  detik: number
  wajah: boolean
  kotak?: [number, number, number, number]
  label?: Label
  skor?: number
  prob?: Record<Label, number>
}

export interface Interval {
  interval: number
  mulai: number
  selesai: number
  n_bingkai: number
  n_wajah: number
  tingkat_deteksi: number
  valid: boolean
  label_dominan: Label | null
  proporsi: Record<Label, number | null>
}

export interface Sorotan {
  jenis: 'senang_tertinggi' | 'negatif_tertinggi' | 'tanpa_wajah' | 'perubahan_terbesar'
  judul: string
  kalimat: string
  mulai: number
  selesai: number
  nilai: number
  label: Label | null
  detik_cuplikan: number
}

export interface KartuModel {
  model: {
    label: Label[]
    seed_terpilih: number | null
    akurasi_uji: number | null
    macro_f1_uji: number | null
    tensorflow: string | null
    jumlah_parameter: number
  }
  arsitektur: { blok: string; lapisan: string; filter: number | null; keluaran: string }[]
  pelatihan: { nama: string; nilai: string }[]
  audit: {
    jumlah_awal: { latih: number; uji: number }
    jumlah_setelah_audit: { latih: number; uji: number }
    latih: { kosong: number; duplikat_dibuang: number; duplikat_label_berbeda_dibuang: number }
    uji: { kosong: number; duplikat_dibuang: number; duplikat_label_berbeda_dibuang: number }
    uji_identik_dengan_latih_dibuang: number
  } | null
  sebaran: { kelas: string; latih_awal: number; uji_awal: number; latih: number; validasi: number; uji: number }[]
  seed: {
    seed: string | number
    epoch_dijalankan: number | null
    epoch_terbaik: number | null
    durasi_menit: number | null
    akurasi_validasi: number
    macro_f1_validasi: number
    akurasi_uji: number
    macro_f1_uji: number
  }[]
  per_kelas: { kelas: Label; precision: number; recall: number; f1: number; jumlah: number }[]
  confusion: { label: Label[]; matriks: number[][] }
}

export interface Health {
  status: string
  model_ada: boolean
  model_dimuat: boolean
  ffmpeg: boolean
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function minta<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init)
  if (!r.ok) {
    let pesan = `Permintaan gagal (${r.status})`
    try {
      const j = await r.json()
      if (typeof j.detail === 'string') pesan = j.detail
    } catch {
      /* respons bukan JSON */
    }
    throw new ApiError(r.status, pesan)
  }
  return r.status === 204 ? (undefined as T) : r.json()
}

export const api = {
  health: () => minta<Health>('/api/health'),
  model: () => minta<KartuModel>('/api/model'),
  daftar: () => minta<Analisis[]>('/api/analyses'),
  ambil: (id: string) => minta<Analisis>(`/api/analyses/${id}`),
  bingkai: (id: string) => minta<Bingkai[]>(`/api/analyses/${id}/frames`),
  interval: (id: string, detik: number) => minta<Interval[]>(`/api/analyses/${id}/intervals?detik=${detik}`),
  ringkasan: (id: string, detik: number) => minta<Ringkasan>(`/api/analyses/${id}/summary?detik=${detik}`),
  sorotan: (id: string, detik: number) => minta<Sorotan[]>(`/api/analyses/${id}/highlights?detik=${detik}`),
  hapus: (id: string) => minta<void>(`/api/analyses/${id}`, { method: 'DELETE' }),
  gantiNama: (id: string, nama: string) => {
    const f = new FormData()
    f.set('nama', nama)
    return minta<Analisis>(`/api/analyses/${id}`, { method: 'PATCH', body: f })
  },
  urlVideo: (id: string) => `/api/analyses/${id}/video`,
  urlCuplikan: (id: string, detik: number) => `/api/analyses/${id}/snapshot?detik=${detik.toFixed(2)}`,
  urlEkspor: (id: string, detik: number) => `/api/analyses/${id}/export.zip?detik=${detik}`,
}

/** Unggah video dengan progres (XMLHttpRequest, karena fetch belum mendukung progres unggah). */
export function unggahVideo(
  berkas: File,
  opsi: { nama?: string; fps: number },
  onProgres: (f: number) => void,
): Promise<Analisis> {
  return new Promise((resolve, reject) => {
    const f = new FormData()
    f.set('berkas', berkas)
    f.set('fps_sampel', String(opsi.fps))
    if (opsi.nama) f.set('nama', opsi.nama)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/analyses')
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgres(e.loaded / e.total)
    xhr.onload = () => {
      let data: { detail?: string } | Analisis | null = null
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        /* abaikan */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as Analisis)
      else reject(new ApiError(xhr.status, (data as { detail?: string })?.detail ?? `Unggah gagal (${xhr.status})`))
    }
    xhr.onerror = () => reject(new ApiError(0, 'Tidak dapat terhubung ke server GazeMetric. Pastikan backend berjalan.'))
    xhr.send(f)
  })
}
