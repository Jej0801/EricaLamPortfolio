// DESIGN.md §3 — builds the three floral text pieces.
//
// Sources, in priority order:
//   1. src/art/raw/<id>.txt   (Erica's originals: used as-is)
//   2. procedural placeholders drawn below
// (PNG conversion from src/art/source/ can be added once real images exist.)
//
// Output: src/art/raw/*.txt and src/art/art.json
//   art.json = { <id>: { id, cols, rows, braille, g: [x, y, code, order*1000, tone, ...] } }
//   code: braille offset from U+2800 (braille pieces) or 64 ('@') for the lily.
//   tone: 0 stem · 1 leaf · 2 petal · 3 center

import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rawDir = join(root, 'src/art/raw');
mkdirSync(rawDir, { recursive: true });

const TONE = { stem: 0, leaf: 1, petal: 2, center: 3 };

// ---------- tiny raster with per-pixel labels ----------
class Raster {
    constructor(w, h) { this.w = w; this.h = h; this.px = new Int8Array(w * h).fill(-1); }
    set(x, y, tone) {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
        const i = y * this.w + x;
        // petals/centers win over stems/leaves where shapes overlap
        if (this.px[i] < tone) this.px[i] = tone;
    }
    clear(x, y) {
        x = Math.round(x); y = Math.round(y);
        if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = -1;
    }
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : this.px[y * this.w + x]; }
    disc(cx, cy, r, tone) {
        for (let y = Math.floor(cy - r); y <= cy + r; y++)
            for (let x = Math.floor(cx - r); x <= cx + r; x++)
                if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.set(x, y, tone);
    }
    ellipse(cx, cy, rx, ry, rot, tone) {
        const c = Math.cos(rot), s = Math.sin(rot), m = Math.max(rx, ry);
        for (let y = Math.floor(cy - m); y <= cy + m; y++)
            for (let x = Math.floor(cx - m); x <= cx + m; x++) {
                const dx = x - cx, dy = y - cy;
                const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
                if (u * u + v * v <= 1) this.set(x, y, tone);
            }
    }
    // stroke a polyline with a thickness function of arc position t∈[0,1]
    stroke(pts, width, tone) {
        const n = pts.length;
        for (let i = 0; i < n; i++) {
            const w = typeof width === 'function' ? width(i / (n - 1)) : width;
            if (w > 0) this.disc(pts[i][0], pts[i][1], w / 2, tone);
        }
    }
    // Lay a shape (a mask raster) on top like a new row of filet stitches: open a thin gap
    // (gx × gy px) wherever it touches art already there, then fill it. Later shapes sit in front.
    paint(m, tone, gx = 1, gy = gx) {
        for (let y = 0; y < this.h; y++)
            for (let x = 0; x < this.w; x++) {
                if (m.get(x, y) < 0) continue;
                for (let dy = -gy; dy <= gy; dy++)
                    for (let dx = -gx; dx <= gx; dx++) if (m.get(x + dx, y + dy) < 0) this.clear(x + dx, y + dy);
            }
        for (let i = 0; i < this.px.length; i++) if (m.px[i] >= 0) this.px[i] = tone;
    }
}

// ---------- botanical shapes (each returns a mask the size of the target raster) ----------
// A petal or leaf: a centreline that starts at `base`, heads along `ang` and bends by `curl`
// (radians, eased in, so tips recurve; or a function t → angle), with a width profile that is narrow at
// the base and pointed at the tip.
function blade(r, base, ang, len, wmax, curl = 0, { blunt = 0.25, peak = 0.55, steps = 140 } = {}) {
    const m = new Raster(r.w, r.h);
    const pts = [];
    let [x, y] = base;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, a = typeof curl === 'function' ? curl(t) : ang + curl * t * t;
        pts.push([x, y]);
        x += (Math.cos(a) * len) / steps;
        y += (Math.sin(a) * len) / steps;
    }
    const w = (t) => (t < peak
        ? wmax * (blunt + (1 - blunt) * Math.sin((Math.PI / 2) * (t / peak)))
        : wmax * Math.pow(Math.cos((Math.PI / 2) * ((t - peak) / (1 - peak))), 0.85));
    m.stroke(pts, w, 0);
    return { m, pts };
}

// An open lily, seen a little from above: six pointed tepals in a star (three outer, three inner),
// each with an open vein down the middle and tips that twist back, drawn as one solid shape with thin
// open lines where the nearer tepals cross the farther ones, the way a stitched lily separates its
// petals. Stamens fan out of the throat toward the viewer. `tilt` squashes the star (1 = face on),
// `rot` turns it.
function lilyBloom(r, c, size, { tilt = 0.6, rot = 0, gx = 1, gy = gx, rnd = Math.random, speckle = 0 } = {}) {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const view = ([u, v]) => [c[0] + u * cr - v * tilt * sr, c[1] + u * sr + v * tilt * cr];
    const tepals = [];
    for (let k = 0; k < 6; k++) {
        const outer = k % 2 === 0, th = -Math.PI / 2 + (k * Math.PI) / 3 + 0.18;
        const len = size * (outer ? 1 : 0.88), wid = size * (outer ? 0.3 : 0.26), twist = (outer ? 0.32 : -0.26);
        // centreline in the flat star, then projected; tips curl a little sideways and back
        const pts = [];
        let u = 0, v = 0;
        for (let n = 0; n <= 120; n++) {
            const t = n / 120, a = th + twist * t * t;
            pts.push(view([u, v + size * 0.12 * t * t * t]));
            u += (Math.cos(a) * len) / 120; v += (Math.sin(a) * len) / 120;
        }
        // nearer tepals (pointing down the page, toward the viewer) are laid last
        tepals.push({ pts, wid, depth: Math.sin(th) + (outer ? 0 : 0.01) });
    }
    tepals.sort((a, b) => a.depth - b.depth);
    const masks = [], union = new Raster(r.w, r.h);
    for (const { pts, wid } of tepals) {
        const m = new Raster(r.w, r.h);
        const w = (t) => (t < 0.38 ? wid * (0.25 + 0.75 * Math.sin((Math.PI / 2) * (t / 0.38))) : wid * Math.pow(Math.cos((Math.PI / 2) * ((t - 0.38) / 0.62)), 0.8));
        m.stroke(pts, w, 0);
        masks.push(m);
        for (let n = 0; n < m.px.length; n++) if (m.px[n] >= 0) union.px[n] = 0;
    }
    r.paint(union, TONE.petal, gx, gy);
    // open lines where a nearer tepal lies over a farther one
    const lx = Math.max(1, gx), ly = Math.max(1, gy - 1);
    masks.forEach((m, n) => {
        const later = masks.slice(n + 1);
        for (let y = 0; y < r.h; y++)
            for (let x = 0; x < r.w; x++) {
                if (m.get(x, y) < 0 || later.some((o) => o.get(x, y) >= 0)) continue;
                let edge = false;
                for (let dy = -ly; dy <= ly && !edge; dy++)
                    for (let dx = -lx; dx <= lx && !edge; dx++) edge = m.get(x + dx, y + dy) < 0 && union.get(x + dx, y + dy) >= 0;
                if (edge) r.clear(x, y);
            }
    });
    // a vein down each tepal (only where the tepal is wide enough to keep both halves)
    for (const { pts, wid } of tepals) if (wid >= 7) for (const [x, y] of pts.slice(24, 84)) r.clear(x, y);
    // a scatter of open stitches, like the freckles on a tiger lily
    if (speckle) for (let n = 0; n < union.px.length; n++) if (union.px[n] >= 0 && rnd() < speckle) r.px[n] = -1;
    // stamens rise out of the throat toward the viewer, which on the page is up and outward
    for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + rot + (k / 5 - 0.5) * 1.5;
        const L = size * (0.5 + 0.08 * Math.sin(k * 2.3));
        const tip = [c[0] + Math.cos(a) * L, c[1] + Math.sin(a) * L * 0.8];
        const f = new Raster(r.w, r.h);
        f.stroke(bezier(c, [c[0], c[1] - L * 0.4], [tip[0], tip[1] + L * 0.2], tip, 60), Math.min(1.6, Math.max(1, size * 0.04)), 0);
        r.paint(f, TONE.stem, 0, 0);
        const an = new Raster(r.w, r.h);
        an.ellipse(tip[0], tip[1], Math.max(1.6, size * 0.075), Math.max(1, size * 0.04), a + Math.PI / 2, 0);
        r.paint(an, TONE.center, gx, gy);
    }
}

// A tulip cup: a tall back petal, two side petals leaning out, and a shorter front petal,
// each laid over the last so the petals read as separate.
function tulipBloom(r, base, axis, h, w, { gx = 1, gy = gx } = {}) {
    const perp = axis + Math.PI / 2;
    const at = (u, v) => [base[0] + Math.cos(perp) * u * w + Math.cos(axis) * v * h, base[1] + Math.sin(perp) * u * w + Math.sin(axis) * v * h];
    r.paint(blade(r, at(0, 0.05), axis, h, w * 0.62, 0, { blunt: 0.55, peak: 0.45 }).m, TONE.petal, gx, gy);
    r.paint(blade(r, at(-0.12, 0), axis - 0.26, h * 0.93, w * 0.6, 0.18, { blunt: 0.55, peak: 0.42 }).m, TONE.petal, gx, gy);
    r.paint(blade(r, at(0.12, 0), axis + 0.26, h * 0.93, w * 0.6, -0.18, { blunt: 0.55, peak: 0.42 }).m, TONE.petal, gx, gy);
    r.paint(blade(r, at(0, 0), axis, h * 0.78, w * 0.56, 0, { blunt: 0.6, peak: 0.5 }).m, TONE.petal, gx, gy);
}

// A closed bud: a plump pointed oval, slightly bent; very big ones get a seam where the tepals meet.
function bud(r, base, axis, len, wid, { gx = 1, gy = gx, tone = TONE.petal, bend = 0.25 } = {}) {
    const { m, pts } = blade(r, base, axis, len, wid, bend, { blunt: 0.45, peak: 0.45 });
    if (wid >= 16) for (const [x, y] of pts.slice(Math.round(pts.length * 0.35), Math.round(pts.length * 0.85))) m.clear(x, y);
    r.paint(m, tone, gx, gy);
}

const lerp = (a, b, t) => a + (b - a) * t;
function spiral(cx, cy, r0, r1, a0, turns, steps = 220) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, a = a0 + t * turns * Math.PI * 2, r = lerp(r0, r1, t);
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
}
function bezier(p0, p1, p2, p3, steps = 200) {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, u = 1 - t;
        pts.push([
            u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
        ]);
    }
    return pts;
}
// small seeded PRNG so placeholders are stable between builds
function mulberry32(seed) {
    return () => {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ---------- braille encoding: 2×4 px per char ----------
const BITS = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]]; // [row][col]
function toBraille(r, cols, rows) {
    const cells = [];
    for (let cy = 0; cy < rows; cy++)
        for (let cx = 0; cx < cols; cx++) {
            let bits = 0, tone = -1;
            for (let dy = 0; dy < 4; dy++)
                for (let dx = 0; dx < 2; dx++) {
                    const v = r.get(cx * 2 + dx, cy * 4 + dy);
                    if (v >= 0) { bits |= BITS[dy][dx]; tone = Math.max(tone, v); }
                }
            if (bits) cells.push({ x: cx, y: cy, code: bits, tone });
        }
    return cells;
}

// ---------- order: breadth-first growth from a seed cell ----------
function growthOrder(cells, seed) {
    const key = (x, y) => `${x},${y}`;
    const map = new Map(cells.map((c) => [key(c.x, c.y), c]));
    let start = cells[0], best = Infinity;
    for (const c of cells) {
        const d = (c.x - seed[0]) ** 2 + ((c.y - seed[1]) * 2) ** 2;
        if (d < best) { best = d; start = c; }
    }
    const dist = new Map([[start, 0]]);
    const q = [start];
    for (let i = 0; i < q.length; i++) {
        const c = q[i], d = dist.get(c);
        for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
                const n = map.get(key(c.x + dx, c.y + dy));
                if (n && !dist.has(n)) { dist.set(n, d + 1); q.push(n); }
            }
    }
    // islands (anthers, loose dots): nearest grown cell + gap
    const grown = [...dist.keys()];
    for (const c of cells) {
        if (dist.has(c)) continue;
        let nd = Infinity;
        for (const g of grown) {
            const e = Math.hypot(c.x - g.x, (c.y - g.y) * 2) + dist.get(g);
            if (e < nd) nd = e;
        }
        dist.set(c, nd);
    }
    const max = Math.max(...dist.values()) || 1;
    for (const c of cells) c.order = dist.get(c) / max;
    return cells;
}

// ---------- pieces ----------
function flourish() {
    // braille 60 cols × 52 rows → 120 × 208 px
    const cols = 60, rows = 52, r = new Raster(cols * 2, rows * 4);
    const sy = 0.65; // squashed so it shares a landscape box with the vine
    const bottom = [44, 286 * sy], top = [76, 38 * sy];
    r.stroke(spiral(bottom[0], bottom[1], 3, 26, Math.PI * 0.2, 1.6), (t) => 2 + t * 3, TONE.petal);
    const s = bezier([bottom[0] + 26 * Math.cos(Math.PI * 0.2 + 1.6 * 2 * Math.PI), bottom[1] + 26 * Math.sin(Math.PI * 0.2 + 1.6 * 2 * Math.PI)],
        [118, 220 * sy], [2, 130 * sy], [top[0] - 26, top[1] + 8]);
    r.stroke(s, (t) => 5 - 2 * Math.abs(t - 0.5), TONE.stem);
    r.stroke(spiral(top[0], top[1], 26, 3, Math.PI * 0.95, 1.5), (t) => 5 - t * 3, TONE.petal);
    // little leaves along the curve
    const rnd = mulberry32(7);
    for (let i = 20; i < s.length - 20; i += 22) {
        const [x, y] = s[i], [x2, y2] = s[i + 2];
        const a = Math.atan2(y2 - y, x2 - x) + (i % 44 ? 1 : -1) * 0.9;
        r.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7 + rnd() * 3, 2.6, a, TONE.stem);
    }
    const cells = toBraille(r, cols, rows);
    return { id: 'flourish', cols, rows, braille: true, cells: growthOrder(cells, [bottom[0] / 2, bottom[1] / 4]) };
}

function vine() {
    // braille 120 cols × 50 rows → 240 × 200 px, landscape.
    // A vine with curls on the left, an arc across the top carrying three blossom clusters,
    // and a leafy runner along the bottom.
    const cols = 120, rows = 50, r = new Raster(cols * 2, rows * 4);
    const base = [18, 196];
    const rnd = mulberry32(21);
    const path = (...segs) => segs.flatMap((s, i) => (i ? bezier(...s).slice(1) : bezier(...s)));

    const climb = path([base, [40, 172], [4, 134], [30, 104]], [[30, 104], [52, 76], [40, 54], [82, 48]]);
    const arc = path([[82, 48], [114, 42], [124, 72], [156, 66]], [[156, 66], [186, 60], [196, 40], [234, 46]]);
    const runner = path([climb[120], [80, 150], [140, 116], [186, 140]], [[186, 140], [208, 152], [222, 150], [232, 138]]);
    r.stroke(climb, (t) => 3 - t * 1.2, TONE.stem);
    r.stroke(arc, (t) => 2 - t * 0.6, TONE.stem);
    r.stroke(runner, (t) => 2 - t * 0.6, TONE.stem);

    // curls, each sprouting from the vine
    const curl = (from, cx, cy, r0, a0, turns, w) => {
        const sp = spiral(cx, cy, r0, 2.5, a0, turns);
        // join the spiral along its own tangent so the stalk flows into the curl without a corner
        const tx = sp[0][0] - sp[3][0], ty = sp[0][1] - sp[3][1], tl = Math.hypot(tx, ty) || 1;
        const reach = Math.hypot(sp[0][0] - from[0], sp[0][1] - from[1]) * 0.45;
        r.stroke(bezier(from, [lerp(from[0], sp[0][0], 0.4), lerp(from[1], sp[0][1], 0.4)], [sp[0][0] + (tx / tl) * reach, sp[0][1] + (ty / tl) * reach], sp[0], 60), w, TONE.stem);
        r.stroke(sp, (t) => w - t * (w - 1.1), TONE.stem);
    };
    curl(climb[40], 56, 168, 17, Math.PI * 0.5, -1.45, 1.8);
    curl(climb[170], 12, 84, 11, Math.PI * 0.1, 1.35, 1.6);
    curl(climb[330], 30, 26, 9, Math.PI * 1.6, 1.3, 1.5);
    curl(arc[150], 124, 92, 8, Math.PI * 1.4, 1.25, 1.4);
    curl(runner[380], 226, 118, 8, Math.PI * 1.1, 1.2, 1.4);

    // slender pointed leaves that arch along their length, like tulip and lily foliage
    const leaf = (x, y, len, ang, w = 4.4) => {
        const bend = (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.25);
        r.paint(blade(r, [x, y], ang - bend / 2, len, w * 1.15, bend, { blunt: 0.15, peak: 0.4 }).m, TONE.leaf);
    };
    [[70, -2.4], [200, 0.4], [260, -2.6], [360, -0.5]].forEach(([i, a]) => {
        const [x, y] = climb[Math.min(i, climb.length - 1)];
        leaf(x, y, 17 + rnd() * 4, a + (rnd() - 0.5) * 0.3);
    });
    [[60, 1.2], [320, 1.0]].forEach(([i, a]) => { const [x, y] = arc[i]; leaf(x, y, 14 + rnd() * 3, a, 3.6); });
    [[60, -1.1], [130, 1.3], [200, -1.3], [270, 1.2], [330, -1.0]].forEach(([i, a]) => { const [x, y] = runner[i]; leaf(x, y, 16 + rnd() * 4, a + (rnd() - 0.5) * 0.4, 4); });

    // stalks from the vine to each bloom, drawn before the blooms so the blooms sit in front
    const stalk = (from, to, w = 1.2) => r.stroke(bezier(from, [from[0], from[1] - 10], [to[0], to[1] + 10], to, 50), w, TONE.stem);
    const nearOn = (path, p) => path.reduce((a, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? q : a));

    // buds nodding off the runner
    const b1 = runner[160], b2 = runner[300];
    stalk(b1, [b1[0] + 4, b1[1] - 10], 1.2); bud(r, [b1[0] + 4, b1[1] - 10], -1.25, 14, 7);
    stalk(b2, [b2[0] + 6, b2[1] + 8], 1.2); bud(r, [b2[0] + 6, b2[1] + 8], 0.9, 13, 6.5, { bend: -0.25 });

    // the three blooms along the top: a lily, a little bunch of tulips, a lily
    // (each carries a small cluster of centre glyphs; the hero groups petals around them)
    const L1 = [76, 46], T = [146, 46], L3 = [206, 46];
    stalk(nearOn(climb.concat(arc), [L1[0], L1[1] + 22]), L1, 1.2);
    stalk(nearOn(arc, [L3[0], L3[1] + 22]), L3, 1.2);
    const tb = nearOn(arc, [T[0], T[1] + 20]);
    const tulips = [[[T[0] - 14, T[1] - 6], -1.85, 21, 12], [[T[0] + 14, T[1] - 4], -1.3, 19, 11], [[T[0], T[1] - 12], -1.57, 24, 13]];
    for (const [p] of tulips) stalk(tb, p, 1.2);
    stalk(tb, [T[0] + 30, T[1] - 14], 1.2);
    bud(r, [T[0] + 30, T[1] - 14], -1.0, 13, 7);
    for (const [p, a, h, w] of tulips) tulipBloom(r, p, a, h, w);
    lilyBloom(r, L1, 22, { tilt: 0.72, rot: -0.2, rnd });
    lilyBloom(r, L3, 21, { tilt: 0.72, rot: 0.2, rnd });
    // a lily bud beside the right-hand bloom
    const lb = nearOn(arc, [L3[0] + 18, L3[1] + 14]);
    stalk(lb, [L3[0] + 20, L3[1] - 2], 1.2);
    bud(r, [L3[0] + 20, L3[1] - 2], -0.75, 15, 7);
    const cells = toBraille(r, cols, rows);
    return { id: 'vine', cols, rows, braille: true, cells: growthOrder(cells, [base[0] / 2, base[1] / 4]) };
}

function lily(cols) {
    // Drawn in a 160 × 180 visual space; each cell is 1 wide × 2 tall (glyph aspect).
    const W = 160, H = 180, rows = Math.round(cols * (H / W) / 2);
    const step = W / cols;
    const r = new Raster(W, H);
    const rnd = mulberry32(11);
    // gaps are 1 col wide but 2 px tall, because each text row samples every second pixel
    const gap = { gx: 1, gy: 2 };
    // a tall stem with a gentle S, the bloom at the top facing up and to the left
    const stem = bezier([84, 179], [90, 140], [70, 110], [74, 66], 300);
    r.stroke(stem, (t) => 2.6 - t * 0.8, TONE.stem);
    // a bud on its own stalk to the right
    const fork = stem[205]; // stem runs from the ground (index 0) up to the bloom (300)
    r.stroke(bezier(fork, [fork[0] + 12, fork[1] - 6], [108, 80], [112, 64], 120), 1.8, TONE.stem);
    // long lance leaves alternating up the stem, arching outward, shorter toward the top
    const leaves = [
        [18, -1, 62, 8], [42, 1, 58, 8], [72, -1, 52, 7.5], [100, 1, 46, 7], [132, -1, 40, 6.5], [162, 1, 34, 6], [192, -1, 28, 5.5], [232, 1, 22, 4.5],
    ];
    for (const [i, side, len, w] of leaves) {
        const [x, y] = stem[i];
        const ang = side < 0 ? -Math.PI + 0.62 + rnd() * 0.15 : -0.62 - rnd() * 0.15;
        // positive curl turns a right-hand leaf clockwise, so both sides droop outward at the tip
        r.paint(blade(r, [x, y], ang, len, w, side * 0.85, { blunt: 0.35, peak: 0.3 }).m, TONE.leaf, gap.gx, gap.gy);
    }
    r.stroke(stem, (t) => 2.6 - t * 0.8, TONE.stem); // the stem stays in front of the leaf bases
    bud(r, [112, 64], -1.15, 28, 10, { ...gap, bend: 0.2 });
    lilyBloom(r, [74, 62], 48, { ...gap, tilt: 0.75, rot: -0.15, rnd, speckle: 0.04 });

    const cells = [];
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            // sample the middle of the cell
            const v = r.get(Math.floor((col + 0.5) * step), Math.floor((row + 0.5) * step * 2));
            if (v >= 0) cells.push({ x: col, y: row, code: 64, tone: v });
        }
    return { id: cols === 160 ? 'lily' : 'lily-sm', cols, rows, braille: false, cells: growthOrder(cells, [cols / 2, rows - 1]) };
}

// ---------- originals win over placeholders ----------
function fromTxt(id, braille, seed) {
    const file = join(rawDir, `${id}.original.txt`);
    if (!existsSync(file)) return null;
    const lines = readFileSync(file, 'utf8').replace(/\s+$/, '').split('\n');
    const cells = [];
    lines.forEach((line, y) => [...line].forEach((ch, x) => {
        const cp = ch.codePointAt(0);
        if (braille && cp > 0x2800 && cp <= 0x28ff) cells.push({ x, y, code: cp - 0x2800, tone: TONE.stem });
        if (!braille && ch !== ' ') cells.push({ x, y, code: 64, tone: TONE.leaf });
    }));
    const cols = Math.max(...lines.map((l) => [...l].length));
    return { id, cols, rows: lines.length, braille, cells: growthOrder(cells, seed(cols, lines.length)) };
}

// Dot grids traced from reference artwork (src/art/source/<id>.dots.txt): one character per dot,
// P petal · L leaf · S stem · A centre · '.' empty. Encoded to braille, 2×4 dots per character.
const TONE_OF = { S: TONE.stem, L: TONE.leaf, P: TONE.petal, A: TONE.center };
function readDots(id) {
    const file = join(root, 'src/art/source', `${id}.dots.txt`);
    if (!existsSync(file)) return null;
    return readFileSync(file, 'utf8').replace(/\s+$/, '').split(/\r?\n/);
}
function fromDots(id, seed) {
    const lines = readDots(id);
    if (!lines) return null;
    const w = Math.max(...lines.map((l) => l.length)), h = lines.length;
    const r = new Raster(w + (w % 2), h + ((4 - (h % 4)) % 4));
    lines.forEach((line, y) => [...line].forEach((ch, x) => { if (ch in TONE_OF) r.set(x, y, TONE_OF[ch]); }));
    const cols = r.w / 2, rows = r.h / 4;
    return { id, cols, rows, braille: true, cells: growthOrder(toBraille(r, cols, rows), seed(cols, rows)) };
}

const pieces = [
    // hero frame 1 grows up from the bottom of the swirl; frame 2 blooms out from the heart of the flower
    fromDots('flourish', (c, r) => [c * 0.45, r - 1]) ?? fromTxt('flourish', true, (c, r) => [c * 0.35, r - 1]) ?? flourish(),
    fromDots('vine', (c, r) => [c * 0.52, r * 0.55]) ?? fromTxt('vine', true, (c, r) => [2, r - 1]) ?? vine(),
    fromTxt('lily', false, (c, r) => [c / 2, r - 1]) ?? lily(160),
    lily(100),
];

const out = {};
for (const p of pieces) {
    // trim fully empty rows top and bottom (keep the left margin so frames share an origin)
    const minY = Math.min(...p.cells.map((c) => c.y)), maxY = Math.max(...p.cells.map((c) => c.y));
    for (const c of p.cells) c.y -= minY;
    p.rows = maxY - minY + 1;
    // raw text
    const grid = Array.from({ length: p.rows }, () => Array(p.cols).fill(p.braille ? '⠀' : ' '));
    for (const c of p.cells) grid[c.y][c.x] = p.braille ? String.fromCodePoint(0x2800 + c.code) : '@';
    writeFileSync(join(rawDir, `${p.id}.txt`), grid.map((r) => (p.braille ? r.join('') : r.join('').replace(/\s+$/, ''))).join('\n') + '\n');
    // compact glyph list
    const g = [];
    for (const c of p.cells) g.push(c.x, c.y, c.code, Math.round(c.order * 1000), c.tone);
    out[p.id] = { id: p.id, cols: p.cols, rows: p.rows, braille: p.braille, g };
    console.log(`${p.id.padEnd(9)} ${p.cols}×${p.rows}  ${p.cells.length} glyphs`);
}
writeFileSync(join(root, 'src/art/art.json'), JSON.stringify(out));
console.log('wrote src/art/art.json');

// ---------- the nav mark + favicon ----------
// Traced from reference artwork (src/art/source/mark.dots.txt). Each dot gets a delay from a
// growth flood up from the base of the stem, so the mark stitches itself in like it is growing.
{
    const lines = readDots('mark');
    const w = Math.max(...lines.map((l) => l.length)), h = lines.length;
    const cells = [];
    lines.forEach((line, y) => [...line].forEach((ch, x) => { if (ch in TONE_OF) cells.push({ x, y, tone: TONE_OF[ch] }); }));
    // order flood counts rows double (glyph aspect); undo that for this square-dot grid by halving y
    const ordered = growthOrder(cells.map((c) => ({ ...c, y2: c.y, y: c.y / 2 })), [w / 2, (h - 1) / 2]);
    const dots = ordered.map((c) => [c.x, c.y2, c.tone, Math.round(c.order * 1500)]);
    writeFileSync(join(root, 'src/components/lily-mark.json'), JSON.stringify({ w, h, dots }));
    const fill = ['#6E5F68', '#7E9070', '#C9828A', '#E8C97A'];
    const side = Math.max(w, h), ox = (side - w) / 2;
    writeFileSync(join(root, 'public/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}">${dots.map(([x, y, t]) => `<circle cx="${x + ox + 0.5}" cy="${y + 0.5}" r=".5" fill="${fill[t]}"/>`).join('')}</svg>\n`);
    console.log(`mark      ${w}×${h}  ${dots.length} dots (+ favicon.svg)`);
}
