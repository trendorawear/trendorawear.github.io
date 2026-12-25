import { useEffect, useState, type CSSProperties } from 'react'
import { media, money, type Look } from '../lib/looks'
import { useBag } from '../lib/ui'

type Props = { look: Look; open: boolean; focus: number | null; onFocus: (n: number | null) => void; onClose: () => void; total: string; /** Item to open first. */ start?: number | null }

/** Keeps the crop inside the photo, so low items never show an empty strip. */
const thumb = (look: Look, it: Look['items'][number]) => {
  const half = 0.5 / (it.zoom * 1.05 * (look.size[1] / look.size[0]) * (5 / 6))
  const y = Math.min(1 - half, Math.max(half, it.focus[1]))
  return { width: `${it.zoom * 105}%`, transform: `translate(${-it.focus[0] * 100}%, ${-y * 100}%)` }
}

export function LookPanel({ look, open, focus, onFocus, onClose, total, start = null }: Props) {
  const { add, count } = useBag()
  const [pick, setPick] = useState<number | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const only = (n: number) => (look.items[n].sizes.length === 1 ? look.items[n].sizes[0] : null)
  useEffect(() => { const n = open ? start : null; setPick(n); setSize(n === null ? null : only(n)) }, [look.id, open, start])
  const choose = (n: number) => { setPick(pick === n ? null : n); setSize(only(n)); onFocus(n) }

  return (
    <aside className={`panel ${open ? 'is-open' : ''}`} inert={!open} aria-label={`Shop look: ${look.name}`} onPointerDown={(e) => e.stopPropagation()}>
      <div className="panel__top"><h2>In this look</h2><span>Bag ({count})</span><button aria-label="Close" onClick={onClose}>×</button></div>
      <ul onPointerLeave={(e) => e.pointerType === 'mouse' && pick === null && onFocus(null)}>
        {look.items.map((it, n) => (
          <li key={it.name} className={`${focus === n ? 'on' : ''} ${pick === n ? 'is-picked' : ''}`} style={{ '--n': n } as CSSProperties}
            onPointerEnter={(e) => e.pointerType === 'mouse' && (pick === null || pick === n) && onFocus(n)}>
            <button className="piece" aria-expanded={pick === n} onClick={() => choose(n)}>
              <span className="piece__pic" style={{ background: look.bg }}>
                <img src={media(`look-${look.id}.webp`)} alt="" style={thumb(look, it)} />
              </span>
              <span className="piece__txt"><small>{it.kind}</small><strong>{it.name}</strong><em>{money(it.price)}</em></span>
              <span className="piece__plus" aria-hidden="true" />
            </button>
            <div className="sizes" inert={pick !== n}><div>
              <span className="sizes__row" role="group" aria-label="Size">
                {it.sizes.map((s) => <button key={s} aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>)}
              </span>
              <button className="sizes__add" disabled={!size} onClick={() => { add(it.name); setPick(null); setSize(null) }}>{size ? 'Add to bag' : 'Choose a size'}</button>
            </div></div>
          </li>
        ))}
      </ul>
      <button className="panel__all" onClick={() => add(`${look.name}, full look`, look.items.length)}><span>Add full look</span><span>{total}</span></button>
    </aside>
  )
}
