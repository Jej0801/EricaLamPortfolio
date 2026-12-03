// DESIGN.md §4 cursor wind: glyphs within 90px are pushed (1 − d/90)² · 14px and spring back
// on a critically damped spring (stiffness 120, damping 22).

const R = 90, PUSH = 14, K = 120, C = 22;

export class Wind {
    ox: Float32Array; oy: Float32Array; vx: Float32Array; vy: Float32Array;
    px = -1e4; py = -1e4; active = false;
    private settled = true;

    constructor(n: number) {
        this.ox = new Float32Array(n); this.oy = new Float32Array(n);
        this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    }

    resize(n: number) {
        if (n <= this.ox.length) { this.ox.fill(0); this.oy.fill(0); this.vx.fill(0); this.vy.fill(0); return; }
        Object.assign(this, new Wind(n), { px: this.px, py: this.py, active: this.active });
    }

    /** Is a point under the cursor's influence? (used to tint glyphs before the bloom) */
    near(x: number, y: number) {
        return this.active && (x - this.px) ** 2 + (y - this.py) ** 2 < R * R;
    }

    /** Returns true while anything is still moving. */
    step(dt: number, n: number, x: Float32Array, y: Float32Array) {
        if (!this.active && this.settled) return false;
        let moving = false;
        for (let i = 0; i < n; i++) {
            let tx = 0, ty = 0;
            if (this.active) {
                const dx = x[i] - this.px, dy = y[i] - this.py, d = Math.hypot(dx, dy);
                if (d < R && d > 0.01) {
                    const f = (1 - d / R) ** 2 * PUSH;
                    tx = (dx / d) * f; ty = (dy / d) * f;
                }
            }
            const ax = K * (tx - this.ox[i]) - C * this.vx[i];
            const ay = K * (ty - this.oy[i]) - C * this.vy[i];
            this.vx[i] += ax * dt; this.vy[i] += ay * dt;
            this.ox[i] += this.vx[i] * dt; this.oy[i] += this.vy[i] * dt;
            if (Math.abs(this.ox[i]) + Math.abs(this.oy[i]) + Math.abs(this.vx[i]) > 0.02) moving = true;
        }
        this.settled = !moving;
        return moving;
    }
}
