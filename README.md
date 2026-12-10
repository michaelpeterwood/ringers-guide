# ringers-guide

A home screen web app that brings Dove's Guide to life. Built with Vite, TypeScript and Preact; published to GitHub Pages by GitHub Actions.

## Work on it

```sh
npm install
npm run dev        # local server
npm test           # unit tests (Vitest)
npm run build      # typecheck and build to dist/
```

## How it is published

Every merge to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to
https://michaelpeterwood.github.io/ringers-guide/. Pull requests run `.github/workflows/ci.yml`.

The site stays out of search engines: `public/robots.txt` disallows everything and every page carries
`<meta name="robots" content="noindex, nofollow">`.

One-time setting: in the repository's **Settings → Pages**, **Source** must be **GitHub Actions**.
