import { mulberry32 } from './util.js';

// ---------- §5.7 Dot-matrix wordmark ----------
(async function wordmark() {
    const svg = document.getElementById('wordmark');
    if (!svg) return;
    const text = 'Erica Lam', fontSize = 120, step = 4.5, dot = 1.3, padPx = 20;
    const key = `wordmark:${text}:${fontSize}:${step}:${dot}`;
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(key)); } catch (_) {}
    if (!cached) {
        try { await document.fonts.load(`400 ${fontSize}px "Pinyon Script"`); } catch (_) {}
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        ctx.font = `400 ${fontSize}px "Pinyon Script"`;
        const w = Math.ceil(ctx.measureText(text).width) + padPx * 2;
        const h = Math.ceil(fontSize * 1.35) + padPx * 2;
        c.width = w; c.height = h;
        ctx.font = `400 ${fontSize}px "Pinyon Script"`;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(text, padPx, padPx + fontSize);
        const data = ctx.getImageData(0, 0, w, h).data;
        let d = '';
        let row = 0;
        for (let y = 0; y < h; y += step, row++) {
            for (let x = (row % 2) * step / 2; x < w; x += step) {
                if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 110) {
                    d += `M${(x - dot).toFixed(1)} ${y.toFixed(1)}a${dot} ${dot} 0 1 0 ${2 * dot} 0a${dot} ${dot} 0 1 0 ${-2 * dot} 0`;
                }
            }
        }
        cached = { d, w, h };
        try { sessionStorage.setItem(key, JSON.stringify(cached)); } catch (_) {}
    }
    svg.setAttribute('viewBox', `0 0 ${cached.w} ${cached.h}`);
    svg.innerHTML = `<path d="${cached.d}"/>`;
})();
