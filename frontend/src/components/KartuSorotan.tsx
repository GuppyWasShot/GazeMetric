import { Play } from 'lucide-react'
import { api, type Sorotan } from '../lib/api'
import { WARNA_TANPA_WAJAH, warna } from '../lib/ekspresi'
import { waktu } from '../lib/format'

export default function KartuSorotan({ id, s, onPutar }: { id: string; s: Sorotan; onPutar: (detik: number) => void }) {
  return (
    <article className="card grid overflow-hidden sm:grid-cols-[minmax(0,11rem)_1fr]">
      <img
        src={api.urlCuplikan(id, s.detik_cuplikan)}
        alt={`Bingkai pada ${waktu(s.detik_cuplikan)}`}
        loading="lazy"
        className="aspect-video h-full w-full bg-paper-3 object-cover sm:aspect-auto"
      />
      <div className="flex flex-col p-5">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-[1px]" style={{ background: s.label ? warna(s.label) : WARNA_TANPA_WAJAH }} />
          <p className="eyebrow">
            {waktu(s.mulai)}–{waktu(s.selesai)}
          </p>
        </div>
        <h3 className="mt-2 text-[1.25rem] leading-snug font-medium">{s.judul}</h3>
        <p className="mt-1.5 flex-1 text-[0.9375rem] leading-relaxed text-ink-2">{s.kalimat}</p>
        <button onClick={() => onPutar(s.detik_cuplikan)} className="btn btn-ghost btn-sm mt-4 self-start">
          <Play size={14} aria-hidden="true" /> Putar dari {waktu(s.detik_cuplikan)}
        </button>
      </div>
    </article>
  )
}
