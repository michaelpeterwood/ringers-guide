# ringers-guide

A Home Screen web app for a change ringer: an old ringer's notebook of real towers, with a painted ringing room
where you take a rope and ring methods with the band. iPad first, iPhone too. Built with Vite, TypeScript and
Preact; published to GitHub Pages by GitHub Actions. Private: it stays out of search engines.

## Work on it

```sh
npm install
npm run dev            # local server; open /ringers-guide/#/notebook
npm test               # unit tests (Vitest): methods, strike timing, stand, lesson, practice
npm run build          # typecheck and build to dist/
npm run check:screens  # after a build: text, tap sizes, width and overlaps on every page at six screen sizes
npm run photos         # rebuild public/photos.json and public/towers.json from data/photos_progress.jsonl
npx vite build --config vite.try.config.ts   # the self-contained preview build (try.html)
```

## Pages

| Address | Page |
|---|---|
| `#/notebook` | Horton, the home tower |
| `#/notebook-contents` | Contents |
| `#/notebook-county` | Staffordshire |
| `#/notebook-counties` | Every county in the list |
| `#/notebook-churches?county=Devon` | The churches of one county |
| `#/notebook-tower?id=11585` | One church: photograph and facts (id is Dove's tower id) |
| `#/notebook-listen` | Listen to the bells |
| `#/notebook-boards` | Record boards (a labelled specimen until real records are added) |
| `#/notebook-church` | The church |
| `#/notebook-chamber` | The ringing room: choose a rope, method and speed, or take the first lesson |
| `#/notebook-ringing?rope=3&piece=2` | Ringing on its own, for testing. Also `speed`, `auto=1`, `practice=1`, `lesson=1`, `tail=1`, `prompts=0`, `follow=0` |

## Where things are

- `src/design/ringing.ts`: the engine. Rows from place notation, strike times, the bell sound, stand and miss rules.
- `src/design/methods.ts`: six-bell methods from the Central Council library, tested for lead length and lead head.
- `src/design/notebook.tsx`: Horton's page, the ringing room and the ringing screen.
- `src/design/notebook-pages.tsx`: Contents, Staffordshire, Listen, Record boards, The church.
- `src/design/shell.tsx`: the frame. One 1180 by 820 stage scaled to fit wide screens; phones flow at their own size.
- `vite.config.ts`: also writes `sw.js`, which keeps the app on the device so it opens offline.

## Rules that do not bend

- Never invent facts about real churches, bells, people or records. A gap is a labelled specimen.
- Real churches appear only as photographs, never as generated pictures.
- Methods come from the Central Council library, generated from place notation and tested. Never typed from memory.
- Every tap, click or space bar is a pull, and the rope answers at once, right or wrong.
- Strikes are scheduled on the audio clock, never on drawing timers.
- The rope moves, with the sally fixed on it. The sally never slides along a still rope.
- The spoken voice is British. The call to stop is "Stand".
- Text is never under 18 points and tap targets never under 44.
- Only `transform` and `opacity` animate, and Reduce Motion is honoured.

## How it is published

Every merge to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to
GitHub Pages. Pull requests run `.github/workflows/ci.yml`. Merging to `main` needs the owner's go-ahead.

The site stays out of search engines: `public/robots.txt` disallows everything and every page carries
`<meta name="robots" content="noindex, nofollow">`.

One-time setting: in the repository's **Settings → Pages**, **Source** must be **GitHub Actions**.
