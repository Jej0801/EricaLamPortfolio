// Pairing between frames and the curved paths glyphs travel on (DESIGN.md §4 steps 4 and 6).
import type { Piece } from './art';

/** Indices of a piece sorted by growth order. */
export function byOrder(p: Piece): Uint32Array {
    const idx = Array.from({ length: p.n }, (_, i) => i);
    idx.sort((a, b) => p.order[a] - p.order[b]);
    return Uint32Array.from(idx);
}

/**
 * For each target glyph, the source glyph it travels from. Both sets are ranked by order and
 * matched rank-to-rank, so early (stem-base) glyphs feed early glyphs. When targets outnumber
 * sources, several targets spawn from the same source. Returns the sources nobody uses (surplus).
 */
export function pairByOrder(src: Piece, dst: Piece) {
    const s = byOrder(src), d = byOrder(dst);
    const from = new Uint32Array(dst.n);
    const used = new Uint8Array(src.n);
    for (let r = 0; r < dst.n; r++) {
        const si = s[Math.min(src.n - 1, Math.floor((r / dst.n) * src.n))];
        from[d[r]] = si;
        used[si] = 1;
    }
    const surplus: number[] = [];
    for (let i = 0; i < src.n; i++) if (!used[i]) surplus.push(i);
    return { from, surplus };
}

/**
 * Gather: each source glyph claims one destination glyph (spread evenly through the destination's
 * order); unclaimed destination glyphs grow in on their own. Returns dst → src (or -1).
 */
export function gather(src: Piece, dst: Piece) {
    const s = byOrder(src), d = byOrder(dst);
    const fromSrc = new Int32Array(dst.n).fill(-1);
    for (let r = 0; r < src.n; r++) {
        const di = d[Math.min(dst.n - 1, Math.floor((r / src.n) * dst.n))];
        fromSrc[di] = s[r];
    }
    return fromSrc;
}

/** Point on a quadratic bézier whose control point sits `bend` px off the chord's midpoint. */
export function curve(x0: number, y0: number, x1: number, y1: number, t: number, bend = 30): [number, number] {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
}
