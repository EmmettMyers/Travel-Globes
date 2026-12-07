# Emmett’s Travel Globes

Interactive map and catalog of my personal snow globe travel collection.

## Development

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start the Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build production assets into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint across `src/` and `scripts/`
- `npm run deploy` — Build and deploy to Firebase Hosting
- `npm run upload-globes -- <source-folder>` — Convert local photos to WebP + thumbnails and upload to Firebase Storage

## Adding a New Globe

1. Add the globe entry to `RAW_GLOBES` in `src/data/globes.ts` with a unique `id`, `name`, `subtitle`, `region`, `category`, `size`, `rarity`, and coordinates (`lat`, `lng`).
2. Put a photo named `<id>.heic` (or `.jpg`/`.png`/`.webp`) in a local folder and run:
   ```bash
   npm run upload-globes -- ~/path/to/photos --dry-run
   npm run upload-globes -- ~/path/to/photos
   ```
   Requires macOS `sips`, `webp` (`brew install webp`), and an authenticated `firebase` CLI session (`firebase login`).
3. Deploy with `npm run deploy`.
