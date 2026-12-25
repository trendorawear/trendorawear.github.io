import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import './Film.css'
import { Rise } from '../lib/ui'
import { COUNT, LOOKS, media, money } from '../lib/looks'
import { CHAPTERS, chapterAt, DURATION, pins, WIDE_AT } from '../lib/film'
import { clamp, reduced } from '../lib/motion'
import { LookPanel } from './LookPanel'

const TALL = '(max-width: 900px), (max-aspect-ratio: 6/5)'
const stamp = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`

export function Film() {
  const [tall, setTall] = useState(() => matchMedia(TALL).matches)
  const [near, setNear] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [chapter, setChapter] = useState(0)
  const [item, setItem] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), tags = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null), bar = useRef<HTMLDivElement>(null)
  const aspect = tall ? 4 / 5 : 16 / 9
  /** wants: the visitor has not paused it. held: a tag is under the pointer or the panel is open. */
  const st = useRef({ wants: !reduced(), held: false, seen: false, scrub: false, goal: -1, aspect, t: 0 }).current
  st.aspect = aspect

  const sync = useCallback(() => {
    const v = video.current!
    if (st.wants && !st.held && st.seen && !st.scrub) v.play().catch(() => {})
    else v.pause()
  }, [st])

  /** Puts tags and timeline on the frame that is showing. */
  const paint = useCallback((t: number) => {
    st.t = t
    const now = chapterAt(t)
    setChapter(now)
    const els = [...tags.current!.children] as HTMLElement[], full = tags.current!.offsetWidth
    const wide = els.map((el) => (el.firstElementChild as HTMLElement).offsetWidth)
    pins(t, st.aspect).forEach((p, i) => {
      const el = els[i]
      if (!el || Number(el.dataset.chapter) !== now) return
      // Product tags hang beside their point; on a narrow screen they slide back inside the frame.
      const x = now === COUNT ? p.x * full : p.left ? Math.max(p.x * full, wide[i] + 8) : Math.min(p.x * full, full - wide[i] - 8)
      el.style.left = `${x}px`; el.style.top = `${p.y * 100}%`
      // Attributes, not classes: React rewrites className.
      el.toggleAttribute('data-on', p.on); el.toggleAttribute('data-left', p.left)
      el.inert = !p.on
    })
    bar.current!.style.setProperty('--at', String(t))
    range.current!.value = String(t)
    range.current!.setAttribute('aria-valuetext', `${stamp(t)}, ${CHAPTERS[now].name}`)
  }, [st])

  /** Seeks one at a time: while a seek runs, only the newest target is kept. */
  const seek = useCallback((t: number) => {
    const v = video.current!, to = clamp(t, 0, DURATION - 0.05)
    st.t = to
    if (!v.duration) { st.goal = to; return paint(to) }
    if (v.seeking) st.goal = to
    else { st.goal = -1; v.currentTime = to }
  }, [paint, st])

  useEffect(() => {
    const m = matchMedia(TALL), on = () => setTall(m.matches)
    m.addEventListener('change', on)
    const far = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); far.disconnect() } }, { rootMargin: '100% 0px' })
    const io = new IntersectionObserver(([e]) => { st.seen = e.isIntersecting; sync() }, { threshold: 0.35 })
    far.observe(root.current!); io.observe(video.current!)
    return () => { m.removeEventListener('change', on); far.disconnect(); io.disconnect() }
  }, [st, sync, tall])

  // Follow the frames actually shown; older browsers fall back to the clock.
  useEffect(() => {
    const v = video.current!
    let id = 0, off = false
    const frames = 'requestVideoFrameCallback' in v
    const tick = (_: number, info?: { mediaTime: number }) => { if (off) return; paint(info?.mediaTime ?? v.currentTime); next() }
    const next = () => { id = frames ? v.requestVideoFrameCallback(tick) : requestAnimationFrame(tick) }
    const seeked = () => { if (st.goal >= 0) seek(st.goal); else paint(v.currentTime) }
    const ready = () => { seek(st.t); sync() }
    next()
    v.addEventListener('seeked', seeked); v.addEventListener('loadedmetadata', ready)
    return () => {
      off = true
      if (frames) v.cancelVideoFrameCallback(id); else cancelAnimationFrame(id)
      v.removeEventListener('seeked', seeked); v.removeEventListener('loadedmetadata', ready)
    }
  }, [paint, seek, st, sync, tall])
  // React swaps the tags after the frame that changed the chapter, so place the new ones at once.
  useEffect(() => paint(st.t), [chapter, tall, open, paint, st])

  const toggle = () => { st.wants = !!video.current!.paused; sync() }
  const hold = (on: boolean) => { if (!open) { st.held = on; sync() } }
  const show = (n: number) => {
    st.held = true; sync()
    // An item outside this shot is looked up in the shot that shows the whole look.
    if (!pins(st.t, aspect)[n].on) seek(WIDE_AT[chapter])
    setItem(n)
  }
  const shop = (n: number) => { show(n); setOpen(true) }
  const close = useCallback(() => { setOpen(false); setItem(null); st.held = false; sync() }, [st, sync])
  const jump = (n: number) => { close(); st.wants = true; seek(CHAPTERS[n].at); sync() }

  // Drag sideways to scrub, tap to play or pause.
  const drag = useRef({ id: -1, x: 0, t: 0, moved: false }).current
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || (e.target as Element).closest('button, .panel')) return
    drag.id = e.pointerId; drag.x = e.clientX; drag.t = st.t; drag.moved = false
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    if (!drag.moved && Math.abs(dx) < 8) return
    if (!drag.moved) { drag.moved = true; st.scrub = true; e.currentTarget.setPointerCapture(e.pointerId); if (open) close(); sync() }
    seek(drag.t - (dx / e.currentTarget.clientWidth) * 8)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== drag.id) return
    drag.id = -1
    if (drag.moved) { st.scrub = false; sync() }
    else if (e.type === 'pointerup') { if (open) close(); else toggle() }
  }
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { e.stopPropagation(); close(); root.current!.querySelector<HTMLElement>('.film__play')!.focus() } }

  const line = chapter === COUNT, look = LOOKS[Math.min(chapter, COUNT - 1)]
  const total = useMemo(() => money(look.items.reduce((s, i) => s + i.price, 0)), [look])
  // The picture leans in on the chosen piece and moves clear of the panel.
  const pin = open && item !== null && !line ? pins(st.t, aspect)[item] : null
  // It may only show an edge where the panel covers it.
  const shift = (to: number, at: number, spare: number) => clamp(to - at, -0.3 * (1 - at) - spare, 0.3 * at) * 100
  const lean: CSSProperties = pin ? { transform: `translate(${shift(tall ? 0.5 : 0.33, pin.x, tall ? 0 : 0.33)}%, ${shift(tall ? 0.16 : 0.5, pin.y, tall ? 0.6 : 0)}%) scale(1.3)`, transformOrigin: `${pin.x * 100}% ${pin.y * 100}%` } : {}

  return (
    <section className={`film ${open ? 'is-open' : ''}`} id="film" ref={root} onKeyDown={keys}>
      <p className="num film__num">/04</p>
      <Rise className="film__title" text="SHOP THE FILM" />
      <p className="film__copy" data-rv>Pick a tag to see the price and sizes, or drag the picture to move through the film.</p>

      <div className="film__stage" data-cursor={open ? undefined : playing ? 'Pause' : 'Play'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="film__pic" style={lean}>
          <video ref={video} key={tall ? 'tall' : 'wide'} src={near ? media(`film-${tall ? 'tall' : 'wide'}.mp4`) : undefined} poster={media(`film-${tall ? 'tall' : 'wide'}.jpg`)}
            muted loop playsInline preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-label="Film of the seven looks" />
          <div className="film__tags" ref={tags} data-cursor="">
            {line
              ? LOOKS.map((l, i) => <button key={l.id} data-chapter={chapter} className="tag" aria-label={`Go to look ${i + 1}, ${l.name}`} onClick={() => jump(i)}><span className="ribbon">{l.name}</span></button>)
              : look.items.map((it, n) => (
                <button key={it.name} data-chapter={chapter} className={`tag ${open && item === n ? 'is-picked' : ''}`} aria-label={`${it.name}, ${money(it.price)}. See sizes`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && hold(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && hold(false)}
                  onFocus={(e) => e.target.matches(':focus-visible') && hold(true)} onBlur={() => hold(false)} onClick={() => shop(n)}>
                  <span className="ribbon">{it.name}<em>{money(it.price)}</em></span>
                </button>
              ))}
          </div>
        </div>
        <LookPanel look={look} open={open && !line} focus={item} onFocus={(n) => n !== null && show(n)} onClose={close} total={total} start={item} />
      </div>

      <div className="film__bar">
        <button className="film__play" onClick={() => { if (open) { close(); st.wants = true; sync() } else toggle() }}>{playing ? 'Pause' : 'Play'}</button>
        <div className="film__time" ref={bar}>
          {CHAPTERS.map((c, i) => (
            <span key={c.name} className={`chap ${i === chapter ? 'on' : ''}`} style={{ '--from': c.at, '--len': (CHAPTERS[i + 1]?.at ?? DURATION) - c.at } as CSSProperties}><i /><b>{c.name}</b></span>
          ))}
          <input ref={range} type="range" min={0} max={DURATION - 0.05} step={0.1} defaultValue={0} aria-label="Film timeline"
            onInput={(e) => { if (open) close(); seek(Number(e.currentTarget.value)) }}
            onPointerDown={() => { st.scrub = true; sync() }} onPointerUp={() => { st.scrub = false; sync() }} onPointerCancel={() => { st.scrub = false; sync() }} />
        </div>
      </div>
    </section>
  )
}
