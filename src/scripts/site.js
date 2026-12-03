import { reducedMotion, mulberry32 } from './util.js';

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
            if (copied) copied.textContent = 'COPIED ✓';
        } catch (_) {
            if (copied) copied.textContent = btn.dataset.email;
        }
        if (!copied) return;
        copied.classList.add('show');
        setTimeout(() => copied.classList.remove('show'), 1600);
    });
});

// ---------- Lightbox: click any zoomable image to see it full size ----------
(function lightbox() {
    const imgs = document.querySelectorAll('.prose img, .zoomable img');
    if (!imgs.length) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.innerHTML = '<button type="button" class="lightbox-close" aria-label="close">close ×</button><img alt=""><p class="lightbox-caption meta"></p>';
    document.body.appendChild(dlg);
    const big = dlg.querySelector('img');
    const cap = dlg.querySelector('.lightbox-caption');
    imgs.forEach((img) => {
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-label', `enlarge image: ${img.alt}`);
        const open = () => {
            big.src = img.currentSrc || img.src;
            big.alt = img.alt;
            const fig = img.closest('figure');
            cap.textContent = fig?.querySelector('figcaption')?.textContent ?? img.alt;
            dlg.showModal();
        };
        img.addEventListener('click', open);
        img.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
        });
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.lightbox-close')) dlg.close(); });
})();

// ---------- Enter: fade up from a soft blur as things scroll in (§3.7) ----------
// Elements are hidden by CSS only while <html class="js">, so no-JS visitors see everything.
(function reveal() {
    const groups = [
        '.folio-row', '.section-title', '.divider',
        '.project-card', '.skill-card', '.contact-info', '.contact > p:not(.copied)',
        '.currently-text', '.currently-img', '.xp-card',
        '.quick-facts', '.media-figure', '.toc', '.prose > *', '.project-pager',
    ];
    const els = document.querySelectorAll(groups.join(','));
    // Siblings that enter together get a 60ms stagger.
    els.forEach((el) => {
        const sibs = [...el.parentElement.children].filter((c) => c.matches(groups.join(',')));
        el.style.setProperty('--stagger', `${Math.min(sibs.indexOf(el), 6) * 60}ms`);
    });
    if (reducedMotion || !('IntersectionObserver' in window)) {
        els.forEach((el) => el.classList.add('in'));
        return;
    }
    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add('in');
            io.unobserve(e.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
})();

// ---------- Headline numbers count up once, with tabular digits so nothing jitters ----------
(function countUp() {
    const nums = [...document.querySelectorAll('.result-value')].filter((el) => /^[±]?\d+(\.\d+)?$/.test(el.textContent.trim()));
    if (reducedMotion || !nums.length) return;
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const run = (el) => {
        const raw = el.textContent.trim();
        const sign = raw.startsWith('±') ? '±' : '';
        const target = parseFloat(raw.replace('±', ''));
        const decimals = (raw.split('.')[1] || '').length;
        const t0 = performance.now(), dur = 1100;
        const step = (now) => {
            const t = Math.min(1, (now - t0) / dur);
            el.textContent = sign + (target * ease(t)).toFixed(decimals);
            if (t < 1) requestAnimationFrame(step);
        };
        el.textContent = sign + (0).toFixed(decimals);
        requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            setTimeout(() => run(e.target), 200);
        });
    }, { threshold: 0.6 });
    nums.forEach((el) => io.observe(el));
})();

// ---------- "On this page": mark the section you're reading ----------
(function scrollSpy() {
    const links = [...document.querySelectorAll('.toc a')];
    if (!links.length) return;
    const byId = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const heads = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    const set = (id) => links.forEach((a) => {
        if (byId.get(id) === a) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
    });
    const update = () => {
        let current = heads[0]?.id;
        for (const h of heads) if (h.getBoundingClientRect().top < window.innerHeight * 0.35) current = h.id;
        set(current);
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    update();
})();
