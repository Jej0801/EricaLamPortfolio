import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per project in src/content/projects/.
// Adding a project never needs layout changes: fill in this frontmatter.
const projects = defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            // One line: what it is + the outcome, with a number if possible.
            summary: z.string().max(160),
            // Homepage order: lower = shown first. Order by relevance, not date.
            order: z.number().default(99),
            date: z.string(), // e.g. "Fall 2026"
            duration: z.string(), // e.g. "10 weeks"
            role: z.string(),
            roleShort: z.string().optional(), // shown on work cards next to the year, e.g. "intern"
            team: z.string().default('Solo'), // e.g. "Solo", "4 people", "3 sub-teams"
            // Exactly what YOU owned. Shown separately from team work.
            ownership: z.array(z.string()).min(1),
            teamContributions: z.array(z.string()).default([]),
            tools: z.array(z.string()).min(1),
            tags: z.array(z.string()).min(1).max(4), // skill tags on cards
            status: z.enum(['in progress', 'prototype', 'tested', 'shipped']),
            hero: z
                .object({ src: image(), alt: z.string(), caption: z.string() })
                .optional(),
            // Up to 3 headline numbers, shown above the fold.
            results: z
                .array(z.object({ value: z.string(), unit: z.string().default(''), label: z.string() }))
                .max(3)
                .default([]),
            // Short engraved micro-copy on the card image well (≤ 9 words).
            onObjectText: z.string().max(60).optional(),
            doodle: z.enum(['gear', 'bearing', 'spring', 'bolt', 'star', 'bow']).default('gear'),
            model: z.object({ src: z.string(), poster: z.string().optional(), alt: z.string() }).optional(),
            video: z.object({ src: z.string(), poster: z.string().optional(), caption: z.string(), start: z.number().optional() }).optional(),
            // A slide deck exported from PowerPoint as a video (so Morph transitions and builds play as designed).
            // stops: the time (s) at which each slide has finished animating in, one per slide, in order.
            deck: z.object({ video: z.string(), poster: z.string().optional(), stops: z.array(z.number()).min(1), caption: z.string() }).optional(),
            downloads: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
            // Links to the project's own material (CAD, report, slides, video, repo), shown under "links".
            links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
            // Company/internship work: shows a "details available on request" notice.
            confidential: z.boolean().default(false),
            draft: z.boolean().default(false),
        }),
});

export const collections = { projects };
