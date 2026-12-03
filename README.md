# Erica Lam: Mechanical Engineering Portfolio

Static portfolio built with [Astro](https://astro.build). Visual style: the "Specimen Binder" (paper, blush vellum, sage, hand-drawn line work) on top of the draggable playground homepage.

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

## Other things to edit

- `src/data/site.ts`: name, identity line, email, LinkedIn, location, skills.
- `public/resume.pdf`: drop the latest résumé here. Every "résumé" link points to it.
- `public/og.jpg`: default social-share image (1200×630).

## Deploy

- **Vercel / Netlify:** framework "Astro", build `npm run build`, output `dist`. Set `SITE_URL` to the final domain.
- **GitHub Pages (project site):** set `SITE_URL=https://<user>.github.io` and `BASE_PATH=/<repo>` at build time.
