# Padel With Giviko (padelcoach.ge)

Static site in Georgian (`/`) and English (`/en`), built from JSON content.

- `content/` everything that changes: articles, programs, prices, events, testimonials, FAQs, texts
- `src/` page templates (`build.mjs`), styles and browser script
- `src/journey/` the 3D court on the home page (`stage.js` the scene and camera, `main.js` controls, markers on the racket, when to draw); its texts are in `content/experience.json`, still frames for devices without 3D in `public/img/still/`
- `public/` images, icons and the editing panel (`/admin`, Sveltia CMS)
- Type (2026-12-31, "premium sport"): four families declared at the top of `src/style.css`, each joining a Latin and a Georgian font. `--hd` big headings (Archivo Black + FiraGO 800/900), `--sb` small headings and buttons (Manrope + FiraGO 600-800), `--bd` text (Manrope + Noto Sans Georgian), `--nm` prices and numbers (Barlow Condensed 800). Sizes are only the `--t-*` tokens, line heights `--l-*`. Every weight needs its own `@font-face` with the same declared weight for both scripts, otherwise Chrome drops the Georgian half to a system font. ₾ comes from `lari*.woff2`
- `lbl(n, text)` in `src/build.mjs` writes the small "01 / COACHING" labels, `dot(h)` the coloured full stop of main headings; on the home page the scrolling ball lands as the full stop of the community heading
- Font files are our own, in `public/fonts` (Open Font License), cut down to the letters the site uses. The widths used to fit the hero lines are in `src/font-widths.json`
- A photo in `public/img/ph` may have smaller copies next to it (`name-480.webp`, `-700`, `-1000`, `-1200`); the build offers whichever exist to the browser

`npm install && npm run build` writes the site to `dist/`.

Prices: `content/pricing.json`, all in GEL (day and evening, 8-lesson packages, monthly groups). Every page reads them from there. On `/pricing` they feed the configurator and the table under it.
Never add invented prices or testimonials.

## Booking page (`/booking`, `/en/booking`)

Three steps: training (the finder, see "From a training card to booking"), package, WhatsApp. `src/booking.js` runs it and loads only there. Prices are never written in the page: `deals` in `src/build.mjs` makes every combination from `content/pricing.json`, and the price page, the training windows and booking all read it. The choice lives in the address (`program, what, players, time, group, days, step`), so a link can open any price directly, for example `/booking?what=pack&players=2&time=evening`. The pair price is the total for both; monthly prices are per person or per child. Card photos: `photo_wide` in `content/programs.json`.

The About page grid reads `content/about.json`. Journey, flag football and the intro video appear only once those fields are filled in.

Three sections of the home page (Meet your coach, Your first session, Community) open with a shot, `src/shot.js`: the court line `.ctl` draws itself, a ball flies off it and lands as the full stop of the heading. It plays once and is removed. Nothing follows the scroll.

### Free hours

- `/api/free` (`api/free.js`, a Vercel function; logic in `lib/free.mjs`) asks the club's system, Book&Go, for the coach's working hours and booked sessions and answers with hours only: `{ ok, days: { "2027-01-04": { free, taken } } }` for 28 days, Asia/Tbilisi. Names and types of sessions never leave the server.
- The coach key is the environment variable `BOOKANDGO_KEY` in the Vercel project. Never put it in this public repository. After adding or changing it, deploy again.
- Group hours are always taken: `content/calendar.json`.
- No key, an error, or working hours that can't be read: `{ ok: false }`, and the page keeps the old question about preferred days. There are no made-up hours.
- The page (`src/calendar.js`) asks when step 2 opens, again on step 3 and once more right before WhatsApp opens. An hour taken meanwhile brings the visitor back to choose another. Nothing is booked by the page: the coach confirms. The club's API has no court availability, so the text says the court is still to be checked.

## Your first 60 minutes

`content/first60.json` holds the five parts of the first session (minutes, texts, photo, optional 5-8 s video). `src/first60.js` moves the ring, the ball, the photos, the words and the time labels in one frame. The story (five parts, 7 s each) runs only after a press of the one round button, pauses when you leave the section and stops when a part is chosen by hand.

Real films: put a muted MP4 of 7-8 s in a part's `video` field (or in /admin). The film lies over the photo and appears only once it plays; the photo stays as its cover and as the fallback, also for visitors who prefer less motion.

## Where would you play?

Fourth tab of the Padel Lab. Words and points: `content/challenge.json`. Where players stand and how the ball flies: `src/challenge/plays.js` (same ids). `main.js` runs the game, the 3D court (`src/journey/stage.js`) or the light canvas (`flat.js`) draws it. Nothing of it loads before the tab is opened. The result stays in the visitor's browser. A link ending in `#play` opens the tab.

The same court also works without points ("court simulator": any situation, every decision). Each situation in `content/challenge.json` lists the skills it tests and its main principle. The result names a strength and a skill to improve only when at least two situations tested it, as a count, never a percentage. "I want to work on this" carries the skill to booking as a goal (`goal` in `src/find.js`): a removable note and one line in the WhatsApp text, never a change of training or price. Reading an article from the challenge and coming back continues from the same place.

## Motion

`src/depth.js` card layers, `src/micro.js` small interactions, page transitions: `REVEAL` in `src/build.mjs` and the click handler in `src/app.js`. Everything is off with "reduce motion".

## Brand shapes

- `src/cards.js` draws every card outline. `.bc` = card with a hollow bottom-right corner for the round `.bc-go`; own corners in `data-cut="top left,top right,bottom left"` (plus is round, minus is cut straight), phones in `data-cut-s`. `data-frame` gives the same corners to a photo without a button.
- Layers inside a card: `.bc-s` clipped background, `.bc-c` cut-outs that may stand out of the top (`--pop`), `.bc-b` words.
- `sign()` in `src/build.mjs` is the signature button. Only for the few main steps; everything else uses `btn()` or `more()`.
- Article covers: `cover` (transparent cut-out) and `cover_mark_ka/en` (big sign) in the article, both optional: without them the article photo and the number in the title are used. Activities have `cover` and `mark`.
- Cut-outs are in `public/img/cover`, 3D objects in `public/img/obj`; `-s.webp` is the half size for phones.

## Phones
- Styles sit in the "phones" block near the end of `src/style.css`; nothing there applies above 1100px.
- `.sb` is the floating bar (WhatsApp + booking). `src/app.js` shows it once the first booking button has left the screen and hides it near other booking buttons, the footer, dialogs and the open menu. Booking, pricing and contact pages do not have it, they carry their own buttons.
- `src/first60.js`: the photo and the clock follow the finger; arrows do the same for keyboard and screen readers.
- The 3D court loads when it is about half a screen away and stops drawing off screen or in a hidden tab.
- A training is described by one sentence (`short_*` in `content/programs.json`), its prices, what the price covers and the place. "What you get / who / how" were removed at Giviko's request.

## Booking, step 2
- Package cards: `pk()` in `src/build.mjs`, looks under "booking, step 2" in `src/style.css`. They use the outline of `src/cards.js` mirrored upwards, so the hollow corner holds the tick. `.pk-e` is the thin edge of an unchosen card.
- Every number comes from `content/pricing.json`; `minutes` and `per_week` of a monthly package are shown as small facts.

## Icons, box, questions
- `src/icons.mjs` is the site's own icon set (24 grid, 1.75 line, one unit = one metre on the court icon). `icon('court')` in `src/build.mjs`; unknown names fall back to Lucide, used only for arrows and plain signs.
- `incl()` draws "what the price covers"; `incl(1)` is the large one whose lines draw themselves once.
- Class `cut` (and `cut-l`) is the brand box in plain CSS: soft corners, one cut corner, a fine edge. Colours by `--fill` and `--edge`, size by `--cut`.
- Motion tokens: `--press --hov --sel --acc --rev`.
- `faq()` and `.fqs` in `src/app.js`: one answer open at a time, arrow keys move between questions, without scripts all answers are open.

## Buttons and shared pieces
Tokens are in `:root` at the top of `src/style.css`: corner sizes (`--b-r`, `--b-c`, `--rad`, `--cut`), icon strokes (`--ik` and its sizes), press scale `--sq`, and one clock for motion (`--press --hov --sel --acc --rev`).
- `sign()` in `src/build.mjs`: the signature button with a round arrow, for the few big steps.
- `go()`: the main action everywhere else, lime with an arrow in its own box. `go-l` is the larger one.
- `btn()`: small lime button; with `line` it is the outlined second choice.
- `.cut`: the box with one cut corner. `CLINES`: thin court lines for dark surfaces.

## From a training card to booking

The home page has one card (`finderCard()` in `src/build.mjs`, words and photo in `content/services.json`). It opens the training finder (`tview()`, `src/training.js`): who the training is for, how many players, packages, time and price on one screen. Nobody picks a training by name. The answers decide it, and the card at the top shows the one that fits (the four original cards lie on one another).

Under it stands the monthly group (`groupCard()`), a main service with its own card; it opens the finder with "join a group" chosen. Its price and facts come from `content/pricing.json`.

General booking links go to `/booking`, which opens the finder at once. On the home page and on `/booking` they open it in place. `src/find.js` decides: an address with a package (`what`) goes straight to the summary, one without it (`?program=pairs`) opens the finder on that training. Without JavaScript `/booking` shows its four cards. The finder's address can be shared: `/?training=pairs&what=pack&players=2&time=evening`, `/?training=group&what=month&group=group-4`. Keep old addresses working.

There is one calculator. `calc()` draws it and `src/calc.js` runs it, on `/pricing` and in the view. All prices come from `deals`, never from the page. In the view the form has `data-t` (the training). It opens on the card's own number of players, and the visitor can pick any number from 1 to 4: 1 is individual, 2 is pairs, 3 and 4 are the group training, and the card at the top, the address, the booking page and the WhatsApp text follow. Joining the monthly group is a fifth answer to the same question (`join()`, `who=join` in the form, still `what=month` in the address), so it cannot be mixed up with a group of your own. The children's academy has its own two groups instead; the button goes to `/booking?program=…`, which opens on its last step with everything filled in. On `/pricing` the button opens WhatsApp as before.

The single lesson and the 8-lesson package show their own prices before they are chosen (`whats()` and `offers()`). The saving is `single × pack_lessons − pack` and the percent is that over the single price, both worked out in `deals`; if the package saves nothing, the badge and the strip are not shown. Monthly groups and the academy have no such comparison.

The bar with the price (`.c-bar`, `src/calc.js`) shows while the main booking button is off screen and leaves once all of it is visible. It returns only when half of the button is gone, so it does not flicker.

Sharing is `src/share.js`: the phone's own share sheet, or a box with "copy the link" and WhatsApp. The message is made from the price entry on screen and the link is the calculator's address on the home page of the same language.

Never put a class on `<html>` that is also a component: `html.sb` once matched the phone bar `.sb{display:none}` and the whole page went blank on computers with a permanent scrollbar. Headless browsers hide scrollbars, so test with `ignoreDefaultArgs: ['--hide-scrollbars']`.

## Prices, links and what is remembered

- `findUrl(key)` in `src/build.mjs` turns a price key (`pack-2-day`, `month-group-4`) into a link to the finder. Use it, or `bookUrl`, for every price on the site, so the people, the package and the hours always arrive with the link.
- The order of the questions is fixed: who, how many, day or evening, then the packages with their prices, because the prices depend on the first answers. On `/pricing` the two questions above the packages rest while a monthly group is chosen; pressing one of them goes back to private training.
- With the monthly group chosen the finder shows `groupView()` instead of the questions. It opens only from links that name the group.
- The last private choice is kept for the visit in `sessionStorage` (`keepChoice`, `kept` in `src/find.js`). An address always wins. A monthly group or the academy is never brought back from memory. Nothing personal is stored.
- For the next visit the same choice (what, how many, when) is kept for 30 days in `localStorage` under `last` (`lately`, `forget`). It only feeds the quiet "continue your choice" line under the home cards (`.cont`, `src/training.js`); nothing opens by itself. The first answers and a monthly group are not kept.
- `versus()` compares a group of your own with the monthly group. It is shown only while somebody looks at groups, and every price there says whether it is for the whole group or one person, one lesson or a month.

## The training pass

`src/pass/main.js` draws the chosen training as a 1080 × 1350 picture on a canvas. It is a separate file, fetched on the first press of "save as image" or "share" on the last booking step, so it costs nothing before that. Every word and price on it is read from the summary on the page (`src/booking.js`, `pass()`), and the site's own address is at the bottom. It always says that the training awaits confirmation, and it never holds anything about the visitor.

On an iPhone "save" opens the share sheet, which has "Save image"; elsewhere the picture is downloaded. Where a browser cannot send pictures, "share" sends or copies the link.

## Sections that wait for real content

- Player stories: `stories()` shows nothing while `content/testimonials.json` is empty. To look at it locally: `STORIES=/path/test.json npm run build`. Each story can have a type (first lesson, one month, eight lessons, video, then and now), the number of lessons and a comparison of two photos or two films, which shows only when both files are there. Never commit made-up stories.
- "My way" on the About page: `timeline` in `content/about.json`, hidden while empty.

## Trainings, prices, community, contact

- `/coaching`: five panels (`SHOW`), each with its prices as links.
- `/pricing`: calculator first, then the packages, then the full list (`.all`). The list is closed on phones and shows cards instead of a table.
- `/community`: six cards (`.am`, `content/activities.json`). A card and its interest in the form are one choice (`src/app.js`).
- `/contact`: WhatsApp, phone, Instagram, place, then the same two training cards as at home.

## Header, bar and timing

- The header turns only after a clear move (24 px down, 10 px up). When it gets lower, a margin gives the height back, so the page under it does not move. Keep the two in step.
- Timings are the variables `--press --hov --sel --acc --rev` and `--ease` at the top of `src/style.css`. No bouncing curves.

## Home page, hero photo

Order: hero, two training cards and the line for parents, first lesson, Giviko, student stories (only real ones), Padel Lab, community, Padel Hub, place, last call. Words of the cards: `content/services.json`; prices come from `content/pricing.json`.
To change the hero photo fill in `hero_photo` in `content/site.json` (or in /admin). It replaces every built-in file at once: computer, tablet, phone, AVIF and WebP, the preload. `hero_photo_tablet` and `hero_photo_phone` are for a different crop, `hero_focus` and `hero_focus_phone` say which part stays in view, `share_photo` is the picture of a shared link. Files named `photo-780.webp`, `photo-1280.webp`, `photo-1920.webp` next to `photo.webp` are used as sizes when they exist.
