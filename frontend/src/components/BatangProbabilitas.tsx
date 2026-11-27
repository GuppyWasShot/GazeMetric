import { LABEL, NAMA, WARNA, type Label } from '../lib/ekspresi'
import { persen } from '../lib/format'

/** Tujuh nilai (probabilitas atau proporsi) sebagai batang horizontal berlabel. */
export default function BatangProbabilitas({
  nilai,
  sorot,
  urutkan = false,
  digit = 0,
}: {
  nilai: Partial<Record<Label, number | null>> | undefined
  sorot?: Label | null
  urutkan?: boolean
  digit?: number
}) {
  const daftar = [...LABEL]
  if (urutkan && nilai) daftar.sort((a, b) => (nilai[b] ?? 0) - (nilai[a] ?? 0))
  return (
    <ul className="space-y-2">
      {daftar.map((l) => {
        const v = nilai?.[l] ?? null
        return (
          <li key={l} className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-3 text-sm">
            <span className={sorot === l ? 'font-semibold text-ink' : 'text-ink-2'}>{NAMA[l]}</span>
            <span className="h-2.5 overflow-hidden rounded-[1px] bg-paper-3">
              <span
                className="block h-full rounded-r-[4px] transition-[width] duration-200"
                style={{ width: `${Math.max(0, (v ?? 0) * 100)}%`, background: WARNA[l] }}
              />
            </span>
            <span className="num text-right text-ink">{persen(v, digit)}</span>
          </li>
        )
      })}
    </ul>
  )
}
