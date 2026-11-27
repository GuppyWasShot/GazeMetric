import { Link } from 'react-router'
import PitaEkspresi from '../components/PitaEkspresi'

export default function TidakDitemukan() {
  return (
    <div className="wrap py-24">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-[2.5rem] font-medium">Halaman ini tidak terdeteksi.</h1>
      <div className="mt-6 max-w-md">
        <PitaEkspresi data={Array(40).fill(null)} tinggi={14} tooltip={false} label="Pita kosong" />
      </div>
      <p className="mt-6 text-ink-2">Alamatnya mungkin salah, atau analisisnya sudah dihapus.</p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="btn btn-primary">
          Ke beranda
        </Link>
        <Link to="/riwayat" className="btn btn-ghost">
          Buka riwayat
        </Link>
      </div>
    </div>
  )
}
