/** Tujuh kelas ekspresi FER2013 dalam urutan keluaran model, dengan warna tetap (DESIGN.md). */
export const LABEL = ['angry', 'disgust', 'fear', 'happy', 'neutral', 'sad', 'surprise'] as const
export type Label = (typeof LABEL)[number]

export const NAMA: Record<Label, string> = {
  angry: 'Marah',
  disgust: 'Jijik',
  fear: 'Takut',
  happy: 'Senang',
  neutral: 'Netral',
  sad: 'Sedih',
  surprise: 'Terkejut',
}

export const WARNA: Record<Label, string> = {
  angry: '#2a78d6',
  disgust: '#eb6834',
  fear: '#1baf7a',
  happy: '#eda100',
  neutral: '#e87ba4',
  sad: '#008300',
  surprise: '#6250d6',
}

export const WARNA_TANPA_WAJAH = '#cfc6b4'

export const NEGATIF: Label[] = ['angry', 'disgust', 'fear', 'sad']

export function warna(label: string | null | undefined): string {
  return label && label in WARNA ? WARNA[label as Label] : WARNA_TANPA_WAJAH
}

export function nama(label: string | null | undefined): string {
  return label && label in NAMA ? NAMA[label as Label] : 'Tanpa wajah'
}
