import Lenis from 'lenis'

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x) }
/** Frame-rate independent ease toward a target; it never overshoots. */
export const chase = (v: number, to: number, rate: number, dt: number) => {
  const n = to + (v - to) * Math.exp(-rate * dt)
  return Math.abs(to - n) < 0.0004 ? to : n
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Wheel and keyboard scrolling with inertia. It moves the real scroll position, so sticky, anchors and touch keep working. */
const lenis = new Lenis({ lerp: 0.085, autoRaf: true, smoothKeyboard: true, allowNestedScroll: true, anchors: true, respectReducedMotion: true })
const glide = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2)

/** Glides to a position. Longer trips take longer, up to 2.4 s. */
export const scrollToY = (y: number) =>
  lenis.scrollTo(y, reduced() ? { immediate: true } : { duration: clamp(0.8 + Math.abs(y - scrollY) / innerHeight * 0.22, 0.8, 2.4), easing: glide })
export const jumpToY = (y: number) => lenis.scrollTo(y, { immediate: true })
export const scrollToId = (id: string) => {
  const el = document.getElementById(id)
  if (el) scrollToY(el.getBoundingClientRect().top + scrollY)
}

/** Sets data-in (not a class: React rewrites className) on every [data-rv] once it enters, and drifts every [data-plx] with the scroll. */
export function startPageMotion() {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting || e.boundingClientRect.top < 0) { (e.target as HTMLElement).dataset.in = ''; io.unobserve(e.target) }
  }), { rootMargin: '0px 0px -10% 0px' })
  document.querySelectorAll('[data-rv]').forEach((el) => io.observe(el))

  const calm = reduced()
  const layers = calm ? [] : [...document.querySelectorAll<HTMLElement>('[data-plx]')].map((el) => ({ el, box: el.parentElement!, amount: Number(el.dataset.plx), x: el.dataset.axis === 'x' }))
  const hero = document.querySelector<HTMLElement>('.hero')!, pin = document.querySelector<HTMLElement>('.hero__pin')!
  // Runs in the same frame as the scroll itself, so nothing trails the page by a frame. Reads first, then writes.
  const run = () => {
    const vh = innerHeight, left = hero.getBoundingClientRect().bottom
    const rects = layers.map((l) => l.box.getBoundingClientRect())
    // The hero leaves slower than the page, so the next section slides up over it.
    pin.style.translate = calm || left >= vh || left <= 0 ? '' : `0 ${((vh - left) * 0.35).toFixed(1)}px`
    layers.forEach(({ el, amount, x }, i) => {
      const r = rects[i]
      if (r.bottom < -200 || r.top > vh + 200) return
      const k = (clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1) * amount).toFixed(2)
      el.style.translate = x ? `${k}px 0` : `0 ${k}px`
    })
  }
  const off = lenis.on('scroll', run)
  addEventListener('resize', run)
  run()
  return () => { io.disconnect(); off(); removeEventListener('resize', run) }
}
