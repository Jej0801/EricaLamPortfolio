// Site-wide behaviour (DESIGN.md §5–§7). Small, dependency-free.
const root = document.documentElement;
const reduced = () => root.dataset.motion === 'reduced';

// ---------- nav: hairline after 24px, active section dot ----------
const nav = document.querySelector<HTMLElement>('[data-nav]');
const onScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav-links a[data-section]')];
const sections = navLinks.map((a) => document.getElementById(a.dataset.section!)).filter(Boolean) as HTMLElement[];
if (sections.length) {
    const spy = () => {
        let current = '';
        for (const s of sections) if (s.getBoundingClientRect().top < window.innerHeight * 0.4) current = s.id;
        navLinks.forEach((a) => (a.dataset.section === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    window.addEventListener('scroll', spy, { passive: true });
    spy();
}

// ---------- theme toggle (☼ / ☾), persisted ----------
const themeBtn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
const isDark = () => getComputedStyle(root).colorScheme.includes('dark');
const labelTheme = () => themeBtn?.setAttribute('aria-label', isDark() ? 'switch to light theme' : 'switch to dark theme');
themeBtn?.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* private mode */ }
    labelTheme();
    document.dispatchEvent(new Event('themechange'));
});
labelTheme();

// ---------- reduce-motion toggle, persisted ----------
const motionBtn = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
const syncMotion = () => motionBtn?.setAttribute('aria-pressed', String(reduced()));
motionBtn?.addEventListener('click', () => {
    if (reduced()) delete root.dataset.motion; else root.dataset.motion = 'reduced';
    try { localStorage.setItem('motion', reduced() ? 'reduced' : 'full'); } catch { /* private mode */ }
    syncMotion();
    document.dispatchEvent(new Event('motionchange'));
});
syncMotion();

// ---------- mobile menu sheet: focus trap, Esc, scroll lock ----------
const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const sheet = document.getElementById('menu-sheet');
function setMenu(open: boolean) {
    if (!menuBtn || !sheet) return;
    sheet.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'close' : 'menu';
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) sheet.querySelector<HTMLElement>('a')?.focus(); else menuBtn.focus();
}
menuBtn?.addEventListener('click', () => setMenu(sheet!.hidden));
sheet?.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => {
    if (!sheet || sheet.hidden) return;
    if (e.key === 'Escape') setMenu(false);
    if (e.key === 'Tab') {
        const f = [menuBtn!, ...sheet.querySelectorAll<HTMLElement>('a')];
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
});

// ---------- primary button press: three dots float up ----------
document.querySelectorAll<HTMLElement>('[data-btn]').forEach((b) => {
    b.addEventListener('pointerdown', () => {
        if (reduced()) return;
        for (let i = 0; i < 3; i++) {
            const d = document.createElement('span');
            d.className = 'btn-dot';
            d.textContent = '·';
            d.style.left = `${35 + i * 15}%`;
            d.style.animationDelay = `${i * 60}ms`;
            b.appendChild(d);
            setTimeout(() => d.remove(), 700);
        }
    });
});

// ---------- scroll reveals, headings, ascii grow-ins ----------
const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal], [data-heading], [data-ascii-reveal]');
revealEls.forEach((el) => {
    if (!el.hasAttribute('data-reveal')) return;
    const sibs = [...(el.parentElement?.children ?? [])].filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--stagger', `${sibs.indexOf(el) * 70}ms`);
});
if (reduced() || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('in'));
} else {
    const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add('in');
            io.unobserve(e.target);
        }
    }, { threshold: 0.15 });
    revealEls.forEach((el) => {
        const t = el.hasAttribute('data-ascii-reveal') ? 0.3 : 0.15;
        if (t === 0.15) io.observe(el);
        else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.add('in'); o.disconnect(); } }, { threshold: t }).observe(el);
    });
}

// ---------- page-edge flourishes: 0.15× parallax ----------
const edges = document.querySelector<HTMLElement>('.edges');
if (edges && !reduced()) {
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { edges.style.setProperty('--edge-shift', String(-window.scrollY * 0.15)); ticking = false; });
    }, { passive: true });
}

// ---------- trailing cursor dot (pointer: fine only) ----------
const cursor = document.querySelector<HTMLElement>('.cursor');
if (cursor && matchMedia('(pointer: fine)').matches) {
    let x = -100, y = -100, cx = -100, cy = -100, raf = 0;
    const tick = () => {
        cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
        cursor.style.transform = `translate(${cx}px, ${cy}px)`;
        raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener('pointermove', (e) => {
        if (reduced()) { cursor.classList.remove('on'); return; }
        x = e.clientX; y = e.clientY;
        cursor.classList.add('on');
        cursor.classList.toggle('ring', !!(e.target as Element).closest('a, button'));
        if (!raf) raf = requestAnimationFrame(tick);
    });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));
}

// ---------- copy email ----------
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
        const note = document.getElementById(btn.dataset.note || '');
        try { await navigator.clipboard.writeText(btn.dataset.copy!); if (note) note.textContent = 'copied ฅᨐฅ'; }
        catch { if (note) note.textContent = btn.dataset.copy!; }
        setTimeout(() => { if (note) note.textContent = ''; }, 1600);
    });
});

// ---------- headline numbers count up once ----------
const nums = [...document.querySelectorAll<HTMLElement>('.result-value')].filter((el) => /^[±]?\d+(\.\d+)?$/.test(el.textContent!.trim()));
if (!reduced() && nums.length) {
    const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            io.unobserve(e.target);
            const el = e.target as HTMLElement, raw = el.textContent!.trim();
            const sign = raw.startsWith('±') ? '±' : '', target = parseFloat(raw.replace('±', ''));
            const dec = (raw.split('.')[1] || '').length, t0 = performance.now();
            const step = (now: number) => {
                const t = Math.min(1, (now - t0) / 1400);
                el.textContent = sign + (target * (1 - Math.pow(1 - t, 3))).toFixed(dec);
                if (t < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        }
    }, { threshold: 0.6 });
    nums.forEach((el) => io.observe(el));
}

// ---------- "on this page": mark the section being read ----------
const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('.toc a')];
if (tocLinks.length) {
    const heads = tocLinks.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean) as HTMLElement[];
    const update = () => {
        let cur = heads[0]?.id;
        for (const h of heads) if (h.getBoundingClientRect().top < window.innerHeight * 0.35) cur = h.id;
        tocLinks.forEach((a) => (a.hash.slice(1) === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
}

// ---------- lightbox for project images ----------
const zoomables = document.querySelectorAll<HTMLImageElement>('.prose img, .zoomable img');
if (zoomables.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.innerHTML = '<button type="button" class="lightbox-close label">close</button><img alt=""><p class="lightbox-caption label"></p>';
    document.body.appendChild(dlg);
    const big = dlg.querySelector('img')!, cap = dlg.querySelector('.lightbox-caption')!;
    zoomables.forEach((img) => {
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        const open = () => {
            big.src = img.currentSrc || img.src; big.alt = img.alt;
            cap.textContent = img.closest('figure')?.querySelector('figcaption')?.textContent ?? img.alt;
            dlg.showModal();
        };
        img.addEventListener('click', open);
        img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg || (e.target as Element).closest('.lightbox-close')) dlg.close(); });
}

// ---------- fit ascii bands (e.g. the vine divider) to their container width ----------
const fits = [...document.querySelectorAll<HTMLElement>('[data-fit]')];
const fit = () => fits.forEach((box) => {
    const pre = box.querySelector<HTMLElement>('pre');
    if (!pre) return;
    pre.style.setProperty('--fit-size', '10px');
    const w = pre.scrollWidth;
    if (w) pre.style.setProperty('--fit-size', `${(10 * box.clientWidth) / w}px`);
});
if (fits.length) {
    document.fonts.ready.then(fit);
    new ResizeObserver(fit).observe(document.body);
}
