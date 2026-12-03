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
    r.stroke(climb, (t) => 6 - t * 2.4, TONE.stem);
    r.stroke(arc, (t) => 3.8 - t * 1.6, TONE.stem);
    r.stroke(runner, (t) => 3.6 - t * 2, TONE.stem);

    // curls, each sprouting from the vine
    const curl = (from, cx, cy, r0, a0, turns, w) => {
        const sp = spiral(cx, cy, r0, 2.5, a0, turns);
        r.stroke(bezier(from, [from[0] + (sp[0][0] - from[0]) * 0.3, from[1] - 5], [sp[0][0], sp[0][1] + 5], sp[0], 40), w, TONE.stem);
        r.stroke(sp, (t) => w - t * (w - 1.4), TONE.stem);
    };
    curl(climb[40], 56, 170, 17, Math.PI * 0.9, 1.45, 3.2);
    curl(climb[170], 12, 84, 11, Math.PI * 0.1, 1.35, 2.6);
    curl(climb[330], 30, 26, 9, Math.PI * 1.6, 1.3, 2.2);
    curl(arc[150], 124, 92, 8, Math.PI * 1.4, 1.25, 1.9);
    curl(runner[380], 226, 118, 8, Math.PI * 1.1, 1.2, 1.8);

    // pointed leaves with a midrib gap
    const leaf = (x, y, len, ang, w = 4.4) => {
        const pts = [];
        for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push([x + Math.cos(ang) * len * t, y + Math.sin(ang) * len * t]); }
        r.stroke(pts, (t) => w * 2 * Math.pow(Math.sin(Math.PI * t), 0.9), TONE.leaf);
        for (let i = 12; i < 48; i++) r.clear(pts[i][0], pts[i][1]);
    };
    [[70, -2.4], [200, 0.4], [260, -2.6], [360, -0.5]].forEach(([i, a]) => {
        const [x, y] = climb[Math.min(i, climb.length - 1)];
        leaf(x, y, 15 + rnd() * 4, a + (rnd() - 0.5) * 0.3);
    });
    [[60, 1.2], [220, 1.9], [320, 1.0]].forEach(([i, a]) => { const [x, y] = arc[i]; leaf(x, y, 12 + rnd() * 3, a, 3.6); });
    [[60, -1.1], [130, 1.3], [200, -1.3], [270, 1.2], [330, -1.0]].forEach(([i, a]) => { const [x, y] = runner[i]; leaf(x, y, 14 + rnd() * 4, a + (rnd() - 0.5) * 0.4, 4); });
    // a few small blooms along the runner
    const flower = (cx, cy, rad) => {
        for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 - Math.PI / 2 + rnd() * 0.2;
            r.ellipse(cx + Math.cos(a) * rad * 0.95, cy + Math.sin(a) * rad * 0.95, rad * 0.72, rad * 0.46, a, TONE.petal);
        }
        r.disc(cx, cy, rad * 0.36, TONE.center);
    };
    flower(runner[160][0], runner[160][1] - 9, 5);
    flower(runner[300][0] + 2, runner[300][1] + 9, 4.5);

    // three blossom clusters along the top
    const clusters = [[78, 22], [146, 20], [212, 24]];
    for (const [cx, cy] of clusters) {
        const near = arc.concat(climb).reduce((a, p) => (Math.hypot(p[0] - cx, p[1] - cy - 22) < Math.hypot(a[0] - cx, a[1] - cy - 22) ? p : a));
        for (const [dx, dy] of [[0, 0], [-15, 10], [14, 11]]) r.stroke(bezier(near, [near[0], near[1] - 8], [cx + dx, cy + dy + 10], [cx + dx, cy + dy], 40), 1.6, TONE.stem);
        flower(cx, cy, 10);
        flower(cx - 15, cy + 10, 6.5);
        flower(cx + 14, cy + 11, 6);
        r.ellipse(cx - 7, cy - 14, 2.4, 3.8, 0.3, TONE.petal);
        r.ellipse(cx + 9, cy - 13, 2.2, 3.4, -0.4, TONE.petal);
    }
    const cells = toBraille(r, cols, rows);
    return { id: 'vine', cols, rows, braille: true, cells: growthOrder(cells, [base[0] / 2, base[1] / 4]) };
}

function lily(cols) {
    // Drawn in a 160 × 180 visual space; each cell is 1 wide × 2 tall (glyph aspect).
    const W = 160, H = 180, rows = Math.round(cols * (H / W) / 2);
    const step = W / cols;
    const r = new Raster(W, H);
    const cx = 80, cy = 62;
    // stem
    r.stroke(bezier([80, 179], [83, 140], [77, 110], [cx, cy + 6]), 3.2, TONE.stem);
    // long leaves, tapering
    const leaf = (p0, p1, p2, p3, wmax) => r.stroke(bezier(p0, p1, p2, p3, 260), (t) => wmax * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7), TONE.leaf);
    leaf([78, 178], [60, 150], [30, 130], [12, 92], 11);
    leaf([82, 178], [100, 150], [128, 140], [150, 108], 10);
    leaf([79, 172], [70, 160], [52, 150], [40, 132], 6);
    // six open petals, tips curling outward
    const petals = [[-172, 50], [-138, 56], [-104, 60], [-76, 60], [-42, 56], [-8, 50]];
    for (const [deg, len] of petals) {
        const a0 = (deg * Math.PI) / 180, side = Math.sign(deg + 90) || 1;
        const pts = [], N = 160;
        for (let i = 0; i <= N; i++) {
            const t = i / N, a = a0 + side * 0.55 * t * t;
            const d = len * t;
            pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9]);
        }
        r.stroke(pts, (t) => 15 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.75), TONE.petal);
        // midrib: a thin gap down the petal so the bloom reads as separate petals
        for (let i = 25; i < 125; i++) r.clear(pts[i][0], pts[i][1]);
    }
    // stamens with anthers
    for (const dx of [-14, -6, 4, 12]) {
        const tip = [cx + dx, cy - 30 - Math.abs(dx) * 0.2];
        r.stroke(bezier([cx, cy], [cx + dx * 0.3, cy - 12], [tip[0], tip[1] + 10], tip, 60), 1.4, TONE.center);
        r.ellipse(tip[0], tip[1] - 2, 3.4, 2.2, 0.3, TONE.center);
    }
    r.disc(cx, cy, 6, TONE.center);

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

const pieces = [
    fromTxt('flourish', true, (c, r) => [c * 0.35, r - 1]) ?? flourish(),
    fromTxt('vine', true, (c, r) => [2, r - 1]) ?? vine(),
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
