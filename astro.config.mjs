// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL: the deployed origin, e.g. https://ericalam.dev (used for canonical + OG URLs).
// BASE_PATH: set to "/repo-name" when deploying to GitHub Pages project sites.
export default defineConfig({
    site: process.env.SITE_URL ?? 'http://localhost:4321',
    base: process.env.BASE_PATH ?? '/',
    output: 'static',
    trailingSlash: 'ignore',
    integrations: [sitemap()],
});
