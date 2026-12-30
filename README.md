# Padel With Giviko (padelcoach.ge)

Static site in Georgian (`/`) and English (`/en`), built from JSON content.

- `content/` everything that changes: articles, programs, prices, events, testimonials, FAQs, texts
- `src/` page templates (`build.mjs`), styles and browser script
- `src/journey/` the 3D court on the home page (`stage.js` the scene and camera, `main.js` controls, markers on the racket, when to draw); its texts are in `content/experience.json`, still frames for devices without 3D in `public/img/still/`
- `public/` images, icons and the editing panel (`/admin`, Sveltia CMS)

`npm install && npm run build` writes the site to `dist/`.

Prices: `content/pricing.json`, all in GEL (day and evening, 8-lesson packages, monthly groups). Every page reads them from there. On `/pricing` they feed the configurator and the table under it.
Never add invented prices or testimonials.
