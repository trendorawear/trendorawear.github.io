import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bag, CursorTag } from './lib/ui'
import { startPageMotion } from './lib/motion'
import { Hero } from './sections/Hero'
import { About } from './sections/About'
import { Quality } from './sections/Quality'
import { Products } from './sections/Products'
import { Film } from './sections/Film'
import { Cta } from './sections/Cta'
import { Footer } from './sections/Footer'

export function App() {
  const [count, setCount] = useState(0)
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null)
  const timer = useRef(0)
  const add = useCallback((label: string, qty = 1) => {
    setCount((c) => c + qty)
    setToast((t) => ({ n: (t?.n ?? 0) + 1, text: label }))
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])
  const bag = useMemo(() => ({ count, add }), [count, add])
  useEffect(startPageMotion, [])

  return (
    <Bag.Provider value={bag}>
      <main>
        <Hero />
        <About />
        <Quality />
        <Products />
        <Film />
        <Cta />
      </main>
      <Footer />
      <CursorTag />
      <div className="toast" role="status" aria-live="polite">
        {toast && <span key={toast.n} className="toast__in"><b>{toast.text}</b> added. Bag ({count})</span>}
      </div>
    </Bag.Provider>
  )
}
