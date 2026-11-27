import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import Logo from './Logo'

const NAV = [
  { to: '/analisis', label: 'Analisis' },
  { to: '/riwayat', label: 'Riwayat' },
  { to: '/metode', label: 'Cara Kerja' },
  { to: '/tentang', label: 'Tentang' },
]

export default function Layout() {
  const [buka, setBuka] = useState(false)

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-3 focus:py-2">
        Lompat ke isi
      </a>
      <header className="rule-b sticky top-0 z-40 bg-paper/95 backdrop-blur-[2px]">
        <div className="wrap flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" aria-label="GazeMetric, beranda">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `px-3 py-2 text-[0.9375rem] transition-colors ${isActive ? 'text-ink underline decoration-accent decoration-2 underline-offset-[10px]' : 'text-ink-2 hover:text-ink'}`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <Link to="/analisis" className="btn btn-primary btn-sm ml-3">
              Analisis video
            </Link>
          </nav>
          <button className="p-2 md:hidden" onClick={() => setBuka((b) => !b)} aria-expanded={buka} aria-label="Menu">
            {buka ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {buka && (
          <nav className="rule-t md:hidden" aria-label="Navigasi utama">
            <div className="wrap flex flex-col py-2">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} onClick={() => setBuka(false)} className="py-3 text-ink-2 aria-[current=page]:text-ink">
                  {n.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="isi" className="flex-1">
        <Outlet />
      </main>

      <footer className="rule-t mt-24">
        <div className="wrap grid gap-8 py-10 text-sm text-ink-2 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <Logo kecil />
            <p className="max-w-sm">
              Analisis temporal ekspresi wajah pada rekaman pembelajaran daring. Proyek PJBL Visual Komputer Cerdas ×
              Pengolahan Citra Digital, Sekolah Vokasi IPB University.
            </p>
          </div>
          <div className="space-y-2">
            <p className="eyebrow">Halaman</p>
            <ul className="space-y-1.5">
              {NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="hover:text-ink">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <p className="eyebrow">Privasi</p>
            <p>Berjalan di komputer ini. Video dan hasil analisis tidak dikirim ke server luar.</p>
          </div>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  )
}
