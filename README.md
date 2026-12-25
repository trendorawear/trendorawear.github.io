# Trendora

Interactive fashion landing page. Vite, React and TypeScript.

Live at https://trendorawear.github.io/

```bash
npm install
npm run dev
```

Looks, items and prices are in `src/lib/looks.ts`. Every push to `main` builds the site and publishes it to GitHub Pages.

## The film

"Shop the film" plays a video made from the look photos. The product tags on top of it are live: they read names, prices and sizes from `src/lib/looks.ts`, so price changes need no new video.

Render it again after changing a photo, a backdrop colour, a big word, the order of the looks, or the camera work in `src/lib/film.ts`:

```bash
npm run film
```

This needs Google Chrome and ffmpeg. `DRAFT=some/folder npm run film` makes small, quick versions to check first.
