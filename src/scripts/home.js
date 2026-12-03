import { reducedMotion, mulberry32 } from './util.js';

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

// ---------- Playground depth: layers drift a few px against the pointer ----------
(function parallax() {
    const pg = document.querySelector('.playground');
    if (!pg || reducedMotion || !window.matchMedia('(pointer: fine)').matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
        x += (tx - x) * 0.06;
        y += (ty - y) * 0.06;
        pg.style.setProperty('--px', x.toFixed(4));
        pg.style.setProperty('--py', y.toFixed(4));
        raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    pg.addEventListener('pointermove', (e) => {
        const r = pg.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - 0.5;
        ty = (e.clientY - r.top) / r.height - 0.5;
        if (!raf) raf = requestAnimationFrame(tick);
    });
    pg.addEventListener('pointerleave', () => {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(tick);
    });
})();

// ---------- "Living film": the grain shifts while the hero is on screen ----------
(function livingGrain() {
    const grain = document.querySelector('.grain');
    const pg = document.querySelector('.playground');
    if (!grain || !pg || reducedMotion) return;
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(pg);
    setInterval(() => {
        if (!visible || document.hidden) return;
        grain.style.backgroundPosition = `${Math.floor(Math.random() * 256)}px ${Math.floor(Math.random() * 256)}px`;
    }, 120);
})();
