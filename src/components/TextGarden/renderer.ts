// Canvas + glyph atlas. Each (character × colour) is rasterised once into its own tile and
// blitted with drawImage; fillText is never called per glyph per frame.
import type { Layout } from './art';

export type ColorKey = 'ink' | 'stem' | 'leaf' | 'petal' | 'center' | 'lilac' | 'blush';
export const TONE_KEY: ColorKey[] = ['stem', 'leaf', 'petal', 'center'];

const BRAILLE_BASE = 0x2800;
// braille dot positions within a 2×4 cell, matching the bit layout in build-art.mjs
const DOTS: [number, number, number][] = [
    [0x01, 0, 0], [0x02, 0, 1], [0x04, 0, 2], [0x40, 0, 3],
    [0x08, 1, 0], [0x10, 1, 1], [0x20, 1, 2], [0x80, 1, 3],
];

function readColors(): Record<ColorKey, string> & { faint: string; dark: boolean } {
    const cs = getComputedStyle(document.documentElement);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    const dark = cs.colorScheme.includes('dark');
    return {
        ink: v('--ink'),
        stem: v('--ink-soft'),
        leaf: dark ? v('--sage') : v('--sage-deep'),
        petal: dark ? v('--blush') : v('--blush-deep'),
        center: v('--butter'),
        lilac: v('--lilac'),
        blush: v('--blush'),
        faint: v('--ink-faint'),
        dark,
    };
}

export class Renderer {
    ctx: CanvasRenderingContext2D;
    dpr = 1;
    L!: Layout;
    private tiles = new Map<string, HTMLCanvasElement | OffscreenCanvas>();
    private colors = readColors();
    private tw = 0; private th = 0; // tile size in CSS px

    constructor(public canvas: HTMLCanvasElement) {
        this.ctx = canvas.getContext('2d', { alpha: true })!;
    }

    setLayout(L: Layout) {
        this.L = L;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.round(L.W * this.dpr);
        this.canvas.height = Math.round(L.H * this.dpr);
        this.tw = L.cw * 1.8;
        this.th = L.ch * 1.4;
        this.tiles.clear();
    }

    refreshColors() {
        this.colors = readColors();
        this.tiles.clear();
    }

    private tile(code: number, braille: boolean, color: ColorKey, glow: boolean) {
        const key = `${braille ? 'b' : 'c'}${code}|${color}|${glow ? 1 : 0}`;
        let t = this.tiles.get(key);
        if (t) return t;
        const w = Math.ceil(this.tw * this.dpr), h = Math.ceil(this.th * this.dpr);
        t = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
        const g = t.getContext('2d') as CanvasRenderingContext2D;
        g.scale(this.dpr, this.dpr);
        const { cw, ch } = this.L;
        const cx = this.tw / 2, cy = this.th / 2;
        const fill = this.colors[color];
        if (glow) { g.shadowColor = this.colors.center; g.shadowBlur = 4; }
        if (braille) {
            g.fillStyle = fill;
            const r = cw * 0.21;
            for (const [bit, dx, dy] of DOTS) {
                if (!(code & bit)) continue;
                g.beginPath();
                g.arc(cx + (dx - 0.5) * cw * 0.5, cy + (dy - 1.5) * ch * 0.25, r, 0, Math.PI * 2);
                g.fill();
            }
        } else {
            g.font = `300 ${ch}px "Geist Mono Variable", ui-monospace, monospace`;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            const s = String.fromCodePoint(code);
            if (color === 'center' && !this.colors.dark) {
                g.lineWidth = 1;
                g.strokeStyle = this.colors.faint;
                g.strokeText(s, cx, cy);
            }
            g.fillStyle = fill;
            g.fillText(s, cx, cy);
        }
        this.tiles.set(key, t);
        return t;
    }

    clear() {
        const c = this.ctx;
        c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        c.clearRect(0, 0, this.L.W, this.L.H);
    }

    /** Draw one glyph centred at (x, y). `code` is braille bits when `braille`, else a code point. */
    glyph(x: number, y: number, code: number, braille: boolean, color: ColorKey, alpha: number, scale = 1, glow = false) {
        if (alpha <= 0.01) return;
        const t = this.tile(code, braille, color, glow);
        const w = this.tw * scale, h = this.th * scale;
        this.ctx.globalAlpha = alpha > 1 ? 1 : alpha;
        this.ctx.drawImage(t as CanvasImageSource, x - w / 2, y - h / 2, w, h);
    }
}

export const BRAILLE = BRAILLE_BASE;
