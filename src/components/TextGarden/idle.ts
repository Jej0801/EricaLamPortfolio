// DESIGN.md §4 idle: breathe, sparkle, drift. State is plain data driven by a clock.

export interface Sparkle { i: number; until: number }
export interface Drift { i: number; t0: number; x: number; y: number; fall: number }

export function breatheScale(t: number) {
    // 1 → 1.012 → 1 over 6000ms
    return 1 + 0.006 * (1 - Math.cos((2 * Math.PI * t) / 6000));
}
export function petalDy(t: number, x: number) {
    return Math.sin(t / 1400 + x * 0.08) * 1.2;
}

export class IdleLife {
    sparkle: Sparkle | null = null;
    drifts: Drift[] = [];
    private nextSparkle = 0;
    private nextDrift = 0;
    constructor(private petals: number[], private rand = Math.random) {}

    reset(now: number) {
        this.sparkle = null;
        this.drifts = [];
        this.nextSparkle = now + 2500 + this.rand() * 2000;
        this.nextDrift = now + 7000 + this.rand() * 4000;
    }

    update(now: number, px: Float32Array, py: Float32Array) {
        if (!this.petals.length) return;
        if (this.sparkle && now > this.sparkle.until) this.sparkle = null;
        if (!this.sparkle && now >= this.nextSparkle) {
            const i = this.petals[Math.floor(this.rand() * this.petals.length)];
            this.sparkle = { i, until: now + 500 };
            this.nextSparkle = now + 2500 + this.rand() * 2000;
        }
        if (now >= this.nextDrift) {
            const i = this.petals[Math.floor(this.rand() * this.petals.length)];
            this.drifts.push({ i, t0: now, x: px[i], y: py[i], fall: 80 + this.rand() * 60 });
            this.nextDrift = now + 7000 + this.rand() * 4000;
        }
        this.drifts = this.drifts.filter((d) => now - d.t0 < 3000);
    }

    /** 0 = glyph hidden (detached), 1 = fully back. Replacement fades in 1s after detaching. */
    presence(i: number, now: number) {
        for (const d of this.drifts) if (d.i === i) return Math.min(1, Math.max(0, (now - d.t0 - 1000) / 600));
        return 1;
    }
}

/** Falling petal position + opacity (sway amplitude 10px, period 1.6s, fade over 3s). */
export function driftState(d: Drift, now: number) {
    const age = now - d.t0, u = Math.min(1, age / 3000);
    return {
        x: d.x + Math.sin((2 * Math.PI * age) / 1600) * 10,
        y: d.y + d.fall * (1 - Math.pow(1 - u, 2)),
        alpha: 1 - u,
    };
}
