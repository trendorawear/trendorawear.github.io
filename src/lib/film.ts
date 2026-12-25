/**
 * The camera work of the film. The renderer (film/) draws with it and the player uses the same
 * numbers to pin product tags on the clothes, so the two can never drift apart.
 * Unit: 1 = the height of the frame. Each look stands on its own backdrop, side by side.
 */
import { LOOKS, type Look } from './looks'

export const PANEL = 2.3
const SEG = 3.2
const LINE = LOOKS.length
export const LINE_AT = LINE * SEG
export const DURATION = LINE_AT + 3.8

/** Height of the figure and where its head starts, at zoom 1. */
const BODY: Record<string, [h: number, top: number]> = {
  hoodie: [1.02, 0.05], camo: [1.34, 0.05], track: [1.3, 0.06], fleece: [1.08, 0.05], leather: [1.3, 0.05], scarlet: [1.24, 0.05], puffer: [0.88, 0.08],
}
export const box = (l: Look) => { const [h, top] = BODY[l.id] ?? [1.1, 0.05]; return { h, top, w: (h * l.size[0]) / l.size[1] } }

type Ease = 'cut' | 'drift' | 'snap' | 'whip' | 'glide'
/** at (seconds into the look), target (item number or 'wide'), zoom, roll in degrees, ease, second backdrop colour */
type Shot = [at: number, on: number | 'wide', zoom: number, roll: number, ease: Ease, alt?: 1]
const SHOTS: Shot[][] = [
  // hoodie: open tight on the glasses, then pull out
  [[0, 1, 1.95, -3, 'cut', 1], [1.15, 1, 2.1, -1, 'drift', 1], [1.6, 'wide', 1, 0, 'snap'], [2.95, 'wide', 1.07, 0, 'drift']],
  // camo: land wide, snap to the tee, tilt down to the shorts
  [[0.2, 'wide', 1.02, 0, 'whip'], [1.15, 'wide', 1.07, 0, 'drift'], [1.45, 0, 1.6, 2, 'snap', 1], [1.95, 0, 1.66, 1.6, 'drift', 1], [2.95, 2, 1.6, 0, 'glide', 1]],
  // track: hard cut to the jacket, pull out to the echoes
  [[0, 0, 1.75, 2, 'cut'], [0.95, 0, 1.85, 0.6, 'drift'], [1.4, 'wide', 1, 0, 'snap', 1], [2.95, 'wide', 1.08, 0, 'drift', 1]],
  // fleece: land wide and lean in on the fabric
  [[0.2, 'wide', 1.02, 0, 'whip'], [1.3, 'wide', 1.06, 0, 'drift'], [1.65, 0, 1.62, -2, 'snap', 1], [2.95, 0, 1.74, -0.6, 'drift', 1]],
  // leather: tee, biker jacket, wide
  [[0, 1, 1.9, -2, 'cut', 1], [0.75, 1, 1.98, -1.2, 'drift', 1], [1.15, 0, 1.6, 0, 'snap', 1], [1.75, 0, 1.66, 0.6, 'drift', 1], [2.1, 'wide', 1, 0, 'snap'], [3.0, 'wide', 1.05, 0, 'drift']],
  // scarlet: one long tilt from the cap to the trousers, then wide
  [[0.2, 1, 1.85, 0, 'whip'], [0.65, 1, 1.88, 0, 'drift'], [1.75, 2, 1.5, 0, 'glide'], [2.1, 'wide', 1, 0, 'snap', 1], [3.0, 'wide', 1.05, 0, 'drift', 1]],
  // puffer: shoes first, then the coat, then wide
  [[0, 2, 1.95, 3, 'cut', 1], [0.8, 2, 2.05, 2, 'drift', 1], [1.2, 0, 1.6, 0, 'snap', 1], [1.75, 0, 1.66, 0, 'drift', 1], [2.1, 'wide', 1, 0, 'snap'], [3.2, 'wide', 1.06, 0, 'drift']],
]
/** The moment each look is best seen whole; picking a chapter or an item out of frame goes here. */
export const WIDE_AT = [1.9, 0.5, 1.7, 0.5, 2.3, 2.3, 2.3].map((s, i) => i * SEG + s)
export const CHAPTERS = [...LOOKS.map((l, i) => ({ at: i * SEG, name: l.name })), { at: LINE_AT, name: 'The Line' }]
export const chapterAt = (t: number) => Math.min(LINE, Math.max(0, Math.floor(t / SEG)))

/** Line-up order and spacing. */
const GAP = 0.235
const ORDER = LOOKS.map((_, i) => i)
export const lineX = (i: number) => (ORDER.indexOf(i) - (LOOKS.length - 1) / 2) * GAP
export const LINE_SCALE = 0.7

const ease: Record<Ease, (k: number) => number> = {
  cut: () => 1,
  drift: (k) => k,
  snap: (k) => 1 - (1 - k) ** 5,
  whip: (k) => (k < 0.5 ? 16 * k ** 5 : 1 - (2 - 2 * k) ** 5 / 2),
  glide: (k) => k * k * (3 - 2 * k),
}
type Key = { t: number; x: number; y: number; z: number; r: number; e: Ease; alt: boolean }

function build(aspect: number): Key[] {
  const tall = aspect < 1
  const keys = SHOTS.flatMap((shots, i) => shots.map(([at, on, zoom, r, e, alt]): Key => {
    const l = LOOKS[i], b = box(l), cx = i * PANEL
    const z = on === 'wide' ? zoom : tall ? zoom * 0.88 : zoom
    const half = 0.5 / z
    const p = on === 'wide' ? { x: cx, y: 0.5 } : { x: cx + (l.items[on].focus[0] - 0.5) * b.w * 0.8, y: b.top + l.items[on].focus[1] * b.h }
    // Never look below the crop of the photo, nor far above the head.
    return { t: i * SEG + at, x: p.x, y: Math.max(half - 0.04, Math.min(Math.max(1, Math.min(b.top + b.h, 1.4)) - half, p.y)), z, r, e, alt: !!alt }
  }))
  const cx = LINE * PANEL, end = LINE_AT
  if (tall) keys.push({ t: end, x: cx - 0.46, y: 0.5, z: 1, r: 0, e: 'cut', alt: false }, { t: end + 3.8, x: cx + 0.46, y: 0.5, z: 1, r: 0, e: 'glide', alt: false })
  else keys.push({ t: end, x: cx, y: 0.6, z: 1.22, r: 0, e: 'cut', alt: false }, { t: end + 1.1, x: cx, y: 0.5, z: 1.03, r: 0, e: 'snap', alt: false }, { t: end + 3.8, x: cx, y: 0.5, z: 1, r: 0, e: 'drift', alt: false })
  return keys
}
const cache = new Map<boolean, Key[]>()
const keysFor = (aspect: number) => { const k = aspect < 1; if (!cache.has(k)) cache.set(k, build(aspect)); return cache.get(k)! }

export type Camera = { x: number; y: number; z: number; r: number; alt: boolean }
export function camera(t: number, aspect: number): Camera {
  const ks = keysFor(aspect)
  let n = 0
  while (n < ks.length - 1 && ks[n + 1].t <= t) n++
  const a = ks[n], b = ks[n + 1]
  if (!b || b.e === 'cut') return a
  const k = (t - a.t) / (b.t - a.t), v = ease[b.e](k), mix = (p: number, q: number) => p + (q - p) * v
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), r: mix(a.r, b.r), alt: v > 0.35 ? b.alt : a.alt }
}

/** World point to a fraction of the frame. */
export function toFrame(x: number, y: number, c: Camera, aspect: number) {
  const a = (c.r * Math.PI) / 180, dx = (x - c.x) * c.z, dy = (y - c.y) * c.z
  return { x: 0.5 + (dx * Math.cos(a) - dy * Math.sin(a)) / aspect, y: 0.5 + dx * Math.sin(a) + dy * Math.cos(a) }
}

export type Pin = { x: number; y: number; on: boolean; left: boolean }
const HIDE = { x: 0, y: 0, on: false, left: false }
/** Where every product tag sits at time t. Tags wait while the camera moves fast. */
export function pins(t: number, aspect: number): Pin[] {
  const i = chapterAt(t), c = camera(t, aspect), n = camera(t + 0.04, aspect)
  const calm = Math.hypot(n.x - c.x, n.y - c.y) + Math.abs(n.z - c.z) < 0.03
  if (i === LINE) {
    return LOOKS.map((_, k) => {
      const p = toFrame(LINE * PANEL + lineX(k), k % 2 ? 0.9 : 0.8, c, aspect)
      return { ...p, left: false, on: t > LINE_AT + 0.9 && Math.abs(p.x - 0.5) < (aspect < 1 ? 0.33 : 0.46) }
    })
  }
  const l = LOOKS[i], b = box(l)
  // During a whip pan the camera is still on the neighbour.
  if (Math.abs(c.x - i * PANEL) > 0.5) return l.items.map(() => HIDE)
  return l.items.map(({ focus: [fx, fy] }) => {
    const p = toFrame(i * PANEL + (fx - 0.5) * b.w + (fx < 0.5 ? -0.07 : 0.07), b.top + fy * b.h, c, aspect)
    return { x: p.x, y: Math.min(0.93, Math.max(0.07, p.y)), left: fx < 0.5, on: calm && p.x > 0.04 && p.x < 0.96 && p.y > 0 && p.y < (c.z < 1.15 ? 1.2 : 1.05) }
  })
}
