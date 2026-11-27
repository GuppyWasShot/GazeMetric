import { useEffect, useRef, useState } from 'react'

/** Lebar elemen dalam piksel, diperbarui saat ukurannya berubah. */
export function useLebar<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [lebar, setLebar] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setLebar(e.contentRect.width))
    ro.observe(el)
    setLebar(el.getBoundingClientRect().width)
    return () => ro.disconnect()
  }, [])
  return [ref, lebar] as const
}
