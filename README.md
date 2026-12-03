# Erica Lam: Mechanical Engineering Portfolio

Static portfolio built with [Astro](https://astro.build). Visual design: **Floral ASCII**, specified in [`DESIGN.md`](DESIGN.md). The homepage hero is a text-garden animation (a braille flourish grows, becomes a vine, and gathers into an @-glyph lily). Fonts are Geist and Geist Mono only, and every colour lives in `src/styles/tokens.css`.

## Run it

```sh
npm install
npm run dev       # http://localhost:4321, live reload
npm run build     # static site in dist/
npm run preview   # serve the built site
```

## Add a project (no layout code needed)

1. Copy `src/content/projects/project-1.md` to `src/content/projects/<slug>.md`.
2. Fill in the frontmatter. The build fails with a clear message if a field is missing or invalid (schema: `src/content.config.ts`).
   - `summary`: one line, what it is + the outcome, with a number.
   - `order`: lower shows first. Order by relevance to the roles you want, not by date.
   - `ownership`: exactly what *you* owned. `teamContributions` lists the rest.
   - `results`: up to 3 headline numbers shown above the fold.
   - `hero`: put the image next to the Markdown (e.g. `src/content/projects/images/<slug>/hero.jpg`) and point `src` at it. Astro converts it to WebP/AVIF at responsive sizes and uses it as the page's social-share image.
   - Optional: `video` (looping clip in `public/`), `model` (`.glb` in `public/`, lazy-loaded with `<model-viewer>`), `downloads` (PDFs in `public/downloads/`), `confidential: true` for company work.
3. Write the body under these headings: Problem & requirements · Design process · Analysis · Build & manufacturing · Testing & results · Reflection. Images in the body open in a lightbox on click.

Anything in `‹ ›` is a placeholder. Replace them all before sharing the site.

## The floral art

```sh
npm run art   # rebuilds src/art/art.json and src/art/raw/*.txt
```

The three pieces (flourish, vine, lily) are procedural placeholders drawn by `scripts/build-art.mjs`. To use Erica's originals, save them as `src/art/raw/<id>.original.txt` (braille for flourish/vine, `@` + spaces for the lily) and re-run `npm run art`.

## Other things to edit

- `src/data/site.ts`: name, identity line, email, LinkedIn, location, skills.
- `public/resume.pdf`: drop the latest résumé here. Every "résumé" link points to it.
- `public/og.jpg`: default social-share image (1200×630).

## Deploy

- **Vercel / Netlify:** framework "Astro", build `npm run build`, output `dist`. Set `SITE_URL` to the final domain.
- **GitHub Pages (project site):** set `SITE_URL=https://<user>.github.io` and `BASE_PATH=/<repo>` at build time.
