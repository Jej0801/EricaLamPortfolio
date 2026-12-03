// The text garden (DESIGN.md §4): flourish grows → morphs into the vine → gathers into the lily →
// blooms → breathes. One canvas, glyph atlas, 30fps idle, paused off-screen.
import { loadPiece, makeLayout, positions, TONE } from './art';
import { pairByOrder, gather, curve } from './morph';
import { T, TEXT_AT, appear, bloomWeight, clamp01, easePetal } from './timeline';
import { IdleLife, breatheScale, petalDy, driftState } from './idle';
import { Wind } from './wind';
import { Renderer, TONE_KEY, type ColorKey } from './renderer';

const AT = 64;           // '@'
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
    const F = loadPiece('flourish'), V = loadPiece('vine'), Lp = loadPiece('lily');
    const maxCols = Math.max(F.cols, V.cols, Lp.cols), maxRows = Math.max(F.rows, V.rows, Lp.rows);
    const maxN = Math.max(F.n, V.n, Lp.n);
    const m1 = pairByOrder(F, V);
    const m2 = gather(V, Lp);
    const seedOf = (p: { n: number; order: Float32Array }) => { let s = 0; for (let i = 1; i < p.n; i++) if (p.order[i] < p.order[s]) s = i; return s; };
    const f0 = seedOf(F), l0 = seedOf(Lp);
    const petals: number[] = [];
    for (let i = 0; i < Lp.n; i++) if (Lp.tone[i] >= TONE.petal) petals.push(i);

    const r = new Renderer(canvas);
    const life = new IdleLife(petals);
    const wind = new Wind(maxN);
    const bx = new Float32Array(maxN), by = new Float32Array(maxN); // base positions this frame
    let fp: Pos, vp: Pos, lp: Pos;
    let vCluster = new Int16Array(V.n).fill(-1);
    let clusters: [number, number][] = [];

    function layout() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width) return false;
        r.setLayout(makeLayout(rect.width, rect.height, maxCols, maxRows));
        fp = positions(F, r.L); vp = positions(V, r.L); lp = positions(Lp, r.L);
        // the vine's three blossoms: group centre glyphs by column gaps, then attach petals to the nearest
        const centres = Array.from({ length: V.n }, (_, i) => i).filter((i) => V.tone[i] === TONE.center).sort((a, b) => V.col[a] - V.col[b]);
        const groups: number[][] = [];
        for (const i of centres) {
            const g = groups[groups.length - 1];
            if (g && V.col[i] - V.col[g[g.length - 1]] <= 6) g.push(i); else groups.push([i]);
        }
        clusters = groups.map((g) => [g.reduce((s, i) => s + vp.x[i], 0) / g.length, g.reduce((s, i) => s + vp.y[i], 0) / g.length]);
        vCluster = new Int16Array(V.n).fill(-1);
        for (let i = 0; i < V.n; i++) {
            if (V.tone[i] < TONE.petal) continue;
            let best = -1, bd = Infinity;
            clusters.forEach(([x, y], c) => { const d = (vp.x[i] - x) ** 2 + (vp.y[i] - y) ** 2; if (d < bd) { bd = d; best = c; } });
            vCluster[i] = best;
        }
        return true;
    }

    const flick = (i: number, age: number) => (((i * 73 + Math.floor(age / 30) * 151) & 255) | 1);
    const hash = (i: number) => ((i * 2654435761) >>> 0) / 4294967296;

    // ---------- frame ----------
    let phase = '';
    function frame(t: number, now: number, dt: number, idleSince: number, live: boolean) {
        r.clear();
        const ph = t < T.morph ? 'grow' : t < T.gather ? 'morph' : 'lily';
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

        if (ph === 'morph') {
            const pulse = t >= T.vineHold ? 1 + 0.06 * Math.sin((Math.PI * Math.min(1, (t - T.vineHold) / T.vineHoldDur))) : 1;
            for (let j = 0; j < V.n; j++) {
                const s = m1.from[j];
                const e = easePetal(clamp01((t - T.morph - V.order[j] * T.morphStagger) / (T.morphDur - T.morphStagger)));
                let [x, y] = curve(fp.x[s], fp.y[s], vp.x[j], vp.y[j], e);
                const c = vCluster[j];
                if (pulse !== 1 && c >= 0) { x = clusters[c][0] + (x - clusters[c][0]) * pulse; y = clusters[c][1] + (y - clusters[c][1]) * pulse; }
                bx[j] = x; by[j] = y;
            }
            if (live) wind.step(dt, V.n, bx, by);
            for (let j = 0; j < V.n; j++) {
                const s = m1.from[j];
                const e = easePetal(clamp01((t - T.morph - V.order[j] * T.morphStagger) / (T.morphDur - T.morphStagger)));
                const near = wind.near(bx[j], by[j]);
                r.glyph(bx[j] + wind.ox[j], by[j] + wind.oy[j], e < 0.5 ? F.code[s] : V.code[j], true, near ? TONE_KEY[V.tone[j]] : 'ink', 1);
            }
            // surplus flourish glyphs fall away like petals
            const u = easePetal(clamp01((t - T.morph) / T.morphDur));
            for (const i of m1.surplus) {
                const d = 12 + hash(i) * 28;
                r.glyph(fp.x[i] + d * u, fp.y[i] + d * u, F.code[i], true, 'ink', 1 - u);
            }
            return;
        }

        // lily: gather → bloom → idle
        const idle = t >= T.idle;
        const s = idle ? breatheScale(now - idleSince) : 1;
        const ox = lp.x[l0], oy = lp.y[l0];
        for (let k = 0; k < Lp.n; k++) {
            const src = m2[k];
            let x = lp.x[k], y = lp.y[k];
            if (src >= 0 && t < T.idle) {
                const e = easePetal(clamp01((t - T.gather - V.order[src] * T.gatherStagger) / (T.gatherDur - T.gatherStagger)));
                [x, y] = curve(vp.x[src], vp.y[src], lp.x[k], lp.y[k], e);
            }
            if (idle) {
                x = ox + (x - ox) * s; y = oy + (y - oy) * s;
                if (Lp.tone[k] === TONE.petal) y += petalDy(now, Lp.col[k]);
            }
            bx[k] = x; by[k] = y;
        }
        if (live) wind.step(dt, Lp.n, bx, by);
        for (let k = 0; k < Lp.n; k++) {
            const src = m2[k], tone = Lp.tone[k];
            let a = 1, scale = 1, code = AT, braille = false;
            if (src >= 0) {
                const local = clamp01((t - T.gather - V.order[src] * T.gatherStagger) / (T.gatherDur - T.gatherStagger));
                if (local < 0.6) { braille = true; code = V.code[src]; }
            } else {
                const t0 = T.gather + T.gatherExtrasAt + Lp.order[k] * (T.gatherDur - T.gatherExtrasAt - T.appear);
                if (t < t0) continue;
                const ap = appear(t, t0); a = ap.alpha; scale = ap.scale;
            }
            if (idle) a *= life.presence(k, now);
            const x = bx[k] + wind.ox[k], y = by[k] + wind.oy[k];
            if (life.sparkle?.i === k) { r.glyph(x, y, SPARK, false, 'lilac', a); continue; }
            const w = idle ? 1 : bloomWeight(t, tone);
            const tint = TONE_KEY[tone];
            if (w < 1) r.glyph(x, y, code, braille, wind.near(x, y) ? tint : 'ink', a * (1 - w), scale);
            if (w > 0) r.glyph(x, y, code, braille, tint, a * w, scale, tone === TONE.center);
        }
        for (const d of life.drifts) {
            const st = driftState(d, now);
            r.glyph(st.x, st.y, AT, false, 'petal', st.alpha);
        }
    }

    // ---------- click petals ----------
    const bursts: Burst[] = [];
    function burst(x: number, y: number, now: number) {
        const n = 6 + Math.floor(Math.random() * 5);
        for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2, v = 80 + Math.random() * 110;
            bursts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: now, code: Math.random() < 0.5 ? AT : FLOWER });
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
