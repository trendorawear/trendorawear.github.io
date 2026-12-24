import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react'
import './Hero.css'
import { COUNT, LOOKS, media, money } from '../lib/looks'
import { chase, clamp, jumpToY, lerp, reduced, scrollToId, scrollToY, smooth } from '../lib/motion'
import { Btn } from '../lib/ui'
import { Grid } from './Grid'
import { LookPanel } from './LookPanel'

/*
 * One pinned stage, two states.
 *   t = 0  the Figma hero, pixel for pixel
 *   t = 1  "The Line": the same model steps back into a queue of looks
 * Scroll drives t first, then p (which look is in front). Everything else
 * (panel q, line-up m, zoom z) is a spring on top, and frame() turns those
 * numbers into transforms.
 */
const NAV: [string, () => void][] = [
  ['Home', () => scrollToY(0)],
  ['Shop', () => window.dispatchEvent(new CustomEvent('trendora:look', { detail: { id: 'hoodie' } }))],
  ['New Arrivals', () => scrollToId('about')],
  ['Best Sellers', () => scrollToId('products')],
  ['Sale', () => scrollToId('cta')],
]
const RING = 'Curated fashion that brings out your best self.'
const wrap = (d: number) => ((((d + COUNT / 2) % COUNT) + COUNT) % COUNT) - COUNT / 2

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const figs = useRef<(HTMLDivElement | null)[]>([])
  const bgs = useRef<(HTMLDivElement | null)[]>([])
  const words = useRef<(HTMLDivElement | null)[]>([]) // back copies, then front copies
  const lens = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [line, setLine] = useState(false)      // the stage has reached the line
  const [open, setOpen] = useState(false)      // shop panel
  const [lineup, setLineup] = useState(false)  // everyone side by side
  const [focus, setFocus] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [auto, setAuto] = useState(false)

  const L = useRef({ W: 0, H: 0, S: 0, y0: 0, vh: 0, mobile: false, start: 0, T: 1, step: 1, floor: 0, panel: 0, word: [] as number[] }).current
  const v = useRef({ t: 0, p: 0, q: 0, m: 0, z: 0, fx: 0.5, fy: 0.5, k: 1.5, mx: 0, my: 0, px: 0, py: 0, inside: false }).current
  const live = useRef({ open, lineup, focus, hover, active }); live.current = { open, lineup, focus, hover, active }
  const raf = useRef(0)
  const last = useRef(0)

  const targets = useCallback(() => {
    const st = scrollY - L.start
    const r = clamp((st - L.T) / L.step, 0, COUNT - 1)
    const i = Math.floor(r)
    return { t: smooth(st / (L.T * 0.92)), p: i + smooth((r - i - 0.08) / 0.84) } // p settles gently on each look
  }, [L])

  const frame = useCallback((now: number) => {
    raf.current = 0
    if (!L.S) return // not measured yet
    const dt = reduced() ? 9 : Math.min(0.05, (now - last.current) / 1000 || 0.016)
    last.current = now
    const s = live.current, to = targets()
    const act = LOOKS[Math.round(to.p)]
    const item = s.focus !== null ? act.items[s.focus] : null
    const before = [v.t, v.p, v.q, v.m, v.z, v.fx, v.fy, v.k, v.mx, v.my]
    v.t = chase(v.t, to.t, 16, dt); v.p = chase(v.p, to.p, 11, dt)
    v.q = chase(v.q, s.open ? 1 : 0, 7, dt); v.m = chase(v.m, s.lineup ? 1 : 0, 6, dt); v.z = chase(v.z, item && s.open ? 1 : 0, 6, dt)
    if (item) {
      const rate = v.z < 0.05 ? 99 : 6
      v.fx = chase(v.fx, item.focus[0], rate, dt); v.fy = chase(v.fy, item.focus[1], rate, dt); v.k = chase(v.k, item.zoom, rate, dt)
    }
    v.mx = chase(v.mx, v.inside ? v.px / L.W - 0.5 : 0, 5, dt); v.my = chase(v.my, v.inside ? v.py / L.H - 0.5 : 0, 5, dt)

    const { W, H, S, y0, mobile, floor } = L, { t, p, q, m, z } = v
    const el = pin.current!
    const idx = Math.round(p)
    if (idx !== live.current.active) { setActive(idx); setFocus(null) }
    setLine(t > 0.6)
    const css = (k: string, n: number) => { const s = n.toFixed(4); if (el.style.getPropertyValue(k) !== s) el.style.setProperty(k, s) }
    css('--t', t); css('--q', q); css('--m', m); css('--mx', v.mx); css('--my', v.my)

    // The word climbs from the foot of the hero to shoulder height behind the queue.
    const wu = W / 1440
    const lift = (H - 168 * wu) - (y0 + (mobile ? 0.33 : 0.42) * S)
    el.style.setProperty('--lift', `${(-lift * t).toFixed(1)}px`)

    const cx = lerp(lerp(W * 0.5, mobile ? W * 0.5 : W * 0.55, t), mobile ? W * 0.5 : (W - L.panel) / 2, q)
    const span = mobile ? W * 0.5 : S * 0.47
    const fit = mobile ? 0.74 : 1

    // Backgrounds and words follow p too: they crossfade with the scroll and only cost opacity and transform.
    LOOKS.forEach((_, i) => {
      const d = i - p, bg = bgs.current[i]
      if (bg) { bg.style.opacity = clamp(1 - d).toFixed(3); bg.style.visibility = d < 1 && d > -1 ? 'visible' : 'hidden' }
      const a = smooth(1 - Math.abs(d) * 1.8)
      for (const w of [words.current[i], words.current[i + COUNT]]) {
        if (!w) continue
        w.style.opacity = a.toFixed(3); w.style.visibility = a > 0 ? 'visible' : 'hidden'
        w.style.transform = `translate3d(-50%,${(d * 34).toFixed(2)}%,0)`
      }
    })

    LOOKS.forEach((look, i) => {
      const node = figs.current[i]
      if (!node) return
      const d = wrap(i - p), ad = Math.abs(d), ratio = look.size[0] / look.size[1]
      const depth = 1 / (1 + 0.26 * ad)
      let h = look.h * S * fit * depth
      let x = cx + Math.sign(d) * span * (ad / (1 + 0.16 * ad)) * (1 + (1 - t) * 1.3 + q * 0.9)
      let y = Math.max(y0 + S * (mobile ? 0.12 : 0.1) + S * 0.05 * Math.min(ad, 2), floor - h)
      let alpha = (i === 0 ? 1 : t) * clamp((3.4 - ad) / 0.6) * (1 - q * clamp(ad * 1.6))
      let blur = clamp((ad - 0.25) / 0.7)

      if (m > 0) { // line-up: one floor, one depth
        const hm = look.h * S * (mobile ? 0.36 : 0.54)
        h = lerp(h, hm, m); x = lerp(x, W * ((mobile ? 0.04 : 0.2) + (mobile ? 0.92 : 0.77) * ((i + 0.5) / COUNT)), m); y = lerp(y, floor - Math.min(hm, S * (mobile ? 0.36 : 0.56)), m)
        alpha = lerp(alpha, 1, m); blur *= 1 - m
      }
      if (q > 0 && mobile && ad < 1) { h = lerp(h, h * 0.62, q); y = lerp(y, y0 + S * 0.08, q) }
      if (z > 0 && ad < 0.5) {
        const hz = h * v.k, wz = hz * ratio
        x = lerp(x, cx - (v.fx - 0.5) * wz, z); y = lerp(y, Math.max(y0 + S * (mobile ? 0.2 : 0.5) - v.fy * hz, (mobile ? y0 + S * 0.42 : floor) - hz), z); h = lerp(h, hz, z)
      }
      if (i === 0 && t < 1) { // the exact Figma placement of the hero photo
        const f = mobile ? { h: H * 0.72, x: W * 0.52, y: H * 0.36 } : { h: 1136 * wu, x: 691.3 * wu, y: 102.4 * wu }
        h = lerp(f.h, h, t); x = lerp(f.x, x, t); y = lerp(f.y, y, t)
      }
      const par = (1 - z) * (10 + 14 / (1 + ad))
      x -= v.mx * par; y -= v.my * par * 0.35 * (1 - t)
      const base = look.h * S
      node.style.transform = `translate3d(${(x - (h * ratio) / 2).toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(h / base).toFixed(4)})`
      node.style.opacity = alpha.toFixed(3)
      node.style.visibility = alpha < 0.01 ? 'hidden' : 'visible'
      node.style.zIndex = String(m > 0.5 ? (s.hover === i ? 40 : 10 + (i % 2)) : 30 - Math.round(ad * 6))
      node.style.setProperty('--blur', blur.toFixed(3))
      if (i === idx && lens.current) moveLens(x, y, h, ratio, q * (1 - z))
    })

    const after = [v.t, v.p, v.q, v.m, v.z, v.fx, v.fy, v.k, v.mx, v.my]
    if (after.some((n, i) => n !== before[i])) raf.current = requestAnimationFrame(frame)
  }, [L, v, targets])

  // Magnifier: the same photo again at 2.1x, offset so the point under the cursor stays put.
  const moveLens = (x: number, y: number, h: number, ratio: number, strength: number) => {
    const el = lens.current!, w = h * ratio, K = 2.1, R = el.offsetWidth / 2
    const u = (v.px - (x - w / 2)) / w, n = (v.py - y) / h
    const show = strength > 0.92 && v.inside && u > 0.04 && u < 0.96 && n > 0.02 && n < 0.98 && !L.mobile
    el.classList.toggle('on', show)
    if (!show) return
    el.style.translate = `${v.px - R}px ${v.py - R}px`
    const img = el.firstElementChild as HTMLImageElement
    img.style.height = `${h * K}px`
    img.style.transform = `translate(${R - u * w * K}px, ${R - n * h * K}px)`
  }

  const wake = useCallback(() => {
    if (!raf.current) { last.current = performance.now(); raf.current = requestAnimationFrame(frame) }
  }, [frame])

  const layout = useCallback(() => {
    const el = pin.current!, sec = root.current!
    // A hidden or still-opening page can report a 0 px viewport. Wait for the resize that follows.
    if (!el.clientWidth || !el.offsetHeight || !innerHeight) return
    L.W = el.clientWidth; L.H = el.offsetHeight
    L.mobile = matchMedia('(max-width: 900px), (max-aspect-ratio: 6/5)').matches
    L.vh = L.mobile ? L.H : innerHeight
    L.S = Math.min(L.vh, L.H); L.y0 = L.H - L.S
    L.floor = L.mobile ? L.y0 + L.S * 0.7 : L.H
    L.T = L.vh * 0.9; L.step = L.vh * 0.45
    L.panel = Math.max(400, 0.34 * L.W)
    el.style.top = `${Math.min(0, L.vh - L.H)}px`
    sec.style.height = `${L.H + L.T + L.step * (COUNT - 1) + L.vh * 0.3}px`
    L.start = sec.offsetTop + Math.max(0, L.H - L.vh)
    el.style.setProperty('--S', `${L.S}px`); el.style.setProperty('--floor', `${L.H - L.floor}px`)
    LOOKS.forEach((k, i) => { const n = figs.current[i]; if (n) { n.style.height = `${k.h * L.S}px`; n.style.width = `${(k.h * L.S * k.size[0]) / k.size[1]}px` } })
    wake()
  }, [L, wake])

  const goTo = useCallback((i: number) => scrollToY(L.start + L.T + clamp(i, 0, COUNT - 1) * L.step + 2), [L])

  useLayoutEffect(() => {
    layout()
    // Jump straight to the right state if the page was reloaded mid-way.
    const to = targets(); v.t = to.t; v.p = to.p
    const ro = new ResizeObserver(layout); ro.observe(pin.current!)
    addEventListener('resize', layout); addEventListener('scroll', wake, { passive: true })
    return () => { ro.disconnect(); removeEventListener('resize', layout); removeEventListener('scroll', wake); cancelAnimationFrame(raf.current); raf.current = 0 }
  }, [layout, wake, targets, v])
  useEffect(wake, [open, lineup, focus, hover, wake])
  useEffect(() => { if (!line) { setOpen(false); setLineup(false); setAuto(false) } }, [line])
  useEffect(() => { if (!open) setFocus(null) }, [open])

  useEffect(() => {
    const on = (e: Event) => {
      const { id, shop } = (e as CustomEvent).detail
      setLineup(false); goTo(LOOKS.findIndex((l) => l.id === id))
      if (shop) { // open the panel once the scroll has arrived
        const until = performance.now() + 4000
        const wait = () => LOOKS[Math.round(targets().p)].id === id && targets().t > 0.95 ? setOpen(true) : performance.now() < until && setTimeout(wait, 120)
        setTimeout(wait, 200)
      }
    }
    addEventListener('trendora:look', on)
    return () => removeEventListener('trendora:look', on)
  }, [goTo, targets])

  useEffect(() => { // the play button walks the queue by itself
    if (!auto) return
    const stop = () => setAuto(false)
    const id = setInterval(() => (live.current.active >= COUNT - 1 ? stop() : goTo(live.current.active + 1)), 2200)
    const ev = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    ev.forEach((k) => addEventListener(k, stop, { passive: true }))
    return () => { clearInterval(id); ev.forEach((k) => removeEventListener(k, stop)) }
  }, [auto, goTo])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!line || (e.target as Element).closest?.('input')) return
      if (e.key === 'Escape') { setOpen(false); setLineup(false) }
      if (scrollY > L.start + L.T + L.step * (COUNT - 0.5)) return
      if (e.key === 'ArrowRight') goTo(live.current.active + 1)
      if (e.key === 'ArrowLeft') goTo(live.current.active - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [line, goTo, L])

  // Drag moves the scroll position, so the queue has a single source of truth.
  const drag = useRef<{ x: number; y: number; from: number; moved: boolean; id: number } | null>(null)
  const down = (e: PE) => { if (e.button === 0 && line && !open && !lineup) drag.current = { x: e.clientX, y: scrollY, from: active, moved: false, id: e.pointerId } }
  const move = (e: PE) => {
    const r = pin.current!.getBoundingClientRect()
    v.px = e.clientX - r.left; v.py = e.clientY - r.top; v.inside = e.pointerType === 'mouse'
    const g = drag.current
    if (g) {
      const dx = e.clientX - g.x
      if (!g.moved && Math.abs(dx) > 8) { g.moved = true; pin.current!.setPointerCapture(g.id) }
      if (g.moved && e.pointerType === 'mouse') jumpToY(clamp(g.y - (dx / (L.S * 0.5)) * L.step, L.start + L.T, L.start + L.T + L.step * (COUNT - 1)))
    }
    wake()
  }
  const suppress = useRef(false)
  const up = (e: PE) => {
    const g = drag.current; drag.current = null
    if (!g?.moved) return
    suppress.current = true; setTimeout(() => { suppress.current = false }, 60)
    const dx = e.clientX - g.x, n = Math.round(-dx / (L.S * 0.4))
    goTo(g.from + (n || (Math.abs(dx) > 40 ? -Math.sign(dx) : 0)))
  }
  const tap = (i: number) => {
    if (suppress.current) return
    if (!line) return goTo(0)
    if (lineup) { setLineup(false); goTo(i); setTimeout(() => setOpen(true), 700); return }
    if (i === active) { if (!open) setOpen(true) } else goTo(i)
  }

  const look = LOOKS[active]
  const inLine = line ? look : LOOKS[0]
  const shown = lineup && hover !== null ? LOOKS[hover] : look
  const wordSet = (front: boolean) => LOOKS.map((l, n) => (
    <div key={l.id} ref={(el) => { words.current[front ? n + COUNT : n] = el }} className="word__w" style={{ '--fit': fitWord(l.word), '--ink': l.ink } as CSSProperties}>
      {[...l.word].map((c, i) => <span key={i} style={{ '--i': i } as CSSProperties} className={n ? 'plain' : i > 1 && i < 6 ? 'hollow' : ''}>{c}</span>)}
    </div>
  ))

  return (
    <section className="hero" id="home" ref={root}>
      <div ref={pin} className={`hero__pin ${line ? 'is-line' : ''} ${open ? 'is-open' : ''} ${lineup ? 'is-lineup' : ''} ${focus !== null ? 'is-zoom' : ''}`}
        style={{ '--bg': inLine.bg, '--ink': inLine.ink } as CSSProperties}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null }}
        onPointerLeave={() => { v.inside = false; wake() }}>
        {LOOKS.map((l, i) => <div key={l.id} ref={(el) => { bgs.current[i] = el }} className="hero__bg" style={{ '--bg': l.bg } as CSSProperties} />)}
        <Grid />

        <h1 className="hero__title">
          <span className="hero__l1"><span>Elevate Your Style.</span></span> <span className="hero__l2"><span>Define Your Story.</span></span>
        </h1>
        <div className="word word--back" aria-hidden="true">{wordSet(false)}</div>

        <div className="stage">
          {LOOKS.map((l, i) => (
            <div key={l.id} ref={(n) => { figs.current[i] = n }} className={`fig ${i === active ? 'is-active' : ''} ${hover === i ? 'is-hover' : ''}`}
              data-cursor={lineup ? `0${i + 1} ${l.name}` : line && i === active ? (open ? undefined : 'Shop the look') : line ? 'Bring forward' : i === 0 ? 'Meet the line' : undefined}
              onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onClick={() => tap(i)}>
              <img className="fig__blur" src={media(`look-${l.id}-blur.webp`)} alt="" draggable={false}
                style={{ left: `${(-3100 / 520) * (l.size[1] / l.size[0])}%`, top: `${-3100 / 520}%`, width: `${100 + (6200 / 520) * (l.size[1] / l.size[0])}%`, height: `${100 + 6200 / 520}%` }} />
              <img className="fig__sharp" src={media(`look-${l.id}.webp`)} alt={i === active ? `Look ${i + 1}, ${l.name}` : ''} draggable={false} />
              {i === active && open && l.items.map((it, n) => (
                <button key={it.name} className={`spot ${focus === n ? 'on' : ''}`} style={{ left: `${it.focus[0] * 100}%`, top: `${it.focus[1] * 100}%` }}
                  aria-label={`Zoom to ${it.name}`} onClick={(e) => { e.stopPropagation(); setFocus(focus === n ? null : n) }}><b>{n + 1}</b><span>{it.name}</span></button>
              ))}
            </div>
          ))}
        </div>

        <div className="word word--front" aria-hidden="true">{wordSet(true)}</div>
        <div className="lens" ref={lens} aria-hidden="true"><img src={media(`look-${look.id}.webp`)} alt="" /></div>

        {/* Figma hero */}
        <header className="hero__comp" inert={line}>
          <nav className="nav" aria-label="Main">
            {NAV.map(([n, go], i) => <button key={n} className={i ? '' : 'on'} onClick={go}>{n}</button>)}
          </nav>
          <img className="hero__logo" src={media('logo.svg')} alt="Trendora" />
          <Btn className="hero__sign" onClick={() => scrollToId('footer')}>Sign Up</Btn>
          <p className="hero__sub">Discover the latest trends, timeless pieces, and exclusive fashion that speaks you.</p>
          <Btn className="hero__cta" onClick={() => goTo(0)}>View Collection</Btn>
          <div className="badge" aria-label={RING}>
            <svg viewBox="0 0 163 163" aria-hidden="true">
              <path id="ring" d="M48.8 141.5 A68.3 68.3 0 1 0 47.6 140.8" fill="none" />
              <text><textPath href="#ring" textLength="424">{RING}</textPath></text>
            </svg>
            <img src={media('star.svg')} alt="" />
          </div>
          <img className="hero__ast" src={media('asterisk.svg')} alt="" />
          <button className="thumb" aria-label="Play the line" data-cursor="Play the line" onClick={() => { goTo(0); setTimeout(() => setAuto(true), 900) }}>
            <img src={media('photo-thumb.webp')} alt="" /><i /><img className="thumb__play" src={media('play-small.svg')} alt="" />
          </button>
        </header>

        {/* The Line */}
        <div className="ui" inert={!line}>
          <p className="label ui__label">The Line</p>
          <p className="ui__hint">Scroll, drag or tap a model. Every look is shoppable.</p>
          <div className="toggle" role="group" aria-label="View">
            <button aria-pressed={!lineup} onClick={() => setLineup(false)}>Line</button>
            <button aria-pressed={lineup} onClick={() => { setOpen(false); setLineup(true) }}>Line-up</button>
          </div>
          <div className="ui__look">
            <div className="roll" aria-hidden="true"><span>0</span><span className="roll__w"><span style={{ translate: `0 ${(-100 / COUNT) * LOOKS.indexOf(shown)}%` }}>{LOOKS.map((l, i) => <i key={l.id}>{i + 1}</i>)}</span></span></div>
            <h2 className="ui__name" key={shown.id}>{shown.name}</h2>
            <Btn className="ui__shop" onClick={() => { setLineup(false); setOpen(!open) }}>{open ? 'Back to the line' : 'Shop the look'}</Btn>
          </div>
          <div className="dots">
            <button className="dots__a" aria-label="Previous look" disabled={!active} onClick={() => goTo(active - 1)}>←</button>
            {LOOKS.map((l, i) => (
              <button key={l.id} className={`dot ${i === active ? 'on' : ''}`} aria-label={`Look ${i + 1}, ${l.name}`} aria-current={i === active} onClick={() => { setLineup(false); goTo(i) }}>
                <img src={media(`look-${l.id}-blur.webp`)} alt="" />
              </button>
            ))}
            <button className="dots__a" aria-label="Next look" disabled={active === COUNT - 1} onClick={() => goTo(active + 1)}>→</button>
          </div>
        </div>
        <LookPanel look={look} open={open} focus={focus} onFocus={setFocus} onClose={() => setOpen(false)} total={money(look.items.reduce((a, b) => a + b.price, 0))} />
      </div>
    </section>
  )
}

// Every word is scaled to span the page the way TRENDORA does in the design.
const cache = new Map<string, number>()
function fitWord(w: string) {
  if (!cache.has(w)) {
    const c = document.createElement('canvas').getContext('2d')!
    c.font = "100px 'Bebas Neue'"
    const width = (s: string) => c.measureText(s).width - s.length * 2
    cache.set(w, Math.min(1.16, width('TRENDORA') / width(w)))
  }
  return cache.get(w)!
}
