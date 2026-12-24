import { useState } from 'react'
import './Quality.css'
import { Arrow, Rise, Tag } from '../lib/ui'
import { LOOKS, media, showLook } from '../lib/looks'
import { Grid } from './Grid'

const TRIO = ['track', 'fleece', 'leather'].map((id) => ({ id, no: LOOKS.findIndex((l) => l.id === id) + 1, look: LOOKS.find((l) => l.id === id)! }))

export function Quality() {
  const [on, setOn] = useState<number | null>(null)

  return (
    <section className="quality" id="quality">
      <Grid top={6} />
      <p className="label quality__label" data-rv>Our Quality</p>
      <Rise className="quality__title" text="DESIGNED FOR MOVEMENT. BUILT FOR FREEDOM." />
      <p className="num quality__num">/02</p>
      <div className={`trio ${on !== null ? 'is-lit' : ''}`} data-rv onPointerLeave={() => setOn(null)}>
        <div className="trio__img">
          <img className="trio__base" src={media('photo-quality.webp')} alt="Three people wearing the collection against a grey wall" />
          <span className="trio__dim" />
          {TRIO.map((p, i) => <img key={p.id} className={`trio__cut ${on === i ? 'on' : ''}`} src={media(`quality-${p.id}.webp`)} alt="" />)}
        </div>
        {TRIO.map((p, i) => (
          <button key={p.id} className={`trio__zone trio__zone--${i} ${on === i ? 'on' : ''}`} aria-label={`See look ${p.no}, ${p.look.name}`}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(i) }} onFocus={(e) => e.target.matches(':focus-visible') && setOn(i)}
            onClick={() => (on === i ? showLook(p.id, true) : setOn(i))}>
            <Tag>0{p.no} {p.look.items[0].name}</Tag>
          </button>
        ))}
        <p className="trio__copy">Every piece is crafted to keep up with your rhythm—whether in the city, on the road, or in your creative space.</p>
        <p className="trio__drop">/ NEXT DROP 2025</p>
      </div>
      <div className="quality__copy" data-rv>
        <p>Inspired by the energy of modern culture, our latest collection blends functionality with statement design. Durable fabrics, refined silhouettes, and bold details for those who never stop moving.</p>
        <button className="link link--m" onClick={() => showLook('hoodie')}>Shop the Collection <Arrow /></button>
      </div>
      <Rise className="quality__end" as="p" text="FOR THOSE WHO MOVE FORWARD" />
    </section>
  )
}
