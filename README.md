# hasnainiitd.github.io

Source for https://hasnainiitd.github.io, built with [Quarto](https://quarto.org) 1.11.9.

## Preview and publish

```
quarto preview        # local preview; nothing is published
git add -A && git commit -m "..." && git push    # on master, this publishes
```

A push to `master` runs `.github/workflows/publish.yml`, which renders the site and deploys it to GitHub Pages (Settings > Pages > Source: GitHub Actions).

## How the site is put together

- Pages: `index.qmd` (Home), `work.qmd`, `writing.qmd`, `talks.qmd`, `about.qmd`, `papers.qmd`, `privacy.qmd`, `404.qmd`.
- Medium articles are listed in `writing-external.yml`. New articles go in `posts/`; copy `posts/_article-template` to start one.
- Styles: `styles/light.scss`, `styles/dark.scss`, shared rules in `styles/_components.scss`, fonts and icons in `styles/_fonts.scss`. Fonts are self-hosted and subset; see `assets/fonts/LICENSE-*.txt`.
- `_tools/post-render.ts` runs after every render. It defers scripts, removes unused CSS (PurgeCSS, fetched from npm at build time), fixes page titles and metadata, and adds no-JavaScript fallbacks to the redirects from old addresses (`/publications/`, `/blog/`, `/projects/`).
- Visits are counted with GoatCounter: no cookies, no third-party scripts or fonts. See `ANALYTICS.md` and the privacy page (`privacy.qmd`). `robots.txt` asks AI training crawlers not to collect the site.

## Rules for content

Public data only. Nothing from the Department of Education beyond the method and scope already on the Work page.

## The old site

The previous al-folio site is kept at the tag `old-site-backup`.
