# Erica's Website — Floral ASCII Design Spec
Dec 2, 2026 · Niccolo Duina

> Build exactly to this spec. Where the spec gives a number, use that number.

**Decisions made for this repo (Dec 2, 2026):**
- Framework stays **Astro** (the spec allows keeping the existing framework). Components live as `.astro` + TS modules.
- The three art pieces are **procedurally generated placeholders** (`scripts/build-art.mjs`) until Erica's originals arrive. Drop PNGs in `src/art/source/` or `.txt` files in `src/art/raw/` and re-run `npm run art`.
- Placeholder grids are smaller than the spec's "approx." grids so the hero fits a viewport: flourish 60×80, vine 100×70, lily 160×90 (lily-sm 100×56).
- The text-garden hero **replaces** the old draggable playground and the separate intro.
- Hero name is **"erica lam"**, Geist 200, last letter tinted.
- Per-project pages (`/projects/<slug>`) and `/about` are **kept** and restyled to this spec. Work cards link to them.
- Nav adds a `résumé` link (recruiter principle: résumé always one click away).
- The full 160-col lily is used at every breakpoint: the placeholder has ~2.5k glyphs, already under the ~3.5k sm budget, and one grid keeps the hero box aspect stable. `lily-sm` stays in art.json for when real art is denser.
- Hero text fades up at step 5 (5.3 s, "after the lily has started blooming" per §4 layout) and immediately on any scroll, key or tap, so recruiters never wait on the animation. Failsafe at 6 s.
- Work cards show the project's lead result as a typographic plate until real photos are added.

---

## 0. Combined direction (Dec 2, 2026)
The site combines this Floral ASCII spec with the earlier **Specimen Binder** kawaii layer. The text-garden lily hero stays exactly as specified; around it:
- Fuller pinks and greens: `--blush-soft`, `--blush-wash`, `--sage-soft`, `--sage-wash` (tokens.css), soft drifting blush/sage blobs behind the hero and contact.
- Paper details: washi tape with torn ends, gingham / grid-paper / sage / pink scraps behind work-card plates and the portrait, pink vellum with fold creases for the project quick-facts card.
- A pearl cursor dot, and a few hand-drawn doodles (bow, star, sparkle) that draw themselves on. These relax §1's "no mascots / curated glyphs only" rule on purpose.
- Tags alternate sage and blush; heading ✿ marks are sage, the tinted last word stays pink.
- Fonts stay Geist + Geist Mono only.
- The hero now **ends on the vine** (frame 2): flourish grows → morphs into the vine → the vine blooms in pink and green and idles. The lily step is dropped; intro is ~6.5 s. The vine was redrawn as a landscape piece (120×50: curls on the left, three blossom clusters along the top, a leafy runner along the bottom) and the flourish squashed to 60×52 so both share one box. The lily remains as the contact-section backdrop.

## 1. Overview & creative direction
The site is built around one hero piece: three floral drawings made of text characters (a braille-dot flourish, a braille-dot vine with blossoms, and a dense @-glyph lily) that draw themselves in, breathe, and morph into each other. Everything else borrows from that piece: dot textures, hairline vines, and type that feels typed.

**The vibe in one line:** Kawaii grown up: still soft, sweet and a little playful, but drawn with an ink pen on good paper instead of stickers on a binder.

**Keep from kawaii**
- Soft, low-contrast pastels and a warm off-white ground (never pure #FFFFFF).
- Rounded corners, round dots, gentle bounce on interaction.
- Tiny delights: a sparkle on hover, a petal that drifts when you click, a small text-emoticon in the footer.
- Friendly lowercase microcopy ("say hi", "more ✿", "back to top ↑").

**Make it mature**
- No mascots, no cartoon faces, no bubble fonts, no drop shadows, no gradients louder than 6% tint.
- One sleek, minimal sans (Geist) for every word; Geist Mono for labels and ASCII material.
- Generous whitespace: content never exceeds 62% of the viewport width on desktop.
- One accent color used sparingly (under 5% of any screen's pixels).
- Motion is slow and organic (600–2400 ms), never springy-fast or cartoon-elastic.

**Mood references:** pressed-flower herbarium pages, Japanese stationery (washi paper, letterpress cards), botanical engravings, a terminal screen that has been asked very nicely to grow flowers.

**Hard don'ts:** no emoji in UI except the curated set in §6 · no stock photography · no neon, no pure black (#000), no pure white (#FFF) · no auto-playing sound · no scroll-jacking.

## 2. Design tokens
All tokens live as CSS custom properties in `src/styles/tokens.css` on `:root`. Components never use raw hex values or pixel sizes; they reference tokens only.

### Color — light (default)
| Token | Hex | Use |
|---|---|---|
| --paper | #FBF7F2 | Page background (warm rice paper) |
| --paper-2 | #F5EEE6 | Cards, alternating sections |
| --paper-3 | #EFE4DA | Hover fills, input backgrounds |
| --ink | #3A2E35 | Body text, ASCII art default color |
| --ink-soft | #6E5F68 | Secondary text, captions |
| --ink-faint | #B3A6AD | Hairlines, disabled, dim ASCII layer |
| --blush | #E8B4B8 | Primary pastel: petal highlight, link underline |
| --blush-deep | #C9828A | Accent (buttons, active nav dot). Sparingly |
| --sage | #B7C4A8 | Leaves/stems in tinted ASCII, success |
| --sage-deep | #7E9070 | Sage text on paper (AA at 18px+) |
| --lilac | #CFC3DE | Tags, sparkle color |
| --butter | #F3E2B3 | Pollen dots on the lily stamens, highlight marker |
| --focus | #C9828A | 2px focus ring, 3px offset |

### Color — dark ("night garden": prefers-color-scheme: dark plus a manual toggle)
| Token | Hex |
|---|---|
| --paper | #1F1A1E |
| --paper-2 | #272126 |
| --paper-3 | #30292F |
| --ink | #F1E7E4 |
| --ink-soft | #BFB2B6 |
| --ink-faint | #5E5259 |
| --blush | #E3A9AF |
| --blush-deep | #EBA3AB |
| --sage | #9DAE8E |
| --lilac | #B9ABCE |
| --butter | #E8D49A |

In dark mode the ASCII art glows faintly: `text-shadow: 0 0 6px color-mix(in oklab, var(--blush) 35%, transparent)` on the art layer only.

**Paper texture:** overlay on `body::before`: inline SVG feTurbulence noise (baseFrequency 0.9, numOctaves 2), opacity 0.035 light / 0.05 dark, mix-blend-mode multiply light / screen dark, pointer-events none, position fixed, inset 0.

### Typography
One family everywhere: **Geist + Geist Mono** (SIL OFL). No other text font: no serif, no script, no display face. Astro: `@fontsource-variable/geist` + `@fontsource-variable/geist-mono`.

```css
:root {
  --font-geist-sans: "Geist Variable", ui-sans-serif, system-ui, sans-serif;
  --font-geist-mono: "Geist Mono Variable", ui-monospace, "SF Mono", Menlo, monospace;
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-braille: "Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", var(--font-mono);
}
code, kbd, .mono, .label, nav, button, .tag, time { font-family: var(--font-mono); }
```

| Role | Font | Weight | Tracking | Line-height |
|---|---|---|---|---|
| Hero name | Geist | 200 | -0.04em | 1.0 |
| h2 | Geist | 300 | -0.03em | 1.1 |
| h3 | Geist | 500 | -0.01em | 1.25 |
| Body | Geist | 400 | 0 | 1.65 |
| Lead | Geist | 300 | -0.005em | 1.5 |
| Nav, labels, tags, dates, buttons | Geist Mono | 400 | 0.12em uppercase | 1.2 |
| ASCII @ art | Geist Mono | 300 | 0 | 1.0 |
| Braille art | --font-braille | — | 0 | 1.0 |

Never use weights above 500.

| Token | Value | Use |
|---|---|---|
| --fs-xs | 0.75rem | Mono labels, uppercase, 0.14em |
| --fs-sm | 0.875rem | Captions |
| --fs-base | 1.0625rem | Body |
| --fs-lg | clamp(1.25rem, 1.1rem + 0.6vw, 1.5rem) | Lead |
| --fs-xl | clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem) | h2 |
| --fs-2xl | clamp(2.5rem, 1.8rem + 3.4vw, 4.5rem) | Hero name |

Headings are lowercase Geist 300. The final word of each heading is --blush-deep at weight 200, followed by a mono ✿ in --ink-faint at 0.45em, `vertical-align: super`.

### Spacing, radius, lines
- Spacing (4px base): --s-1 4 · --s-2 8 · --s-3 12 · --s-4 16 · --s-5 24 · --s-6 32 · --s-7 48 · --s-8 64 · --s-9 96 · --s-10 144.
- Section vertical padding: --s-9 desktop, --s-8 mobile.
- Radii: --r-sm 6px (tags) · --r-md 14px (cards) · --r-lg 28px (images) · --r-pill 999px (buttons).
- Hairline: 1px solid --ink-faint. Dotted divider: border-top 2px dotted --ink-faint.
- --measure 68ch · --container 1120px.

### Motion tokens
| Token | Value |
|---|---|
| --ease-petal | cubic-bezier(0.22, 1, 0.36, 1) |
| --ease-breathe | cubic-bezier(0.45, 0, 0.55, 1) |
| --ease-bounce-soft | cubic-bezier(0.34, 1.36, 0.64, 1) (hover lift only, ≤ 4px) |
| --dur-fast | 180ms |
| --dur-med | 420ms |
| --dur-slow | 900ms |
| --dur-bloom | 2400ms |

## 3. Asset pipeline: the three floral pieces
Art is real text (or drawn glyph-by-glyph on canvas), never a PNG.

| Id | Glyph style | Role |
|---|---|---|
| flourish | braille U+2800–U+28FF, S-curve scroll with curls | Hero frame 1; page-edge ornament |
| vine | braille, vine with left curls; along the top an open lily, a bunch of tulips and a second lily; buds on the runner | Hero frame 2; section divider (top band) |
| lily | `@` + space, open star lily with stamens, a bud, lance leaves alternating up the stem | Hero frame 3 (bloom); favicon; footer |

**Traced art (current):** the hero swirl (flourish), the hero flower (vine) and the nav/intro mark are traced dot-for-dot from reference images into `src/art/source/<id>.dots.txt` (one character per dot: P petal · L leaf · S stem · A centre). `build-art.mjs` prefers these over the procedural drawings below. The home page opens on an intro (src/components/Intro.astro): the mark stitches in at the centre, flies to the nav, then the hero plays.

**Pipeline:** `npm run art` → `scripts/build-art.mjs` → `src/art/raw/*.txt` + `src/art/art.json`.
- Braille encoding: 2×4 pixel cells, bits (0,0)=0x01 (0,1)=0x02 (0,2)=0x04 (1,0)=0x08 (1,1)=0x10 (1,2)=0x20 (0,3)=0x40 (1,3)=0x80; blank cells are U+2800.
- Lily: `@` where dark, space where light, rows corrected ×0.5 for glyph aspect.
- Shapes are drawn filet-crochet style: each new petal or leaf opens a thin gap where it overlaps earlier art; lily tepals are one solid shape with open lines along the nearer tepals and an open vein down each.
- `order` (0–1): breadth-first flood from a seed (flourish: bottom curl · vine: left stem base · lily: stem base), so pieces grow like plants.
- `tone`: stem | leaf | petal | center (lily: top-45% bloom box = petal, radius-8 cluster at bloom centroid = center, 6-col stem band = stem, rest leaf · vine: blossoms petal, their middles center, rest stem · flourish: curls petal, rest stem).

| Tone | Light | Dark |
|---|---|---|
| stem | --ink-soft | --ink-soft |
| leaf | --sage-deep | --sage |
| petal | --blush-deep | --blush |
| center | --butter (+1px --ink-faint stroke) | --butter |

Art renders monochrome --ink by default; tints fade in only at the bloom.

## 4. Hero animation: "the text garden"
Flourish grows from its bottom curl, unravels into the vine, the vine's glyphs gather into the lily, which blooms into color and breathes. Intro 9.6 s, then idles at near-zero CPU.

**Layout:** min-height 100svh. Desktop ≥1024: art right 58%, text left 42%. Left column: mono label `✿ portfolio — 2026`; name (Geist 200, --fs-2xl, last letter --blush-deep); tagline Geist 300 --fs-lg ≤ 32ch; buttons "see work →" (filled) and "say hi" (outline). Left text fades up only once the lily blooms. Scroll cue: braille ⡇ cycling ⡇ ⡆ ⡄ ⡀ every 260 ms + mono `scroll`.

| # | Start | Duration | What happens |
|---|---|---|---|
| 1 | 0 | 300 | Paper + empty canvas fade in |
| 2 | 300 | 2200 | Flourish grows by order; per glyph opacity 0→1 over 240ms, scale 0.4→1, 60ms typing flicker through 2 random braille chars |
| 3 | 2700 | 600 | Hold; flourish breathes once |
| 4 | 3300 | 2000 | Flourish → vine morph. Pair by order; extra targets spawn from nearest source; surplus sources drift 12–40px down-right fading. Quadratic-bezier paths, control point 30px perpendicular; stagger order × 500ms |
| 5 | 5300 | 700 | Hold on vine; blossom clusters pulse 1→1.06→1 |
| 6 | 6000 | 2400 | Vine → lily gather; braille swaps to @ at 60% of path; lily extras grow in from the stem base starting 400ms in |
| 7 | 8400 | 1200 | Bloom: tints by tone (stem, leaf +150, petal +300, center +600); centers glow 4px --butter; left column fades up (12px, 80ms stagger) |
| 8 | 9600 | ∞ | Idle |

**Idle:** breathe scale 1→1.012→1 over 6000ms (origin stem base); petals dy = sin(t/1400 + x·0.08)·1.2px · sparkle every 2.5–4.5s (one glyph → ✧ in --lilac for 500ms) · drift every 7–11s (one petal falls 80–140px, sway 10px / 1.6s, fades over 3s, replacement after 1s). 30fps cap; paused off-screen (IO 0.05) and on hidden tab.

**Interaction:** cursor wind (pointer: fine): within 90px, push (1 − d/90)²·14px, critically damped spring (k 120, c 22); glyphs under the cursor show their tint early · click releases 6–10 petals (@ or ✿ in --blush) that arc and fall over 1.8s · `↻ replay` mono button after the intro · theme toggle recolors instantly.

**Rendering:** one DPR-aware canvas (≤2×); pre-rendered glyph atlas per (char × color), rebuilt on theme change; never fillText per glyph per frame; wait for document.fonts.ready; state modules (timeline, morph, idle, wind) separate from the renderer; `role="img"` `aria-label="An animated lily drawn in text characters"`.

**Reduced motion:** skip steps 2–7, show the finished tinted lily with a 600ms fade; no idle, no wind, no petals, no replay. **No JS:** `<pre class="ascii" aria-hidden="true">` with lily.txt, `font-size: clamp(3px, 0.55vw, 6px); line-height: 1`, --ink.

## 5. Page layout and floral motifs
One long page, sticky nav, one floral moment per section.

- **Nav:** 64px sticky, `color-mix(in oklab, var(--paper) 82%, transparent)` + blur(10px); hairline after 24px scroll. Left: 20px lily mark + `erica` Geist 500. Right: mono `about · work · contact` (--fs-xs, uppercase, --ink-soft), active = 4px --blush-deep dot under the link. Theme toggle 28px round ☼/☾. Mobile (<768): `menu` opens a full-screen --paper sheet, links at --fs-xl, flourish faint in the corner.
- **About:** 5/12 portrait (radius --r-lg, 1px --ink-faint mat offset 10px) + 7/12 text. Flourish at 30% --ink-faint, 260px tall, overlapping the portrait's top-left by 40px, grows in on scroll (1600ms, 30% visibility, once). Heading "a little about me"; body ≤ 60ch; three mono fact pills on --paper-2.
- **Work:** vine top band (≈22 rows) as divider in --ink-faint; blossoms tint --blush on entry (600ms). Heading "selected work". 2-col grid, gap --s-6; card: 4:3 image (--r-md), title Geist 500 --fs-lg, one line --ink-soft, year + role mono right of the title row.
- **Contact:** centered ≤ 48ch; "let's talk"; one sentence; email in Geist 300 --fs-xl with animated underline; mono socials. Full lily behind at 12% --ink-faint, static; email hover tints petals --blush at 25% over 900ms.
- **Footer:** hairline, 96px, mono --fs-xs --ink-soft. Left © 2026 erica · center back to top ↑ (emoticon (˶ᵔ ᵕ ᵔ˶) on hover only) · right made with ✿ and a lot of @. Reduce-motion toggle.
- **Page edges (≥1280):** flourish fixed along the left margin, 70vh, --ink-faint 18%, mirrored on the right; parallax 0.15× scroll.

## 6. Components and micro-interactions
| Component | Default | Hover / focus | Active |
|---|---|---|---|
| Primary button | pill 44px, padding 0 22px, --blush-deep fill, --paper text, mono --fs-xs uppercase 0.12em | lift 2px (--ease-bounce-soft, --dur-fast); ✧ in --butter fades in 8px right | press 1px; 3 · dots float up 14px and fade (500ms) |
| Outline button | 1px --ink border, transparent, --ink text | fill --paper-3, border --blush-deep | as primary |
| Text link | --ink, 1px dotted --ink-faint underline 3px below | solid --blush-deep 1.5px drawn left→right (--dur-med) | — |
| Work card | --paper-2, --r-md, no border | lift 4px; image scale 1.03 (--dur-slow); braille vine ⠀⠤⠶⠤⠒⠉⠒⠤⠶⠤⠀ draws under the title in --sage-deep | whole card is the link |
| Tag | --paper-2, --r-sm, mono --fs-xs | --lilac at 40% | — |
| Section heading | Geist 300, last word tinted | — | on first view: letters fade up (18ms stagger), ✿ rotates 0→72° |
| Focus | — | 2px solid --focus, offset 3px | — |

**Cursor (pointer: fine):** native cursor stays; 6px --blush-deep dot at 60%, 0.18 lerp; over links/buttons grows to a 28px 1px ring holding ✿. Off for reduced motion / touch.

**Scroll reveals:** translateY 16px→0, opacity 0→1, --dur-slow, --ease-petal, once at 15% visibility, 70ms sibling stagger. Nothing above the fold except the hero.

**Logo / favicon:** lily bloom downsampled to 16/32px in --blush-deep.

**Curated glyphs (only decorative characters allowed):** ✿ ✧ · → ↑ ↻ ☼ ☾ @, braille U+2800–U+28FF, and the footer emoticon. No emoji.

## 7. Responsive, accessibility, performance
| Name | Min | Hero | Work grid |
|---|---|---|---|
| sm | 0 | art on top (92vw, ≤440px), text below centered | 1 col |
| md | 768 | art on top (70vw), text below left-aligned | 2 col |
| lg | 1024 | two columns, art right 58% | 2 col |
| xl | 1280 | art ≤ 760px; page-edge flourishes | 2 col |

On sm use `lily-sm` (100 cols). AA contrast for --ink and --ink-soft on --paper; --blush-deep only for ≥24px headings or marks. Decorative art aria-hidden. Reduce-motion toggle in footer sets `data-motion="reduced"` on `<html>` (localStorage). Skip link. Hit targets ≥ 44px.

Budgets: LCP < 2.0s (name text) · CLS < 0.02 · hero JS < 18KB gz · art.json < 60KB gz · fonts: Geist + Geist Mono variable only · idle CPU < 3%, 30fps, paused off-screen · Lighthouse ≥ 95.

## 8. Acceptance checklist
- [ ] Only Geist and Geist Mono render as text fonts (braille symbol font excepted)
- [ ] No hex value outside tokens.css
- [ ] Hero intro runs 9.6 s ± 200 ms and every step is visible
- [ ] Each piece grows from its seed point, not left-to-right
- [ ] Color appears only at the bloom and in the listed floral moments
- [ ] Idle pauses off-screen and on hidden tab
- [ ] Reduced motion: static tinted lily, zero movement anywhere
- [ ] Dark mode matches tokens and the art glows faintly
- [ ] Each section has exactly one floral moment
- [ ] Exactly one kawaii emoticon on the whole site (footer hover)
- [ ] Lighthouse ≥ 95 in all four categories on mobile
- [ ] Works with JS disabled (static `<pre>` lily, all content readable)
