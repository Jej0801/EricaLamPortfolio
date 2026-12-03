// The text garden (DESIGN.md §4): flourish grows → morphs into the vine → gathers into the lily →
// blooms → breathes. One canvas, glyph atlas, 30fps idle, paused off-screen.
import { loadPiece, makeLayout, positions, TONE } from './art';
import { pairByOrder, curve } from './morph';
import { T, TEXT_AT, appear, bloomWeight, clamp01, easePetal } from './timeline';
import { IdleLife, breatheScale, petalDy, driftState } from './idle';
import { Wind } from './wind';
import { Renderer, TONE_KEY, type ColorKey } from './renderer';

const SPARK = 0x2727;    // ✧
const FLOWER = 0x273f;   // ✿

type Pos = { x: Float32Array; y: Float32Array };
interface Burst { x: number; y: number; vx: number; vy: number; t0: number; code: number }

export function reducedMotion() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduced';
}

export async function mountGarden(root: HTMLElement) {
    const canvas = root.querySelector('canvas')!;
    const replay = root.querySelector<HTMLButtonElement>('.garden-replay');
    const F = loadPiece('flourish'), V = loadPiece('vine');
    const maxCols = Math.max(F.cols, V.cols), maxRows = Math.max(F.rows, V.rows);
    const maxN = Math.max(F.n, V.n);
    const m1 = pairByOrder(F, V);
    const seedOf = (p: { n: number; order: Float32Array }) => { let s = 0; for (let i = 1; i < p.n; i++) if (p.order[i] < p.order[s]) s = i; return s; };
    const f0 = seedOf(F), v0 = seedOf(V);
    const petals: number[] = [];
    for (let i = 0; i < V.n; i++) if (V.tone[i] >= TONE.petal) petals.push(i);

    const r = new Renderer(canvas);
    const life = new IdleLife(petals);
    const wind = new Wind(maxN);
    const bx = new Float32Array(maxN), by = new Float32Array(maxN); // base positions this frame
    let fp: Pos, vp: Pos;
    let vCluster = new Int16Array(V.n).fill(-1);
    let clusters: [number, number][] = [];

    function layout() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return false;
        r.setLayout(makeLayout(rect.width, rect.height, maxCols, maxRows));
        fp = positions(F, r.L); vp = positions(V, r.L);
        // the vine's blooms and buds: flood-fill touching petal/centre glyphs (within 2 cells) into
        // clusters, each pulsing about its own middle
        const cellOf = new Map<number, number>();
        for (let i = 0; i < V.n; i++) if (V.tone[i] >= TONE.petal) cellOf.set(V.row[i] * 4096 + V.col[i], i);
        vCluster = new Int16Array(V.n).fill(-1);
        clusters = [];
        for (const start of cellOf.values()) {
            if (vCluster[start] >= 0) continue;
            const c = clusters.length, q = [start];
            vCluster[start] = c;
            let sx = 0, sy = 0;
            for (let k = 0; k < q.length; k++) {
                const i = q[k];
                sx += vp.x[i]; sy += vp.y[i];
                for (let dy = -2; dy <= 2; dy++)
                    for (let dx = -2; dx <= 2; dx++) {
                        const j = cellOf.get((V.row[i] + dy) * 4096 + V.col[i] + dx);
                        if (j !== undefined && vCluster[j] < 0) { vCluster[j] = c; q.push(j); }
                    }
            }
            clusters.push([sx / q.length, sy / q.length]);
        }
        return true;
    }

    const flick = (i: number, age: number) => (((i * 73 + Math.floor(age / 30) * 151) & 255) | 1);
    const hash = (i: number) => ((i * 2654435761) >>> 0) / 4294967296;

    // ---------- frame ----------
    let phase = '';
    function frame(t: number, now: number, dt: number, idleSince: number, live: boolean) {
        r.clear();
        const ph = t < T.morph ? 'grow' : 'vine';
        if (ph !== phase) { wind.resize(maxN); phase = ph; }

        if (ph === 'grow') {
            let s = 1;
            if (t >= T.hold) s = 1 + 0.012 * Math.sin((Math.PI * (t - T.hold)) / T.holdDur);
            const ox = fp.x[f0], oy = fp.y[f0];
            for (let i = 0; i < F.n; i++) { bx[i] = ox + (fp.x[i] - ox) * s; by[i] = oy + (fp.y[i] - oy) * s; }
            if (live) wind.step(dt, F.n, bx, by);
            for (let i = 0; i < F.n; i++) {
                const t0 = T.grow + F.order[i] * T.growDur;
                if (t < t0) continue;
                const a = appear(t, t0);
                const near = wind.near(bx[i], by[i]);
                r.glyph(bx[i] + wind.ox[i], by[i] + wind.oy[i], a.flicker ? flick(i, t - t0) : F.code[i], true,
                    near ? TONE_KEY[F.tone[i]] : 'ink', a.alpha, a.scale);
            }
            return;
        }

        // morph into the vine, then bloom and idle on it
        const idle = t >= T.idle;
        const s = idle ? breatheScale(now - idleSince) : 1;
        const pulse = t >= T.bloom && t < T.bloom + T.pulseDur ? 1 + 0.06 * Math.sin((Math.PI * (t - T.bloom)) / T.pulseDur) : 1;
        const ox = vp.x[v0], oy = vp.y[v0];
        for (let j = 0; j < V.n; j++) {
            const src = m1.from[j];
            const e = easePetal(clamp01((t - T.morph - V.order[j] * T.morphStagger) / (T.morphDur - T.morphStagger)));
            let [x, y] = e < 1 ? curve(fp.x[src], fp.y[src], vp.x[j], vp.y[j], e) : [vp.x[j], vp.y[j]];
            const c = vCluster[j];
            if (pulse !== 1 && c >= 0) { x = clusters[c][0] + (x - clusters[c][0]) * pulse; y = clusters[c][1] + (y - clusters[c][1]) * pulse; }
            if (idle) {
                x = ox + (x - ox) * s; y = oy + (y - oy) * s;
                if (V.tone[j] === TONE.petal) y += petalDy(now, V.col[j]);
            }
            bx[j] = x; by[j] = y;
        }
        if (live) wind.step(dt, V.n, bx, by);
        for (let j = 0; j < V.n; j++) {
            const src = m1.from[j], tone = V.tone[j];
            const e = easePetal(clamp01((t - T.morph - V.order[j] * T.morphStagger) / (T.morphDur - T.morphStagger)));
            const code = e < 0.5 ? F.code[src] : V.code[j];
            let a = 1;
            if (idle) a *= life.presence(j, now);
            const x = bx[j] + wind.ox[j], y = by[j] + wind.oy[j];
            if (life.sparkle?.i === j) { r.glyph(x, y, SPARK, false, 'lilac', a); continue; }
            const w = idle ? 1 : bloomWeight(t, tone);
            const tint = TONE_KEY[tone];
            if (w < 1) r.glyph(x, y, code, true, wind.near(x, y) ? tint : 'ink', a * (1 - w));
            if (w > 0) r.glyph(x, y, code, true, tint, a * w, 1, tone === TONE.center);
        }
        if (t < T.bloom) {
            // surplus flourish glyphs fall away like petals
            const u = easePetal(clamp01((t - T.morph) / T.morphDur));
            for (const i of m1.surplus) {
                const d = 12 + hash(i) * 28;
                r.glyph(fp.x[i] + d * u, fp.y[i] + d * u, F.code[i], true, 'ink', 1 - u);
            }
        }
        for (const d of life.drifts) {
            const st = driftState(d, now);
            r.glyph(st.x, st.y, V.code[d.i], true, 'petal', st.alpha);
        }
    }

    // ---------- click petals ----------
    const bursts: Burst[] = [];
    function burst(x: number, y: number, now: number) {
        const n = 6 + Math.floor(Math.random() * 5);
        for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2, v = 80 + Math.random() * 110;
            bursts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: now, code: Math.random() < 0.5 ? SPARK : FLOWER });
        }
    }
    function drawBursts(now: number, dt: number) {
        for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i], age = now - b.t0;
            if (age > 1800) { bursts.splice(i, 1); continue; }
            b.vy += 240 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.985;
            r.glyph(b.x, b.y, b.code, false, 'blush', 1 - age / 1800);
        }
    }

    // ---------- loop ----------
    await document.fonts.load('300 16px "Geist Mono Variable"').catch(() => {});
    await document.fonts.ready;
    if (!layout()) await new Promise((res) => requestAnimationFrame(res)).then(layout);

    let start = 0, raf = 0, last = 0, idleSince = 0, visible = true, pausedAt = 0;
    let textSent = false, idleSent = false, staticMode = reducedMotion();

    const emit = (name: string) => root.dispatchEvent(new CustomEvent(name, { bubbles: true }));

    function drawStatic() {
        if (!layout()) return;
        wind.resize(maxN);
        frame(T.idle, 0, 0, 0, false);
    }

    function loop(ts: number) {
        raf = 0;
        if (!visible || document.hidden) { pausedAt = ts; return; }
        const t = ts - start;
        const idle = t >= T.idle;
        if (idle && ts - last < 33) { raf = requestAnimationFrame(loop); return; } // 30fps cap when idle
        const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
        last = ts;
        if (!textSent && t >= TEXT_AT) { textSent = true; emit('garden:text'); }
        if (idle && !idleSent) { idleSent = true; idleSince = ts; life.reset(ts); if (replay) replay.hidden = false; emit('garden:idle'); }
        if (idle) life.update(ts, bx, by);
        frame(t, ts, dt, idleSince, true);
        drawBursts(ts, dt);
        raf = requestAnimationFrame(loop);
    }
    const resume = () => {
        if (staticMode || raf || !visible || document.hidden) return;
        if (pausedAt) { const gap = performance.now() - pausedAt; start += gap; idleSince += gap; pausedAt = 0; }
        last = 0;
        raf = requestAnimationFrame(loop);
    };

    function play(fromGrow = false) {
        staticMode = false;
        canvas.classList.add('on');
        start = performance.now() - (fromGrow ? T.grow : 0);
        idleSent = false; pausedAt = 0; last = 0;
        if (replay) replay.hidden = true;
        wind.resize(maxN);
        if (!raf) raf = requestAnimationFrame(loop);
    }

    function goStatic() {
        staticMode = true;
        if (raf) cancelAnimationFrame(raf), (raf = 0);
        canvas.classList.add('on', 'static');
        drawStatic();
        if (replay) replay.hidden = true;
        if (!textSent) { textSent = true; emit('garden:text'); }
    }

    if (staticMode) goStatic(); else play();

    // ---------- wiring ----------
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) resume(); }, { threshold: 0.05 }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
    new ResizeObserver(() => { layout(); if (staticMode) drawStatic(); }).observe(canvas);
    const recolor = () => { r.refreshColors(); if (staticMode) drawStatic(); };
    document.addEventListener('themechange', recolor);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor);
    document.addEventListener('motionchange', () => (reducedMotion() ? goStatic() : play(true)));
    replay?.addEventListener('click', () => play(true));

    if (matchMedia('(pointer: fine)').matches) {
        canvas.addEventListener('pointermove', (e) => { wind.px = e.offsetX; wind.py = e.offsetY; wind.active = !staticMode; });
        canvas.addEventListener('pointerleave', () => { wind.active = false; });
    }
    canvas.addEventListener('click', (e) => {
        if (staticMode) return;
        burst(e.offsetX, e.offsetY, performance.now());
    });

    return { replay: () => play(true), skipText: () => { if (!textSent) { textSent = true; emit('garden:text'); } } };
}
