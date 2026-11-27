import { LABEL, NAMA, WARNA, WARNA_TANPA_WAJAH } from '../lib/ekspresi'

export default function Legenda({ tanpaWajah = true, className = '' }: { tanpaWajah?: boolean; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] text-ink-2 ${className}`} aria-label="Legenda warna ekspresi">
      {LABEL.map((l) => (
        <li key={l} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[1px]" style={{ background: WARNA[l] }} />
          {NAMA[l]}
        </li>
      ))}
      {tanpaWajah && (
        <li className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-[1px]" style={{ background: WARNA_TANPA_WAJAH }} />
          Tanpa wajah
        </li>
      )}
    </ul>
  )
}
