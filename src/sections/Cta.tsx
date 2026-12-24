import { useRef, type PointerEvent } from 'react'
import './Cta.css'
import { Btn, Rise } from '../lib/ui'
import { media, showLook } from '../lib/looks'

export function Cta() {
  const ref = useRef<HTMLElement>(null)
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = ref.current!.getBoundingClientRect()
    ref.current!.style.setProperty('--mx', String((e.clientX - r.left) / r.width - 0.5))
    ref.current!.style.setProperty('--my', String((e.clientY - r.top) / r.height - 0.5))
  }
  const reset = () => { ref.current!.style.setProperty('--mx', '0'); ref.current!.style.setProperty('--my', '0') }
  return (
    <section className="cta" id="cta" ref={ref} onPointerMove={move} onPointerLeave={reset}>
      <div className="cta__img" data-plx="-60">
        <img className="cta__back" src={media('photo-cta.webp')} alt="Two friends in black coats and bucket hats" />
        <img className="cta__front" src={media('photo-cta-front.webp')} alt="" />
      </div>
      <span className="cta__dim" />
      <Rise className="cta__title" text="DON’T FOLLOW TRENDS. SET THEM." />
      <div className="cta__side" data-rv>
        <p>Your style, your rules. Discover the pieces made for you.</p>
        <Btn onClick={() => showLook('camo')}>View Collection</Btn>
      </div>
    </section>
  )
}
