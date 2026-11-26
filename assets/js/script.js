const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Seeded PRNG so procedural pieces look the same on every visit
function mulberry32(seed) {
    return function () {
        seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ---------- Rotating phrase in the playground ----------
const phrases = [
    'design with joy',
    'build tiny machines',
    'simulate the flow',
    'prototype bravely',
    'measure twice, cut once',
    'make engineering cute',
    'tinker & tune',
    'rest, then iterate',
];

const phraseEl = document.getElementById('phrase');
const counterEl = document.getElementById('phrase-counter');
const pad = (n) => String(n).padStart(2, '0');
let phraseIndex = 0;
let paused = false;

function showPhrase(i) {
    phraseEl.classList.add('swap');
    setTimeout(() => {
        phraseEl.textContent = phrases[i];
        phraseEl.classList.remove('swap');
    }, 300);
    counterEl.textContent = `${pad(i + 1)} / ${pad(phrases.length)}`;
}

setInterval(() => {
    if (paused) return;
    phraseIndex = (phraseIndex + 1) % phrases.length;
    showPhrase(phraseIndex);
}, 2500);

counterEl.addEventListener('click', () => {
    paused = !paused;
    counterEl.classList.toggle('paused', paused);
    counterEl.title = paused ? 'click to resume' : 'click to pause';
});

// ---------- Draggable stickers & boxes ----------
document.querySelectorAll('.draggable').forEach((el) => {
    let startX, startY, originX, originY, moved;

    el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        originX = el.offsetLeft;
        originY = el.offsetTop;
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
    });

    el.addEventListener('pointermove', (e) => {
        if (!el.hasPointerCapture(e.pointerId)) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        el.style.left = `${originX + dx}px`;
        el.style.top = `${originY + dy}px`;
    });

    const end = (e) => {
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
        el.classList.remove('dragging');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    // A drag shouldn't count as a click on linked boxes
    el.addEventListener('click', (e) => {
        if (moved) e.preventDefault();
    });
    el.addEventListener('dragstart', (e) => e.preventDefault());
});

// ---------- §4.2 Grain: render one 256px tile, tile it ----------
(function grain() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const rand = mulberry32(11);
    for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(rand() * 255);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    document.querySelector('.grain').style.backgroundImage = `url(${c.toDataURL()})`;
})();

// ---------- §5.3 Washi tape: unique torn edges per strip ----------
document.querySelectorAll('.washi').forEach((tape, n) => {
    const r = mulberry32(100 + n);
    const j = () => ((r() * 4 - 2)).toFixed(1);
    const left = [[0, 8], [4, 0], [8, 10], [3, 22], [6, 35], [1, 50], [5, 64], [2, 78], [7, 90], [3, 100]];
    const right = [[97, 100], [93, 88], [99, 76], [95, 62], [100, 50], [94, 36], [98, 22], [93, 10], [97, 0], [100, 6]];
    const pts = [...left, ...right].map(([x, y]) =>
        `${Math.min(100, Math.max(0, x + +j()))}% ${y}%`);
    tape.style.clipPath = `polygon(${pts.join(', ')})`;
});

// ---------- §4.4 Vein field: lotus-leaf venation behind the hero ----------
(function veinField() {
    const host = document.getElementById('vein-field');
    if (!host) return;
    const rand = mulberry32(7);
    const S = 900, cx = S / 2, cy = S / 2, R = S * 0.46;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
    const css = getComputedStyle(document.documentElement);
    const v = (name) => css.getPropertyValue(name).trim();

    // scalloped leaf edge
    let edge = '';
    for (let i = 0; i <= 360; i++) {
        const t = (i / 360) * Math.PI * 2;
        const r = R * (1 + 0.025 * Math.sin(14 * t));
        edge += `${i ? 'L' : 'M'}${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`;
    }
    let out = `<path d="${edge}Z" fill="${v('--sage-100')}" fill-opacity=".55" stroke="${v('--sage-200')}" stroke-width="1.2"/>`;

    const count = 22 + Math.floor(rand() * 7);
    const angles = [];
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (rand() * 8 - 4) * Math.PI / 180;
        angles.push(a);
        const ex = cx + R * Math.cos(a), ey = cy + R * Math.sin(a);
        const bend = (rand() - 0.5) * 0.25;
        const c1x = cx + R * 0.35 * Math.cos(a + bend), c1y = cy + R * 0.35 * Math.sin(a + bend);
        const c2x = cx + R * 0.7 * Math.cos(a - bend), c2y = cy + R * 0.7 * Math.sin(a - bend);
        out += `<path d="M${cx} ${cy}C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${v('--sage-300')}" stroke-width="1.1" stroke-opacity=".55" fill="none"/>`;
        // secondary branches
        const branches = 3 + Math.floor(rand() * 3);
        for (let b = 0; b < branches; b++) {
            const at = 0.35 + rand() * 0.35;
            const bx = cx + R * at * Math.cos(a), by = cy + R * at * Math.sin(a);
            const ba = a + (rand() < 0.5 ? -1 : 1) * (18 + rand() * 14) * Math.PI / 180;
            const bl = R * (0.18 + rand() * 0.12);
            out += `<path d="M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + bl * Math.cos(ba)).toFixed(1)} ${(by + bl * Math.sin(ba)).toFixed(1)}" stroke="${v('--sage-300')}" stroke-width=".6" stroke-opacity=".35"/>`;
        }
    }
    // web connectors between neighbouring veins
    for (let i = 0; i < count; i++) {
        const a1 = angles[i], a2 = angles[(i + 1) % count] + (i === count - 1 ? Math.PI * 2 : 0);
        const webs = 4 + Math.floor(rand() * 4);
        for (let w = 0; w < webs; w++) {
            const r = R * (0.25 + rand() * 0.7);
            const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
            const p2 = [cx + r * Math.cos(a2), cy + r * Math.sin(a2)];
            out += `<path d="M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}" stroke="${v('--sage-300')}" stroke-width=".4" stroke-opacity=".22" fill="none"/>`;
        }
    }
    // chartreuse heart
    out += `<circle cx="${cx}" cy="${cy}" r="13" fill="${v('--chartreuse')}" opacity=".25" style="filter:blur(4px)"/>`;
    out += `<circle cx="${cx}" cy="${cy}" r="5" fill="${v('--chartreuse')}" style="filter:blur(3px)"/>`;
    svg.innerHTML = out;
    host.appendChild(svg);
})();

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

// ---------- §5.6 Doodle draw-on & highlighter sweep ----------
const drawTargets = document.querySelectorAll('.doodle, .highlighter');
if (reducedMotion || !('IntersectionObserver' in window)) {
    drawTargets.forEach((el) => el.classList.add('drawn'));
} else {
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('drawn');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.4 });
    drawTargets.forEach((el) => io.observe(el));
}

// ---------- §5.10 Pearl cursor (fine pointers only; native cursor stays) ----------
(function pearlCursor() {
    const pearl = document.querySelector('.pearl-cursor');
    if (reducedMotion || !window.matchMedia('(pointer: fine)').matches) return;
    let x = -100, y = -100, px = -100, py = -100, vx = 0, vy = 0;
    const stiffness = 380, damping = 32, dt = 1 / 60;
    window.addEventListener('pointermove', (e) => {
        x = e.clientX; y = e.clientY;
        pearl.classList.add('on');
        pearl.classList.toggle('big', !!e.target.closest('a, button, .draggable'));
    });
    document.addEventListener('pointerleave', () => pearl.classList.remove('on'));
    (function tick() {
        vx += ((x - px) * stiffness - vx * damping) * dt;
        vy += ((y - py) * stiffness - vy * damping) * dt;
        px += vx * dt; py += vy * dt;
        const half = pearl.offsetWidth / 2;
        pearl.style.transform = `translate(${px - half + 14}px, ${py - half + 14}px)`;
        requestAnimationFrame(tick);
    })();
})();

// ---------- §12.3 Copy email ----------
const copied = document.getElementById('copied');
document.querySelectorAll('.copy-email').forEach((btn) => {
    btn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(btn.dataset.email);
            copied.textContent = 'COPIED ✓';
        } catch (_) {
            copied.textContent = btn.dataset.email;
        }
        copied.classList.add('show');
        setTimeout(() => copied.classList.remove('show'), 1600);
    });
});
