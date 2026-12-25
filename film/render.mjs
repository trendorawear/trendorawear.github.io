/**
 * Renders the shop film from the photos in public/media.
 *   npm run film            both films and their posters
 *   npm run film -- wide    one of them
 * Needs ffmpeg and Google Chrome (or CHROME=/path/to/chrome).
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createServer } from 'vite'

const CUTS = { wide: [1920, 1080, 27], tall: [864, 1080, 27] }
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
// DRAFT=folder writes quick third-size, 10 fps versions there and leaves public/media alone.
const draft = process.env.DRAFT, FPS = draft ? 10 : 30
const out = (name, ext) => join(draft ?? 'public/media', `film-${name}.${ext}`)
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CUTS)
const run = (cmd, args) => new Promise((ok, no) => spawn(cmd, args, { stdio: ['ignore', 'inherit', 'inherit'] }).on('exit', (c) => (c ? no(new Error(`${cmd} exited with ${c}`)) : ok())))

async function cut(name) {
  const [w, h, crf] = CUTS[name].map((v, i) => (draft && i < 2 ? v / 3 : v)), file = out(name, 'mp4')
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    // A key frame every half second keeps scrubbing light.
    '-g', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] })
  const encoded = once(enc, 'exit')
  let finish
  const drawn = new Promise((r) => { finish = r })
  const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false, watch: null }, plugins: [{
    name: 'film-frames',
    configureServer: (s) => void s.middlewares.use((req, res, next) => {
      if (req.url === '/__done') { res.end(); return finish() }
      if (!req.url?.startsWith('/__frame')) return next()
      const parts = []
      req.on('data', (d) => parts.push(d)).on('end', async () => {
        if (!enc.stdin.write(Buffer.concat(parts))) await once(enc.stdin, 'drain')
        const [n, total] = req.url.match(/\d+/g).map(Number)
        if (n % 90 === 0) console.log(`${name}: ${n}/${total}`)
        res.end()
      })
    }),
  }] })
  await server.listen()
  const profile = mkdtempSync(join(tmpdir(), 'film-'))
  const browser = spawn(chrome, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--force-color-profile=srgb', '--disable-background-timer-throttling',
    `http://localhost:${server.httpServer.address().port}/film/?w=${w}&h=${h}&fps=${FPS}`], { stdio: 'ignore' })
  process.on('exit', () => browser.kill())
  await Promise.race([drawn, once(browser, 'exit').then(() => { throw new Error('Chrome closed early') }), encoded.then(() => { throw new Error('ffmpeg stopped early') })])
  enc.stdin.end()
  const [code] = await encoded
  const closed = once(browser, 'exit'); browser.kill(); await closed
  await server.close()
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  if (code) throw new Error(`ffmpeg exited with ${code}`)
  await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-frames:v', '1', '-q:v', '3', out(name, 'jpg')])
  console.log(`${file} done`)
}
await Promise.all(names.map(cut))
process.exit(0)
