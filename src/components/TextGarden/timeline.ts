// DESIGN.md §4 sequence. Pure numbers and easing; no DOM.

export const T = {
    fadeIn: 0,
    grow: 300, growDur: 2200,
    hold: 2700, holdDur: 600,
    morph: 3300, morphDur: 2000, morphStagger: 500,
    vineHold: 5300, vineHoldDur: 700,
    gather: 6000, gatherDur: 2400, gatherStagger: 500, gatherExtrasAt: 400,
    bloom: 8400, bloomDur: 1200,
    idle: 9600,
    appear: 240, flicker: 60,
} as const;

/** Text column fades up when the art reaches this point (§4 layout: "after the lily has started blooming"). */
export const TEXT_AT = T.vineHold;

export type Phase = 'grow' | 'morph' | 'gather' | 'idle';
export function phaseAt(t: number): Phase {
    if (t < T.morph) return 'grow';
    if (t < T.gather) return 'morph';
    if (t < T.idle) return 'gather';
    return 'idle';
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
// --ease-petal: cubic-bezier(0.22, 1, 0.36, 1), approximated by a fast-out curve
export const easePetal = (t: number) => 1 - Math.pow(1 - t, 3.2);
// --ease-breathe: in-out sine
export const easeBreathe = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** Per-tone bloom delay (stem first, leaf +150, petal +300, centre +600). */
export const BLOOM_DELAY = [0, 150, 300, 600];
export const BLOOM_FADE = 600;
export function bloomWeight(t: number, tone: number) {
    return easePetal(clamp01((t - T.bloom - BLOOM_DELAY[tone]) / BLOOM_FADE));
}

/** Glyph appearing at time t0: opacity 0→1 and scale 0.4→1 over 240ms. */
export function appear(t: number, t0: number) {
    const a = easePetal(clamp01((t - t0) / T.appear));
    return { alpha: a, scale: 0.4 + 0.6 * a, flicker: t - t0 < T.flicker };
}
