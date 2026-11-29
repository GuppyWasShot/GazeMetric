/**
 * Anggota kelompok untuk halaman Tentang. Isi dengan nama, NIM, dan peran masing-masing.
 * Selama daftar ini kosong, halaman Tentang menampilkan catatan bahwa susunan tim belum diisi.
 */
export interface Anggota {
  nama: string
  nim?: string
  peran: string
}

export const TIM: Anggota[] = []
