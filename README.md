# Padel With Giviko (padelcoach.ge)

Static site in Georgian (`/`) and English (`/en`), built from JSON content.

- `content/` everything that changes: articles, programs, prices, events, testimonials, FAQs, texts
- `src/` page templates (`build.mjs`), styles and browser script
- `public/` images, icons and the editing panel (`/admin`, Sveltia CMS)

`npm install && npm run build` writes the site to `dist/`.

Prices: set `gel` in `content/pricing.json` and GEL becomes the main price. Until then the USD price is shown.
Never add invented prices or testimonials.
