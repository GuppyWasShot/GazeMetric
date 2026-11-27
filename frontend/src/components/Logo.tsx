/** Logotype: tanda kecil berupa pita ekspresi di bawah garis alis, lalu nama dalam serif. */
export default function Logo({ kecil = false }: { kecil?: boolean }) {
  const s = kecil ? 20 : 24
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="4" fill="#1F2A37" />
        <rect x="5" y="20" width="8" height="6" fill="#eda100" />
        <rect x="13" y="20" width="8" height="6" fill="#e87ba4" />
        <rect x="21" y="20" width="3" height="6" fill="#2a78d6" />
        <rect x="24" y="20" width="3" height="6" fill="#008300" />
        <path d="M8 13c2.5-4 13.5-4 16 0" fill="none" stroke="#F6F1E7" strokeWidth="2" strokeLinecap="round" />
        <circle cx="16" cy="12.5" r="2" fill="#F6F1E7" />
      </svg>
      <span className={`font-serif font-semibold tracking-tight text-ink ${kecil ? 'text-base' : 'text-[1.25rem]'}`}>
        GazeMetric
      </span>
    </span>
  )
}
