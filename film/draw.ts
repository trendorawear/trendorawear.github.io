/** Draws the film frame by frame and hands each frame to film/render.mjs. */
import { LOOKS } from '../src/lib/looks'
import { box, camera, chapterAt, DURATION, LINE_AT, LINE_SCALE, lineX, PANEL, type Camera } from '../src/lib/film'

const q = new URLSearchParams(location.search)
const W = Number(q.get('w') ?? 1920), H = Number(q.get('h') ?? 1080), FPS = Number(q.get('fps') ?? 30), ASPECT = W / H
const ALT: Record<string, string> = { hoodie: '#2aa88b', camo: '#fb8e00', track: '#2aa88b', fleece: '#fb8e00', leather: '#141414', scarlet: '#fb8e00', puffer: '#f2542d' }
const canvas = document.querySelector('canvas')!
canvas.width = W; canvas.height = H
const out = canvas.getContext('2d', { willReadFrequently: true })!
const layer = () => { const c = new OffscreenCanvas(W, H); return c.getContext('2d')! }
const g = layer()

const load = async (src: string) => { const im = new Image(); im.src = src; await im.decode(); return createImageBitmap(im) }
await document.fonts.load('100px "Bebas Neue"')
const photos = await Promise.all(LOOKS.map((l) => load(`/media/look-${l.id}.webp`)))
/** A flat silhouette of a figure, optionally soft: used for shadows and the echoes. */
const shape = (im: ImageBitmap, color: string, blur = 0) => {
  const pad = blur * 3, c = new OffscreenCanvas(im.width + pad * 2, im.height + pad * 2), x = c.getContext('2d')!
  if (blur) x.filter = `blur(${blur}px)`
  x.drawImage(im, pad, pad); x.filter = 'none'
  x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height)
  return { c, pad }
}
const shadows = photos.map((im) => shape(im, '#000', Math.round(im.height * 0.022)))
/** The echoes are flat paper shapes: enlarged and re-cut, so their edge stays clean in full HD. */
const paper = (im: ImageBitmap, color: string) => {
  const k = 3, c = new OffscreenCanvas(im.width * k, im.height * k), x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.filter = 'blur(9px)'; x.drawImage(im, 0, 0, c.width, c.height); x.filter = 'none'
  const d = x.getImageData(0, 0, c.width, c.height)
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.min(255, Math.max(0, (d.data[i] - 128) * 6 + 128))
  x.putImageData(d, 0, 0)
  x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height)
  return c
}
const echoes = LOOKS.map((l, i) => (l.id === 'track' ? ['#fb8e00', '#ffffff', '#d3202f'].map((c) => paper(photos[i], c)) : []))

const noise = await (async () => {
  const c = new OffscreenCanvas(512, 512), x = c.getContext('2d')!, d = x.createImageData(512, 512)
  let s = 7
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
  x.putImageData(d, 0, 0)
  return c
})()

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const settle = (k: number) => 1 - (1 - clamp(k)) ** 4

/** The word behind the figure. It sits further back, so it moves and grows less than the figure and goes soft in close-ups. */
function word(text: string, color: string, cx: number, c: Camera, t: number) {
  const z = c.z ** 0.6, s = H * z, tall = ASPECT < 1
  g.save()
  g.translate(W / 2 + (cx - c.x) * s * 0.72 , H / 2 + (0.5 - c.y) * s * 0.6)
  const soft = clamp((c.z - 1.12) / 0.6)
  if (soft > 0.02) g.filter = `blur(${(soft * H * 0.012).toFixed(1)}px)`
  g.fillStyle = g.strokeStyle = color
  g.textBaseline = 'alphabetic'; g.textAlign = 'center'
  g.font = '100px "Bebas Neue"'
  const fit = (100 * ASPECT * H * (tall ? 1.3 : 0.9)) / g.measureText(text).width
  const size = Math.min(fit, H * 0.72) * z
  g.font = `${size}px "Bebas Neue"`
  const cap = size * 0.7, slide = (t % 3.2 - 1.6) * H * 0.035
  if (tall) {
    // The narrow frame stacks the word and lets the rows pass each other.
    const step = cap * 1.12
    for (let r = -2; r <= 2; r++) g.fillText(text, slide * (r % 2 ? -1.4 : 1.4), r * step + cap / 2)
  } else g.fillText(text, slide, cap / 2 - H * 0.02 * z)
  g.restore()
}

function scene(t: number) {
  const c = camera(t, ASPECT), S = c.z * H, now = chapterAt(t)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.save()
  g.translate(W / 2, H / 2); g.rotate((c.r * Math.PI) / 180); g.translate(-W / 2, -H / 2)
  const X = (x: number) => W / 2 + (x - c.x) * S, Y = (y: number) => H / 2 + (y - c.y) * S
  const figure = (i: number, x: number, top: number, h: number, w: number, a = 1) => {
    const sh = shadows[i], k = (h * S) / photos[i].height
    g.globalAlpha = 0.26 * a
    g.drawImage(sh.c, X(x - w / 2 + 0.05) - sh.pad * k, Y(top + 0.03) - sh.pad * k, sh.c.width * k, sh.c.height * k)
    g.globalAlpha = a
    g.drawImage(photos[i], X(x - w / 2), Y(top), w * S, h * S)
    g.globalAlpha = 1
  }
  const drop = (cx: number, color: string) => {
    g.fillStyle = color
    g.fillRect(X(cx - PANEL / 2) - 1, -H, PANEL * S + 2, H * 3)
    const light = g.createRadialGradient(X(cx - 0.25), Y(0.3), 0, X(cx - 0.25), Y(0.3), 1.3 * S)
    light.addColorStop(0, 'rgba(255,255,255,.28)'); light.addColorStop(0.55, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(0,0,0,.14)')
    g.fillStyle = light
    g.fillRect(X(cx - PANEL / 2) - 1, -H, PANEL * S + 2, H * 3)
  }
  if (t >= LINE_AT) {
    const cx = LOOKS.length * PANEL, s = t - LINE_AT
    drop(cx, '#ffffff')
    word('TRENDORA', '#2aa88b', cx, { ...c, y: c.y + 0.32 }, LINE_AT + s * 0.6)
    const order = LOOKS.map((_, i) => i).sort((a, b) => Math.abs(lineX(b)) - Math.abs(lineX(a)))
    for (const i of order) {
      const b = box(LOOKS[i]), h = b.h * LINE_SCALE * (LOOKS[i].id === 'puffer' ? 0.92 : 1), w = (h * b.w) / b.h
      const rise = (1 - settle((s - 0.06 * i) / 0.8)) * 0.9
      figure(i, cx + lineX(i), Math.max(1.0 - h, 0.24) + rise, h, w)
    }
  } else for (const i of [now - 1, now, now + 1]) {
    const l = LOOKS[i], cx = i * PANEL
    if (!l || Math.abs(cx - c.x) - PANEL / 2 > ASPECT / c.z / 2 + 0.1) continue
    const flip = c.alt && i === now, b = box(l)
    g.save()
    g.beginPath(); g.rect(X(cx - PANEL / 2) - 1, -H, PANEL * S + 2, H * 3); g.clip()
    drop(cx, flip ? ALT[l.id] : l.bg)
    word(l.word, flip ? '#ffffff' : l.ink, cx, c, t)
    if (flip) echoes[i].forEach((e, n) => {
      const far = (echoes[i].length - n) * 0.2 * settle((t - i * 3.2 - 1.05) / 1.1)
      for (const side of [-1, 1]) g.drawImage(e, X(cx + side * far - b.w / 2), Y(b.top), b.w * S, b.h * S)
    })
    figure(i, cx, b.top, b.h, b.w)
    g.restore()
  }
  g.restore()
}

/** One exposed frame: fast camera moves are averaged over the time the shutter is open. */
function expose(t: number, n: number) {
  const a = camera(t, ASPECT), b = camera(t + 0.6 / FPS, ASPECT)
  const move = (Math.hypot(a.x - b.x, a.y - b.y) * a.z + Math.abs(a.z - b.z) * 0.6) * H
  const jump = chapterAt(t) !== chapterAt(t + 0.6 / FPS) && Math.abs(a.x - b.x) > 1
  const steps = jump || move < 3 ? 1 : Math.min(40, Math.ceil(move / 5))
  for (let s = 0; s < steps; s++) {
    scene(t + (s / steps) * (0.6 / FPS))
    out.globalAlpha = 1 / (s + 1)
    out.drawImage(g.canvas, 0, 0)
  }
  out.globalAlpha = 0.015
  out.globalCompositeOperation = 'overlay'
  const ox = (n * 197) % 512, oy = (n * 331) % 512
  for (let x = -ox; x < W; x += 512) for (let y = -oy; y < H; y += 512) out.drawImage(noise, x, y)
  out.globalCompositeOperation = 'source-over'
  out.globalAlpha = 1
}

const at = q.get('t')
if (at) expose(Number(at), 0) // preview one moment: /film/?t=4.2
else {
  const total = Math.round(DURATION * FPS)
  for (let n = 0; n < total; n++) {
    expose(n / FPS, n)
    await fetch(`/__frame?n=${n}&total=${total}`, { method: 'POST', body: out.getImageData(0, 0, W, H).data })
  }
  await fetch('/__done', { method: 'POST' })
}
document.title = 'ready'
export {}
