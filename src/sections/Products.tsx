import { useState } from 'react'
import './Products.css'
import { Rise, useBag } from '../lib/ui'
import { media, money, PRICE } from '../lib/looks'

const FILTERS = ['ALL PRODUCTS', 'NEW ARRIVALS', 'OUTERWEAR', 'HOODIES']
const ROWS = [
  { name: 'EDGE BLACK HOODIE', img: 'photo-cta.webp', alt: 'Black outerwear worn layered', cls: 'a', in: [0, 2, 3] },
  { name: 'REACTIVE CARGO PANTS', img: 'photo-cargo.webp', alt: 'Olive cargo pants seen from behind', cls: 'b', in: [0, 1] },
  { name: 'MINIMAL LOGO CAP', img: 'look-scarlet.webp', alt: 'Red cap', cls: 'c', in: [0, 1] },
]

export function Products() {
  const [on, setOn] = useState(1)
  const [filter, setFilter] = useState(0)
  const { add } = useBag()
  const pick = (f: number) => { setFilter(f); if (!ROWS[on].in.includes(f)) setOn(ROWS.findIndex((r) => r.in.includes(f))) }

  return (
    <section className="products" id="products">
      <p className="num products__num">/03</p>
      <Rise className="products__t1" text="FOR THE BOLD" />
      <Rise className="products__t2" as="p" text="WHO DEFINE THEIR OWN RULES." />
      <p className="products__copy" data-rv>Our vision is rooted in pushing boundaries—pieces designed for those who live unapologetically, beyond trends.</p>
      <div className="products__pic" data-rv>
        {ROWS.map((r, i) => <div key={r.name} className={`shot shot--${r.cls} ${on === i ? 'on' : ''}`}><img src={media(r.img)} alt={on === i ? r.alt : ''} /></div>)}
      </div>
      <div className="products__side">
        <div className="pills">
          {FILTERS.map((f, i) => <button key={f} className={`pill ${filter === i && i ? 'on' : ''}`} aria-pressed={filter === i} onClick={() => pick(i)}>{f}</button>)}
          <button className="plus" aria-label={`Add ${ROWS[on].name.toLowerCase()} to bag`} data-cursor="Add to bag" onClick={() => add(ROWS[on].name)}>
            <svg viewBox="0 0 24 24"><path d="M3.75 12h16.5M12 3.75v16.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
        </div>
        <ul className="rows">
          {ROWS.map((r, i) => (
            <li key={r.name}>
              <button className={`row ${on === i ? 'on' : ''}`} disabled={!r.in.includes(filter)} data-cursor="Add to bag"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(i)} onFocus={() => setOn(i)} onClick={() => (on === i ? add(r.name) : setOn(i))}>
                <span className="row__no">0{i + 1}</span><span className="row__name">{r.name}</span><span className="row__price">{money(PRICE)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
