import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { media } from './looks'

export const Bag = createContext<{ count: number; add: (label: string, qty?: number) => void }>({ count: 0, add: () => {} })
export const useBag = () => useContext(Bag)

/** Headline whose words rise out of a mask. Wraps like normal text. */
export function Rise({ text, className = '', as: Tag = 'h2' }: { text: string; className?: string; as?: 'h1' | 'h2' | 'p' }) {
  return (
    <Tag className={`rise ${className}`} data-rv>
      {text.split(' ').map((w, i) => (
        <span key={i}><span className="rise__w"><span style={{ transitionDelay: `${i * 55}ms` }}>{w}</span></span>{' '}</span>
      ))}
    </Tag>
  )
}

export function Btn({ children, onClick, className = '', type = 'button' }: { children: string; onClick?: () => void; className?: string; type?: 'button' | 'submit' }) {
  return (
    <button type={type} className={`btn ${className}`} onClick={onClick}>
      <span className="btn__t" data-t={children}>{children}</span>
    </button>
  )
}

export const Arrow = () => <img className="arrow" src={media('arrow.svg')} alt="" />

export const Tag = ({ children }: { children: ReactNode }) => <span className="ribbon">{children}</span>

/** The ribbon that follows the pointer over anything carrying data-cursor="Label". */
export function CursorTag() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const el = ref.current!
    let x = -1, y = -1, queued = 0
    const show = (hit: Element | null) => {
      const label = hit?.closest?.<HTMLElement>('[data-cursor]')?.dataset.cursor
      el.classList.toggle('on', !!label)
      if (label) el.firstElementChild!.textContent = label
    }
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY
      el.style.translate = `${x}px ${y}px`
      show(e.target as Element | null)
    }
    // The page can move under a still pointer: look again after a scroll or a click.
    const again = () => { queued ||= window.setTimeout(() => { queued = 0; if (x >= 0) show(document.elementFromPoint(x, y)) }, 90) }
    const out = () => { x = -1; el.classList.remove('on') }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('scroll', again, { passive: true })
    addEventListener('click', again)
    document.addEventListener('pointerleave', out)
    return () => {
      clearTimeout(queued)
      removeEventListener('pointermove', move); removeEventListener('scroll', again); removeEventListener('click', again)
      document.removeEventListener('pointerleave', out)
    }
  }, [])
  return <div className="cursor" ref={ref} aria-hidden="true"><span className="ribbon" /></div>
}
