/* Navyadrishti — site behaviour. No tracking. Nothing typed or tapped is stored, except the EN/HI choice. */
(() => {
  'use strict';
  const ND = window.ND || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mqReduce.matches;
  root.classList.add(reduce ? 'reduce' : 'motion');
  const T0 = performance.now();

  /* ---------- language ---------- */
  const lang = () => root.dataset.lang === 'hi' ? 'hi' : 'en';
  const L = (en, hi) => lang() === 'hi' ? (hi ?? en) : en;
  const LH = (en, hi) => `<span class="l-en">${en}</span><span class="l-hi" lang="hi">${hi ?? en}</span>`;
  const setLang = l => {
    root.dataset.lang = l; root.lang = l === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('nd-lang', l); } catch (e) {}
    document.dispatchEvent(new CustomEvent('nd:lang'));
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-lang-toggle]')) setLang(lang() === 'hi' ? 'en' : 'hi'); });

  /* ---------- the 4-7-8 breath clock (shared by sky, toggle, video pulse) ---------- */
  const breath = now => {
    const s = ((now - T0) / 1000) % 19;
    if (s < 4) return { v: .5 - .5 * Math.cos(Math.PI * s / 4), ph: 0, left: Math.ceil(4 - s) };
    if (s < 11) return { v: 1, ph: 1, left: Math.ceil(11 - s) };
    return { v: .5 + .5 * Math.cos(Math.PI * (s - 11) / 8), ph: 2, left: Math.ceil(19 - s) };
  };

  /* ---------- menu ---------- */
  const menuBtn = $('[data-menu]');
  const closeNav = () => { document.body.classList.remove('nav-open'); menuBtn && menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn && menuBtn.addEventListener('click', () => { const o = document.body.classList.toggle('nav-open'); menuBtn.setAttribute('aria-expanded', String(o)); });
  $$('.nav a').forEach(a => a.addEventListener('click', closeNav));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });

  /* ---------- sky zones → header tone, theme colour, star visibility ---------- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const header = $('[data-header]');
  let zones = [], starAlpha = 1, wake = () => {};
  const measure = () => { zones = $$('[data-sky]').map(el => { const r = el.getBoundingClientRect(); return { el, top: r.top + scrollY, bot: r.bottom + scrollY, c: hex(el.dataset.sky), tone: el.dataset.tone }; }); };
  const jr = $('[data-jr]'), jrSteps = $$('[data-jr-step]'), jrMarks = $$('[data-jr-mark]'), jrList = $('.jr-steps');
  let jrNow = -1, lastSky = '';
  const paint = () => {
    if (!zones.length) return;
    const mid = scrollY + innerHeight * .5;
    const z = zones.find(q => mid >= q.top && mid < q.bot) || (mid < zones[0].top ? zones[0] : zones[zones.length - 1]);
    const l = lum(z.c);
    starAlpha = Math.max(0, Math.min(1, 1 - (l - .03) / .07));
    const skyV = `rgb(${z.c})`; if (skyV !== lastSky) { lastSky = skyV; root.style.setProperty('--sky', skyV); }
    const hz = zones.find(q => scrollY + 70 >= q.top && scrollY + 70 < q.bot) || z;
    if (header) { header.dataset.tone = hz.tone; header.style.setProperty('--hd-bg', `rgba(${hz.c},.9)`); header.classList.toggle('is-scrolled', scrollY > 40); }
    const meta = $('meta[name=theme-color]'); meta && meta.setAttribute('content', `rgb(${hz.c})`);
    // journey progress
    if (jr && jrList) {
      const r = jrList.getBoundingClientRect(), m = innerHeight * .55;
      jr.style.setProperty('--jp', Math.max(0, Math.min(1, (m - r.top) / r.height)).toFixed(3));
      let a = -1; jrSteps.forEach((s, i) => { if (s.getBoundingClientRect().top < m) a = i; });
      if (a !== jrNow) { jrNow = a; jrSteps.forEach((s, i) => s.classList.toggle('on', i === a)); jrMarks.forEach((d, i) => { d.classList.toggle('done', i <= a); d.classList.toggle('now', i === a); }); }
    }
    wake();
  };
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { paint(); ticking = false; }); } }, { passive: true });
  const remeasure = () => { measure(); paint(); };
  measure(); paint();
  addEventListener('resize', remeasure); addEventListener('load', remeasure);
  document.addEventListener('nd:lang', () => setTimeout(remeasure, 50));
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);

  /* ---------- nav: active section ---------- */
  const navLinks = $$('[data-nav]');
  if (navLinks.length && location.pathname === '/' && 'IntersectionObserver' in window) {
    const no = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; navLinks.forEach(a => { const on = a.dataset.nav === e.target.id; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(a => { const s = document.getElementById(a.dataset.nav); s && no.observe(s); });
    const top = $('#top'); top && new IntersectionObserver(es => es.forEach(e => e.isIntersecting && navLinks.forEach(a => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); })), { rootMargin: '-45% 0px -50% 0px' }).observe(top);
  }

  /* =================================================================
     THE SKY — crisp moon (earthshine), 3 star layers on the 4-7-8 breath,
     a rare shooting star, drifting mist the cursor gently clears.
     ================================================================= */
  const cv = $('canvas.sky');
  const breatheBtn = $('[data-breathe]'), breatheLbl = $('[data-breathe-l]');
  let breathing = false;
  function startSky() {
    if (!cv) return;
    const x = cv.getContext('2d'); if (!x) return;
    const isHome = !!$('.hero');
    let dpr, W, H, stars = [], mist = [], moon = null, M = null, px = 0, py = 0, tx = 0, ty = 0, mx = -1e4, my = -1e4, shoot = null, nextShoot = performance.now() + 9000;
    const rand = (a, b) => a + Math.random() * (b - a);
    const LAYERS = [{ share: .55, s: [.35, .8], a: [.25, .55], par: .006, scr: .02 }, { share: .32, s: [.7, 1.25], a: [.4, .8], par: .014, scr: .05 }, { share: .13, s: [1.15, 1.9], a: [.65, 1], par: .026, scr: .09 }];
    function makeMoon(R) {
      const s = Math.ceil(R * 2 * dpr) + 2, c = document.createElement('canvas'); c.width = c.height = s;
      const g = c.getContext('2d'), r = s / 2;
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      let gr = g.createRadialGradient(r * .78, r * .72, r * .05, r, r, r);
      gr.addColorStop(0, '#FFF9F0'); gr.addColorStop(.55, '#F2E4D4'); gr.addColorStop(1, '#D6C2B6');
      g.fillStyle = gr; g.beginPath(); g.arc(r, r, r - 1, 0, 7); g.fill();
      g.save(); g.beginPath(); g.arc(r, r, r - 1, 0, 7); g.clip();
      for (let i = 0; i < 8; i++) { const cx = r + (rnd() - .5) * r * 1.3, cy = r + (rnd() - .5) * r * 1.3, rr = r * (.14 + rnd() * .26); const m = g.createRadialGradient(cx, cy, 0, cx, cy, rr); m.addColorStop(0, 'rgba(140,118,128,.22)'); m.addColorStop(1, 'rgba(140,118,128,0)'); g.fillStyle = m; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
      for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r * .92, cx = r + Math.cos(a) * d, cy = r + Math.sin(a) * d, rr = r * (.015 + rnd() * .055); g.strokeStyle = 'rgba(110,92,104,.14)'; g.lineWidth = Math.max(.6, rr * .25); g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); g.fillStyle = 'rgba(120,100,110,.08)'; g.beginPath(); g.arc(cx + rr * .15, cy - rr * .25, rr * .6, 0, 7); g.fill(); }
      for (let i = 0; i < s * 3; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(80,60,80,.05)'; g.fillRect(rnd() * s, rnd() * s, 1, 1); }
      const limb = g.createRadialGradient(r, r, r * .62, r, r, r); limb.addColorStop(0, 'rgba(90,70,90,0)'); limb.addColorStop(1, 'rgba(90,70,90,.3)'); g.fillStyle = limb; g.fillRect(0, 0, s, s);
      // the night side: soft terminator + faint earthshine
      const sx = r + r * .58, sy = r - r * .3, sh = g.createRadialGradient(sx, sy, 0, sx, sy, r * 1.02);
      sh.addColorStop(0, 'rgba(14,16,42,.93)'); sh.addColorStop(.93, 'rgba(14,16,42,.93)'); sh.addColorStop(1, 'rgba(14,16,42,0)');
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, s, s);
      const es = g.createRadialGradient(sx, sy, 0, sx, sy, r); es.addColorStop(0, 'rgba(150,166,225,.07)'); es.addColorStop(1, 'rgba(150,166,225,.02)'); g.fillStyle = es; g.fillRect(0, 0, s, s);
      g.restore(); return c;
    }
    const sprite = (sz, paint) => { const c = document.createElement('canvas'); c.width = c.height = sz; paint(c.getContext('2d'), sz / 2); return c; };
    const glowS = {}, mistS = sprite(128, (g, r) => { const m = g.createRadialGradient(r, r, 0, r, r, r); m.addColorStop(0, 'rgba(205,196,236,1)'); m.addColorStop(1, 'rgba(205,196,236,0)'); g.fillStyle = m; g.fillRect(0, 0, 128, 128); });
    let haloS = null;
    function placeMoon() {
      if (!isHome) { M = null; return; }
      const h1 = $('.hero .h1'), hd = header ? header.getBoundingClientRect().bottom + scrollY : 90;
      let right = 0, top = 300, hh = 300;
      if (h1) { const tw = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.parentElement.offsetParent) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) right = Math.max(right, q.right); } const hr = h1.getBoundingClientRect(); top = hr.top + scrollY; hh = hr.height; }
      const vw = innerWidth, big = Math.min(118, Math.max(70, vw * .072)), free = vw - right;
      if (vw >= 900 && free > big * 2 + 120) M = { R: big, x: right + free * .5 + 10, y: top + hh * .38 };
      else { const R = vw < 560 ? 22 : 30; M = { R, x: vw - R - (vw < 560 ? 20 : 34), y: hd + R + 14 }; }
      moon = makeMoon(M.R);
      const R = M.R * dpr, hs = Math.ceil(R * 6.8);
      haloS = sprite(hs, (g, r) => { let h = g.createRadialGradient(r, r, R * .8, r, r, R * 3.4); h.addColorStop(0, 'rgba(255,236,214,.2)'); h.addColorStop(.35, 'rgba(255,220,200,.07)'); h.addColorStop(1, 'rgba(255,220,200,0)'); g.fillStyle = h; g.fillRect(0, 0, hs, hs); h = g.createRadialGradient(r, r, R * .95, r, r, R * 1.45); h.addColorStop(0, 'rgba(255,244,230,.28)'); h.addColorStop(1, 'rgba(255,244,230,0)'); g.fillStyle = h; g.fillRect(0, 0, hs, hs); });
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr);
      const n = Math.round(Math.max(250, Math.min(400, innerWidth * innerHeight / 3600)));
      stars = [];
      LAYERS.forEach((L_, li) => { for (let i = 0; i < n * L_.share; i++) { const r = rand(...L_.s); stars.push({ li, x: Math.random() * W, y: Math.random() * H, r: r * dpr, a: rand(...L_.a), ph: Math.random() * 6.28, sp: rand(1100, 2400), col: Math.random() < .12 ? '255,214,184' : Math.random() < .08 ? '214,224,255' : '255,248,240' }); } });
      mist = Array.from({ length: 6 }, (_, i) => ({ x: Math.random() * W, y: H * rand(.84, 1.02), rx: W * rand(.22, .42), ry: H * rand(.05, .11), v: rand(4, 11) * (i % 2 ? 1 : -1) * dpr, a: rand(.05, .09) }));
      stars.sort((a, b) => a.col < b.col ? -1 : 1);
      for (const k in glowS) delete glowS[k];
      placeMoon();
    }
    const glow = col => glowS[col] || (glowS[col] = sprite(32, (g, r) => { const m = g.createRadialGradient(r, r, 0, r, r, r); m.addColorStop(0, `rgba(${col},1)`); m.addColorStop(.3, `rgba(${col},.35)`); m.addColorStop(1, `rgba(${col},0)`); g.fillStyle = m; g.fillRect(0, 0, 32, 32); }));
    const drawMoon = (gf) => {
      if (!M || !moon) return false;
      const cx = (M.x + px * 6) * dpr, cy = (M.y - scrollY * .85 + py * 4) * dpr, R = M.R * dpr;
      if (cy < -R * 4) return false;
      const gx = cx - R * .22, gy = cy + R * .12;
      if (haloS) { x.globalAlpha = Math.min(1, gf); x.drawImage(haloS, gx - haloS.width / 2, gy - haloS.height / 2); x.globalAlpha = 1; }
      x.drawImage(moon, cx - R - 1, cy - R - 1, R * 2 + 2, R * 2 + 2);
      return true;
    };
    const frame = now => {
      x.clearRect(0, 0, W, H);
      const b = breath(now), bv = reduce ? .75 : b.v;
      px += (tx - px) * .04; py += (ty - py) * .04;
      x.globalAlpha = 1;
      const moonOn = drawMoon(breathing ? .65 + .9 * bv : .85 + .15 * bv);
      if (starAlpha > .01) {
        const amp = breathing ? .7 : .45; let col = '';
        for (const s of stars) {
          const L_ = LAYERS[s.li];
          let sx = s.x + px * W * L_.par, sy = (s.y - scrollY * dpr * L_.scr + py * H * L_.par) % H; if (sy < 0) sy += H;
          let a = s.a * starAlpha * ((1 - amp) + amp * bv) * (reduce ? 1 : .8 + .2 * Math.sin(now / s.sp + s.ph));
          x.globalAlpha = a; if (s.col !== col) { col = s.col; x.fillStyle = `rgb(${col})`; }
          if (s.r < 1.1 * dpr) x.fillRect(sx, sy, s.r * 1.6, s.r * 1.6);
          else { const d = s.r * 3.2; x.drawImage(glow(s.col), sx - d, sy - d, d * 2, d * 2); }
        }
        // shooting star — rare, slow, single
        if (!reduce && !shoot && now > nextShoot && starAlpha > .6 && scrollY < innerHeight) { const ang = rand(2.55, 2.8); shoot = { x: rand(W * .35, W * .95), y: rand(H * .05, H * .35), dx: Math.cos(ang), dy: -Math.sin(ang) * -1, t: now }; }
        if (shoot) {
          const p = (now - shoot.t) / 1700;
          if (p >= 1) { shoot = null; nextShoot = now + rand(20000, 30000); }
          else { const d = p * W * .32, hx = shoot.x + shoot.dx * d, hy = shoot.y + Math.abs(shoot.dy) * d * .55, tl = 150 * dpr, g = x.createLinearGradient(hx, hy, hx - shoot.dx * tl, hy - Math.abs(shoot.dy) * tl * .55); const al = Math.sin(Math.PI * p) * .8 * starAlpha; g.addColorStop(0, `rgba(255,246,232,${al})`); g.addColorStop(1, 'rgba(255,246,232,0)'); x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 1.3 * dpr; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - shoot.dx * tl, hy - Math.abs(shoot.dy) * tl * .55); x.stroke(); }
        }
        // mist at the bottom edge of the hero
        const ma = isHome ? Math.max(0, 1 - scrollY / (innerHeight * .7)) * starAlpha : 0;
        if (ma > .01) {
          for (const m of mist) {
            if (!reduce) { m.x += m.v / 30; if (m.x - m.rx > W) m.x = -m.rx; if (m.x + m.rx < 0) m.x = W + m.rx; }
            const d = Math.hypot((mx - m.x) / m.rx, (my - m.y) / (m.ry * 2.2));
            const a = m.a * ma * (1 - .65 * Math.exp(-d * d * 2.2));
            x.globalAlpha = a; x.drawImage(mistS, m.x - m.rx, m.y - m.ry, m.rx * 2, m.ry * 2);
          }
        }
      }
      x.globalAlpha = 1;
      return moonOn || starAlpha > .01;
    };
    let raf = 0, last = 0, running = false;
    const loop = now => { if (!running) return; raf = requestAnimationFrame(loop); if (now - last < 33) return; last = now; if (!frame(now)) stop(); };
    const stop = () => { running = false; cancelAnimationFrame(raf); x.clearRect(0, 0, W, H); };
    const start = () => { if (running || document.hidden) return; if (reduce) { frame(performance.now()); return; } running = true; raf = requestAnimationFrame(loop); };
    wake = () => { if (reduce) { if (starAlpha > .01 || scrollY < innerHeight) frame(performance.now()); else x.clearRect(0, 0, W, H); return; } if (!running && (starAlpha > .01 || scrollY < innerHeight)) start(); };
    let settled = document.readyState === 'complete' && performance.now() > 4000;
    const _wake = wake; wake = () => settled ? _wake() : (starAlpha > .01 || scrollY < innerHeight) && frame(performance.now());
    const go = () => { if (settled) return; settled = true; ['pointermove','scroll','touchstart','keydown'].forEach(ev => removeEventListener(ev, go)); wake(); };
    const settle = () => { ['pointermove','scroll','touchstart','keydown'].forEach(ev => addEventListener(ev, go, { passive: true })); setTimeout(go, 8000); };
    document.readyState === 'complete' ? settle() : addEventListener('load', settle);
    size(); addEventListener('resize', () => { size(); wake(); });
    document.addEventListener('nd:lang', () => setTimeout(() => { placeMoon(); wake(); }, 80));
    addEventListener('load', () => { placeMoon(); wake(); });
    if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; mx = e.clientX * dpr; my = e.clientY * dpr; }, { passive: true });
    document.addEventListener('visibilitychange', () => document.hidden ? (running = false, cancelAnimationFrame(raf)) : wake());
    mqReduce.addEventListener && mqReduce.addEventListener('change', e => { reduce = e.matches; root.classList.toggle('reduce', reduce); root.classList.toggle('motion', !reduce); stop(); wake(); });
    wake();
  }
  (window.requestIdleCallback || (f => setTimeout(f, 120)))(startSky, { timeout: 600 });

  /* ---------- "breathe with the sky" toggle ---------- */
  if (breatheBtn) {
    const PH = [['Breathe in', 'साँस लें'], ['Hold', 'रोकें'], ['Breathe out', 'छोड़ें']];
    let iv = 0;
    const tick = () => { const b = breath(performance.now()); breatheBtn.style.setProperty('--bv', b.v.toFixed(3)); if (breathing) breatheLbl.textContent = `${L(...PH[b.ph])} · ${b.left}`; };
    breatheBtn.addEventListener('click', () => {
      breathing = !breathing; breatheBtn.setAttribute('aria-pressed', String(breathing));
      if (!breathing) breatheLbl.textContent = '';
      tick();
    });
    iv = setInterval(tick, 200);
  }

  /* ---------- reveals ---------- */
  const rvs = $$('.rv, .rv-lines, .rv-clip');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(el => el.hasAttribute('data-now') ? requestAnimationFrame(() => el.classList.add('in')) : io.observe(el));
  }

  /* ---------- GSAP + Lenis (desktop, motion allowed): calm smooth scroll + hero drift ---------- */
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  if (!reduce && matchMedia('(pointer:fine) and (min-width:900px)').matches) {
    addEventListener('load', () => setTimeout(() => {
      Promise.all([loadScript('/assets/vendor/lenis.min.js'), loadScript('/assets/vendor/gsap.min.js')]).then(() => loadScript('/assets/vendor/ScrollTrigger.min.js')).then(() => {
        const { gsap, ScrollTrigger, Lenis } = window; if (!gsap || !Lenis) return;
        gsap.registerPlugin(ScrollTrigger);
        const lenis = new Lenis({ duration: 1.25, easing: t => 1 - Math.pow(1 - t, 3), smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
        $$('a[href^="#"], a[href^="/#"]').forEach(a => a.addEventListener('click', e => {
          const href = a.getAttribute('href'); if (href.startsWith('/') && location.pathname !== '/') return;
          const id = href.replace(/^\//, ''); if (id.length < 2) return;
          const tgt = $(id); if (!tgt) return; e.preventDefault(); lenis.scrollTo(tgt, { offset: -90 }); history.replaceState(null, '', id);
          setTimeout(() => { tgt.setAttribute('tabindex', '-1'); tgt.focus({ preventScroll: true }); }, 900);
        }));
        const hc = $('.hero-c');
        hc && gsap.to(hc, { yPercent: -6, opacity: .4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      }).catch(() => {});
    }, 300));
  }

  /* ---------- concern card light follows pointer ---------- */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }));

  /* ---------- video: loads + plays only on click, captions on ---------- */
  const vb = $('[data-video-play]');
  vb && ND.video && ND.video.src && vb.addEventListener('click', () => {
    const v = document.createElement('video');
    v.controls = true; v.playsInline = true; v.preload = 'auto'; v.src = ND.video.src;
    v.setAttribute('aria-label', L('Introduction from Asha', 'आशा का परिचय'));
    [['en', 'English', ND.video.captionsEn], ['hi', 'हिंदी', ND.video.captionsHi]].forEach(([l, label, src]) => { if (!src) return; const tr = document.createElement('track'); tr.kind = 'captions'; tr.srclang = l; tr.label = label; tr.src = src; if (l === lang()) tr.default = true; v.appendChild(tr); });
    vb.replaceWith(v); v.play().catch(() => {}); v.focus();
  });

  /* ---------- WhatsApp fallback ---------- */
  const wa = text => ND.whatsapp ? `https://wa.me/${ND.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : '';
  $$('[data-wa]').forEach(a => { const u = wa(L('Hi Asha, I’d like to ask about a first session.', 'नमस्ते आशा जी, मैं पहले सेशन के बारे में पूछना चाहता/चाहती हूँ।')); if (u) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; } else a.href = '#book'; });

  /* =================================================================
     FIT CHECK — 5 taps, nothing stored or sent. Each answer lightens the sky behind.
     Crisis answer → support panel, never a sales CTA.
     ================================================================= */
  const fitEl = $('[data-fit]'), fitSec = $('.fit-s');
  const CON = Object.fromEntries((ND.concerns || []).map(c => [c.slug, c]));
  const FQ = [
    { k: 'mind', q: ['What’s been on your mind most?', 'इन दिनों मन पर सबसे ज़्यादा क्या है?'], o: [
      ['anxiety', 'Worry, overthinking or panic', 'चिंता, ज़्यादा सोचना या घबराहट'],
      ['stress-burnout', 'Stress, exhaustion, burnout', 'तनाव, थकान, बर्नआउट'],
      ['relationships-family', 'A relationship or family', 'कोई रिश्ता या परिवार'],
      ['grief-loss', 'A loss I’m grieving', 'किसी को या कुछ खोने का दुख'],
      ['self-esteem', 'How I feel about myself', 'ख़ुद के बारे में मेरी सोच'],
      ['life-transitions', 'Exams, career or a big change', 'परीक्षा, करियर या कोई बड़ा बदलाव'],
      ['unsure', 'I’m not sure, I just don’t feel like myself', 'पता नहीं, बस मैं ख़ुद जैसा महसूस नहीं करता/करती'],
      ['crisis', 'I’ve had thoughts of hurting myself or not wanting to be here', 'मुझे ख़ुद को नुकसान पहुँचाने या जीना न चाहने के विचार आए हैं']] },
    { k: 'long', q: ['How long has it felt this way?', 'ऐसा कब से महसूस हो रहा है?'], o: [
      ['weeks', 'A few weeks', 'कुछ हफ़्तों से'], ['months', 'A few months', 'कुछ महीनों से'], ['year', 'More than a year', 'एक साल से ज़्यादा'], ['waves', 'It comes and goes', 'कभी होता है, कभी नहीं']] },
    { k: 'hope', q: ['What would you most like from counselling?', 'काउंसलिंग से आप सबसे ज़्यादा क्या चाहेंगे?'], o: [
      ['calm', 'To feel calmer, day to day', 'रोज़मर्रा में ज़्यादा शांति'], ['understand', 'To understand myself better', 'ख़ुद को बेहतर समझना'], ['cope', 'Tools to cope with a situation', 'किसी हालात से निपटने के तरीके'], ['talk', 'Someone to really listen', 'कोई जो सच में सुने'], ['unsure', 'I don’t know yet, and that’s okay', 'अभी नहीं पता — और यह ठीक है']] },
    { k: 'mode', q: ['How would you like to meet?', 'आप कैसे मिलना चाहेंगे?'], o: [
      ['online', 'Online, from my own space', 'ऑनलाइन, अपनी जगह से'], ['inperson', 'In person', 'आमने-सामने'], ['either', 'Either is fine', 'कोई भी चलेगा']] },
    { k: 'lng', q: ['Which language feels easiest?', 'किस भाषा में बात करना सबसे आसान लगेगा?'], o: [
      ['en', 'English', 'अंग्रेज़ी'], ['hi', 'Hindi', 'हिंदी'], ['mix', 'A mix of both', 'दोनों मिलाकर']] }
  ];
  const fit = { i: 0, a: {} };
  const PHR = {
    long: { weeks: ['for a few weeks', 'कुछ हफ़्तों से'], months: ['for a few months', 'कुछ महीनों से'], year: ['for more than a year', 'एक साल से ज़्यादा समय से'], waves: ['on and off', 'रुक-रुककर'] },
    hope: { calm: ['feel calmer day to day', 'रोज़मर्रा में थोड़ी शांति'], understand: ['understand yourself better', 'ख़ुद को बेहतर समझना'], cope: ['find practical ways to cope', 'निपटने के व्यावहारिक तरीके'], talk: ['have someone really listen', 'कोई जो सच में सुने'], unsure: ['work out what you need, which is a fine place to start', 'यह समझना कि आपको क्या चाहिए — शुरुआत के लिए यह बिल्कुल ठीक है'] },
    mode: { online: ['online, from wherever you feel most at ease', 'ऑनलाइन, जहाँ आप सबसे सहज हों'], inperson: ['in person, at the clinic', 'आमने-सामने, क्लिनिक में'], either: ['online or in person, whichever suits that week', 'ऑनलाइन या आमने-सामने, जो उस हफ़्ते सही लगे'] },
    lng: { en: ['in English', 'अंग्रेज़ी में'], hi: ['in Hindi', 'हिंदी में'], mix: ['in whatever mix of Hindi and English comes naturally', 'हिंदी-अंग्रेज़ी जैसी भी मिली-जुली भाषा सहज लगे'] }
  };
  const mindPhrase = k => ({ anxiety: ['worry and overthinking have', 'चिंता और ज़्यादा सोचना'], 'stress-burnout': ['stress and exhaustion have', 'तनाव और थकान'], 'relationships-family': ['things in a relationship or your family have', 'रिश्ते या परिवार की बातें'], 'grief-loss': ['a loss has', 'किसी को खोने का दुख'], 'self-esteem': ['the way you see yourself has', 'ख़ुद के बारे में आपकी सोच'], 'life-transitions': ['exams, career or a big change have', 'परीक्षा, करियर या कोई बड़ा बदलाव'], unsure: ['not feeling like yourself has', 'ख़ुद जैसा महसूस न करना'] })[k];
  const setSky = p => fitSec && fitSec.style.setProperty('--fp', p);

  function fitRender(focus) {
    if (!fitEl) return;
    if (fit.a.mind === 'crisis') { setSky(.12); fitEl.innerHTML = `<div class="fit-step">${crisisHTML()}</div>`; focus && $('h3', fitEl).focus(); return; }
    if (fit.i >= FQ.length) { setSky(1); fitEl.innerHTML = `<div class="fit-step">${summaryHTML()}</div>`; focus && $('h3', fitEl).focus(); return; }
    setSky(fit.i / FQ.length);
    const q = FQ[fit.i];
    fitEl.innerHTML = `<div class="fit-step"><div class="fit-top"><span>${L(`Question ${fit.i + 1} of ${FQ.length}`, `सवाल ${fit.i + 1} / ${FQ.length}`)}</span><span class="fit-bar" aria-hidden="true">${FQ.map((_, j) => `<i class="${j <= fit.i ? 'on' : ''}"></i>`).join('')}</span></div>
      <h3 class="fit-q" tabindex="-1">${L(q.q[0], q.q[1])}</h3>
      <div class="fit-o" role="group" aria-label="${L(q.q[0], q.q[1])}">${q.o.map(o => `<button type="button" data-fv="${o[0]}" class="${o[0] === 'crisis' ? 'fit-sos' : ''}" aria-pressed="${fit.a[q.k] === o[0]}">${L(o[1], o[2])}</button>`).join('')}</div>
      ${fit.i ? `<button type="button" class="lnk fit-back" data-fback>← ${L('Back', 'पीछे')}</button>` : ''}</div>`;
    focus && $('.fit-q', fitEl).focus();
  }
  function crisisHTML() {
    const c = ND.crisis || { name: 'Tele-MANAS', number: '14416', emergency: '112' };
    return `<div class="crisis" role="alert"><h3 tabindex="-1">${L('Thank you for telling me. You deserve support right now.', 'बताने के लिए शुक्रिया। आपको अभी सहारे का हक़ है।')}</h3>
      <p>${L(`Please talk to someone today. <b>${c.name}</b> is free, confidential and open 24×7, in many Indian languages.`, `कृपया आज किसी से बात करें। <b>${c.name}</b> मुफ़्त, गोपनीय और 24×7 उपलब्ध है, कई भारतीय भाषाओं में।`)}</p>
      <p><a class="btn" href="tel:${c.number}">${L('Call', 'कॉल करें')} ${c.name} ${c.number}</a><a class="btn" href="tel:${c.emergency}">${L('Emergency', 'आपातकाल')} ${c.emergency}</a></p>
      <p>${L('If you can, tell someone you trust how you’re feeling, and stay near them. If you are in immediate danger, go to the nearest hospital emergency department.', 'हो सके तो किसी भरोसेमंद व्यक्ति को बताइए कि आप कैसा महसूस कर रहे हैं, और उनके पास रहिए। अगर तुरंत ख़तरा है, तो नज़दीकी अस्पताल की इमरजेंसी में जाइए।')}</p>
      <p>${L('Once you’re safe, counselling can help with what brought you here, whenever you’re ready.', 'जब आप सुरक्षित हों, तो जिस वजह से आप यहाँ आए, उसमें काउंसलिंग मदद कर सकती है — जब भी आप तैयार हों।')}</p>
      <button type="button" class="lnk" data-frestart>${L('Go back to the questions', 'सवालों पर वापस जाएँ')}</button></div>`;
  }
  function summaryHTML() {
    const a = fit.a, m = mindPhrase(a.mind) || mindPhrase('unsure');
    const long = PHR.long[a.long], hope = PHR.hope[a.hope], mode = PHR.mode[a.mode], lg = PHR.lng[a.lng];
    const con = CON[a.mind];
    const en = `It sounds like ${m[0]} been weighing on you ${long[0]}, and you’d like to ${hope[0]}. That makes complete sense, and it’s exactly the kind of thing counselling is for.`;
    const hi = `ऐसा लगता है कि ${long[1]} ${m[1]} आप पर भारी पड़ रहे हैं, और आप चाहते हैं ${hope[1]}। यह पूरी तरह समझ में आता है — काउंसलिंग ठीक इसी के लिए है।`;
    return `<div class="fit-res"><h3 tabindex="-1">${L('Here’s what I’m hearing', 'जो मैंने समझा')}</h3><p>${L(en, hi)}</p>
      <p><b>${L('A first session could look like this:', 'पहला सेशन कुछ ऐसा हो सकता है:')}</b></p>
      <ul><li>${L(`${ND.duration || 50} minutes, ${mode[0]}, ${lg[0]}.`, `${ND.duration || 50} मिनट, ${mode[1]}, ${lg[1]}।`)}</li>
      <li>${L('Asha asks what’s been happening and listens. You share only what you’re ready to.', 'आशा पूछेंगी कि क्या चल रहा है, और सुनेंगी। आप उतना ही बताएँ जितना आप तैयार हों।')}</li>
      <li>${L('You leave with a clearer picture, and one or two small things to try.', 'आप थोड़ी साफ़ तस्वीर और एक-दो छोटे क़दम लेकर जाएँगे।')}</li></ul>
      <label class="chk"><input type="checkbox" data-fit-share><span>${L('Add these answers to my booking request (optional; only sent if you submit the form).', 'ये जवाब मेरे बुकिंग अनुरोध में जोड़ दें (वैकल्पिक — सिर्फ़ फ़ॉर्म भेजने पर जाएँगे)।')}</span></label>
      <div class="cta-row" style="margin:0"><a class="btn" href="#book" data-fit-book>${L('Book a first session', 'पहला सेशन बुक करें')}</a>${con ? `<a class="lnk" href="/${con.slug}/">${L('Read about ' + con.en.toLowerCase(), con.hi + ' के बारे में पढ़ें')}</a>` : ''}<button type="button" class="lnk" data-frestart>${L('Start again', 'फिर से शुरू करें')}</button></div></div>`;
  }
  const fitSummaryText = () => { const a = fit.a, o = k => (FQ.find(x => x.k === k).o.find(x => x[0] === a[k]) || [])[1] || ''; return 'Fit check: ' + ['mind', 'long', 'hope', 'mode', 'lng'].map(o).join(' · '); };
  if (fitEl) {
    fitRender(false);
    fitEl.addEventListener('click', e => {
      const b = e.target.closest('[data-fv]');
      if (b) {
        fit.a[FQ[fit.i].k] = b.dataset.fv;
        $$('[data-fv]', fitEl).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        setTimeout(() => { if (b.dataset.fv !== 'crisis') fit.i++; fitRender(true); }, reduce ? 0 : 260);
        return;
      }
      if (e.target.closest('[data-fback]')) { fit.i = Math.max(0, fit.i - 1); fitRender(true); return; }
      if (e.target.closest('[data-frestart]')) { fit.i = 0; fit.a = {}; fitRender(true); return; }
      if (e.target.closest('[data-fit-book]')) {
        const share = $('[data-fit-share]', fitEl), note = $('[name=note]');
        if (share && share.checked && note && !note.value.includes('Fit check:')) note.value = (note.value ? note.value + '\n' : '') + fitSummaryText();
      }
    });
    fitEl.addEventListener('keydown', e => {
      const opts = $$('.fit-o button', fitEl), i = opts.indexOf(document.activeElement);
      if (i < 0) return;
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); opts[(i + k + opts.length) % opts.length].focus(); }
      if (e.key === 'Backspace' && fit.i) { e.preventDefault(); fit.i--; fitRender(true); }
    });
    document.addEventListener('nd:lang', () => fitRender(false));
  }

  /* =================================================================
     MIND TOOLKIT — breathing, grounding, mood, affirmations. Nothing stored.
     ================================================================= */
  const tools = {
    breathe(el) {
      const P = { calm: [['4-7-8', '4-7-8'], [['Breathe in', 'साँस लें', 4, 1], ['Hold', 'रोकें', 7, 1], ['Slowly out', 'धीरे छोड़ें', 8, 0]]], box: [['Box 4-4-4-4', 'बॉक्स 4-4-4-4'], [['Breathe in', 'साँस लें', 4, 1], ['Hold', 'रोकें', 4, 1], ['Breathe out', 'छोड़ें', 4, 0], ['Rest', 'ठहरें', 4, 0]]], even: [['Even 5-5', 'बराबर 5-5'], [['Breathe in', 'साँस लें', 5, 1], ['Breathe out', 'छोड़ें', 5, 0]]] };
      let pat = 'calm', run = false, i = 0, cyc = 0, t1, t2;
      const draw = () => {
        el.innerHTML = `<div class="seg" role="group" aria-label="${L('Breathing pattern', 'साँस का पैटर्न')}">${Object.entries(P).map(([k, p]) => `<button type="button" data-bp="${k}" aria-pressed="${k === pat}">${L(p[0][0], p[0][1])}</button>`).join('')}</div>
        <div class="br-stage"><div class="br-ring"></div><div class="br-orb"></div><div class="br-txt"><b class="br-l" aria-live="polite">${L('Ready when you are', 'जब आप तैयार हों')}</b><span class="br-c" aria-hidden="true"></span></div></div>
        <div class="br-foot"><button type="button" class="btn btn--sm br-go">${L('Begin', 'शुरू करें')}</button><p class="br-n" aria-live="polite"></p></div>`;
      };
      const stop = () => { run = false; clearTimeout(t1); clearInterval(t2); const o = $('.br-orb', el); if (o) { o.style.transitionDuration = '1.5s'; o.classList.remove('big'); } $('.br-l', el).textContent = cyc ? L('Well done. Notice how you feel.', 'बहुत अच्छा। देखिए, अब कैसा लग रहा है।') : L('Ready when you are', 'जब आप तैयार हों'); $('.br-c', el).textContent = ''; $('.br-go', el).textContent = cyc ? L('Again', 'फिर से') : L('Begin', 'शुरू करें'); };
      const step = () => {
        const [en, hi, s, big] = P[pat][1][i]; let left = s; const o = $('.br-orb', el);
        o.style.transitionDuration = s + 's'; o.classList.toggle('big', !!big);
        $('.br-l', el).textContent = L(en, hi); $('.br-c', el).textContent = left;
        clearInterval(t2); t2 = setInterval(() => { left--; if (left > 0) $('.br-c', el).textContent = left; }, 1000);
        t1 = setTimeout(() => { i = (i + 1) % P[pat][1].length; if (!i) { cyc++; $('.br-n', el).textContent = L(`${cyc} breath${cyc > 1 ? 's' : ''} completed`, `${cyc} साँस पूरी`); } if (run) step(); }, s * 1000);
      };
      el.addEventListener('click', e => {
        const p = e.target.closest('[data-bp]'); if (p) { pat = p.dataset.bp; $$('[data-bp]', el).forEach(b => b.setAttribute('aria-pressed', String(b === p))); if (run) { clearTimeout(t1); i = 0; step(); } return; }
        if (e.target.closest('.br-go')) { if (run) return stop(); run = true; i = 0; cyc = 0; $('.br-n', el).textContent = ''; $('.br-go', el).textContent = L('Pause', 'रोकें'); step(); }
      });
      draw(); document.addEventListener('nd:lang', () => { stop(); cyc = 0; draw(); });
    },
    ground(el) {
      const S = [[5, 'things you can see', 'चीज़ें जो आप देख सकते हैं'], [4, 'things you can touch', 'चीज़ें जिन्हें आप छू सकते हैं'], [3, 'things you can hear', 'आवाज़ें जो आप सुन सकते हैं'], [2, 'things you can smell', 'गंध जो आप महसूस कर सकते हैं'], [1, 'thing you can taste', 'स्वाद जो आप महसूस कर सकते हैं']];
      let s = 0;
      const draw = f => {
        if (s >= S.length) { el.innerHTML = `<div class="gr-n" aria-hidden="true">✓</div><p class="gr-p" tabindex="-1">${L('You’re here. You’re present. Grounding brings attention back to your senses, and out of the spiral.', 'आप यहाँ हैं, इसी पल में। ग्राउंडिंग ध्यान को इंद्रियों पर वापस लाती है — विचारों के भँवर से बाहर।')}</p><button type="button" class="btn btn--sm" data-g-again>${L('Begin again', 'फिर से')}</button>`; f && $('.gr-p', el).focus(); return; }
        const [n, en, hi] = S[s];
        el.innerHTML = `<div class="gr-n" aria-hidden="true">${n}</div><p class="gr-p" tabindex="-1">${L(`Notice <b>${n} ${en}</b>. Tap a circle for each one.`, `<b>${n} ${hi}</b> पर ध्यान दें। हर एक के लिए एक गोला टैप करें।`)}</p>
          <div class="gr-dots">${Array.from({ length: n }, (_, j) => `<button type="button" aria-pressed="false" aria-label="${L(`Found ${j + 1} of ${n}`, `${n} में से ${j + 1}`)}"></button>`).join('')}</div>
          <div class="gr-prog" aria-hidden="true">${S.map((_, j) => `<i class="${j < s ? 'on' : ''}"></i>`).join('')}</div>`;
        f && $('.gr-p', el).focus();
      };
      el.addEventListener('click', e => {
        if (e.target.closest('[data-g-again]')) { s = 0; draw(true); return; }
        const d = e.target.closest('.gr-dots button'); if (!d || d.getAttribute('aria-pressed') === 'true') return;
        d.setAttribute('aria-pressed', 'true');
        if (!$$('.gr-dots button[aria-pressed=false]', el).length) setTimeout(() => { s++; draw(true); }, 600);
      });
      draw(false); document.addEventListener('nd:lang', () => draw(false));
    },
    mood(el) {
      const M = [['calm', '#9DBFA6', 'Calm', 'शांत', 'Lovely. Notice what’s helping today. It’s worth remembering on harder days.', 'बहुत अच्छा। देखिए आज क्या मदद कर रहा है — मुश्किल दिनों में यह याद रखने लायक है।'],
        ['okay', '#B9B1CC', 'Just okay', 'बस ठीक', '“Okay” is a perfectly valid place to be. You don’t have to feel great to deserve care.', '“ठीक” होना भी पूरी तरह ठीक है। देखभाल पाने के लिए बहुत अच्छा महसूस करना ज़रूरी नहीं।'],
        ['anxious', '#E8A588', 'Anxious', 'बेचैन', 'Anxiety is your body trying to protect you. Try one slow round of 4-7-8 breathing: let the out-breath be longest.', 'घबराहट आपके शरीर की आपको बचाने की कोशिश है। 4-7-8 साँस का एक धीमा चक्र आज़माइए — छोड़ती साँस सबसे लंबी हो।'],
        ['low', '#8FA4C8', 'Low', 'उदास', 'Thank you for being honest with yourself. Low days are real, and you don’t have to carry them alone.', 'ख़ुद से ईमानदार होने के लिए शुक्रिया। उदास दिन सच होते हैं — और आपको इन्हें अकेले नहीं उठाना है।', '#book', 'Talk to someone', 'किसी से बात करें'],
        ['overwhelmed', '#CC8BA3', 'Overwhelmed', 'बहुत भारी', 'When everything is too much, make the world smaller. Try the 5-4-3-2-1 exercise, one sense at a time.', 'जब सब कुछ बहुत ज़्यादा हो, तो दुनिया को छोटा कीजिए। 5-4-3-2-1 अभ्यास आज़माइए, एक-एक इंद्रिय से।'],
        ['hopeful', '#E7C26E', 'Hopeful', 'उम्मीद भरा', 'Hold on to that. Hope is a quiet kind of strength.', 'इसे थामे रखिए। उम्मीद एक शांत ताक़त है।']];
      let cur = null;
      const draw = () => {
        const m = M.find(x => x[0] === cur);
        el.innerHTML = `<p style="margin:0 0 1rem">${L('How are you feeling, right now?', 'अभी, इस पल, आप कैसा महसूस कर रहे हैं?')}</p>
          <div class="md-o" role="group">${M.map(x => `<button type="button" data-m="${x[0]}" aria-pressed="${x[0] === cur}" style="--c:${x[1]}"><i aria-hidden="true"></i>${L(x[2], x[3])}</button>`).join('')}</div>
          <div class="md-r" aria-live="polite">${m ? `<p>${L(m[4], m[5])}</p>${m[6] ? `<a class="lnk" href="${m[6]}">${L(m[7], m[8])} →</a>` : ''}` : ''}</div>
          <p style="margin:auto 0 0;font-size:.82rem;color:var(--muted)">${L('Not saved anywhere.', 'कहीं सेव नहीं होता।')}</p>`;
      };
      el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { cur = b.dataset.m; draw(); $(`[data-m="${cur}"]`, el).focus(); } });
      draw(); document.addEventListener('nd:lang', draw);
    },
    affirm(el) {
      const A = [['You are allowed to take up space.', 'आपको अपनी जगह लेने का हक़ है।'], ['Rest is productive, too.', 'आराम करना भी काम का हिस्सा है।'], ['Your feelings are information, not instructions.', 'भावनाएँ जानकारी हैं, हुक्म नहीं।'], ['You don’t have to have it all figured out today.', 'आज ही सब कुछ समझ लेना ज़रूरी नहीं।'], ['You are not behind. You are on your own timeline.', 'आप पीछे नहीं हैं। आप अपनी रफ़्तार से चल रहे हैं।'], ['This feeling is a wave. It will pass.', 'यह एहसास एक लहर है। गुज़र जाएगा।'], ['You deserve the kindness you give everyone else.', 'जो नरमी आप सबको देते हैं, उसके हक़दार आप भी हैं।'], ['Small steps still move you forward.', 'छोटे क़दम भी आगे ही ले जाते हैं।'], ['Asking for help is a sign of strength.', 'मदद माँगना हिम्मत की निशानी है।'], ['Breathe. You are doing better than you think.', 'साँस लीजिए। आप जितना सोचते हैं, उससे बेहतर कर रहे हैं।']];
      let n = -1;
      const draw = () => { el.innerHTML = `<button type="button" class="af-card"><span class="af-txt" aria-live="polite">${n < 0 ? L('Tap to draw a gentle thought', 'एक नरम विचार के लिए टैप करें') : L(A[n][0], A[n][1])}</span><small>${n < 0 ? '' : L('tap for another', 'एक और के लिए टैप करें')}</small></button>`; };
      el.addEventListener('click', e => { if (!e.target.closest('.af-card')) return; let k; do k = Math.floor(Math.random() * A.length); while (k === n); n = k; draw(); $('.af-card', el).focus(); });
      draw(); document.addEventListener('nd:lang', draw);
    }
  };
  $$('[data-tool]').forEach(el => tools[el.dataset.tool] && tools[el.dataset.tool](el));

  /* =================================================================
     BOOKING — honest request flow. Never shows a fake "confirmed".
     ================================================================= */
  const box = $('[data-book]');
  if (box) {
    const B = ND.booking || {};
    if ((B.mode === 'cal' || B.mode === 'calendly') && B.calUrl) {
      box.innerHTML = `<p>${LH('Pick a time in Asha’s calendar. Times shown are genuinely free; Asha will still send a personal confirmation.', 'आशा के कैलेंडर में समय चुनें। दिखाए गए समय सच में ख़ाली हैं; आशा फिर भी ख़ुद पुष्टि भेजेंगी।')}</p>
        <p style="font-size:.88rem;color:var(--muted)">${LH(`The calendar loads from ${B.mode === 'cal' ? 'Cal.com' : 'Calendly'} only when you press the button.`, `कैलेंडर ${B.mode === 'cal' ? 'Cal.com' : 'Calendly'} से तभी लोड होगा जब आप बटन दबाएँगे।`)}</p>
        <button type="button" class="btn btn--block" data-cal>${LH('Open the calendar', 'कैलेंडर खोलें')}</button>`;
      box.addEventListener('click', e => { if (!e.target.closest('[data-cal]')) return; box.innerHTML = `<iframe class="cal-frame" src="${B.calUrl}" title="${L('Booking calendar', 'बुकिंग कैलेंडर')}" loading="lazy"></iframe>`; });
    }
    const form = $('[data-book-form]', box);
    // day chips: next 14 working days, dd/mm/yyyy values
    const daysEl = form && $('[data-days]', form);
    const FMT = { v: new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) }, fmtL = {};
    const renderDays = () => {
      if (!daysEl) return;
      const keep = (form.querySelector('input[name=date]:checked') || {}).value;
      const wd = ND.workDays || [1, 2, 3, 4, 5, 6], loc = lang() === 'hi' ? 'hi-IN' : 'en-IN', out = [];
      const d = new Date(); d.setHours(12, 0, 0, 0);
      while (out.length < 14) { d.setDate(d.getDate() + 1); if (wd.includes(d.getDay())) out.push(new Date(d)); }
      daysEl.innerHTML = out.map(x => { const v = FMT.v.format(x); const F = k => fmtL[loc + k] || (fmtL[loc + k] = new Intl.DateTimeFormat(loc, k === 'a' ? { weekday: 'long', day: 'numeric', month: 'long' } : k === 'b' ? { weekday: 'short' } : { day: 'numeric', month: 'short' })); return `<label class="chip day"><input type="radio" name="date" value="${v}" required ${v === keep ? 'checked' : ''} aria-label="${F('a').format(x)}"><span><small>${F('b').format(x)}</small>${F('c').format(x)}</span></label>`; }).join('');
    };
    (window.requestIdleCallback || (f => setTimeout(f, 200)))(renderDays, { timeout: 3000 }); document.addEventListener('nd:lang', renderDays);
    if (form) {
      const status = $('.bk-status', form);
      document.addEventListener('nd:lang', () => { status.textContent = ''; status.className = 'bk-status'; });
      const configured = B.provider === 'formspree' ? !!B.formspreeId : !!B.web3formsKey;
      form.addEventListener('change', e => { const fs = e.target.closest('fieldset'); fs && fs.removeAttribute('aria-invalid'); if (e.target.matches('input:not([type=radio])')) e.target.removeAttribute('aria-invalid'); });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        status.className = 'bk-status'; status.textContent = '';
        let bad = null;
        $$('fieldset', form).forEach(fs => { const r = $$('input[type=radio][required]', fs); if (r.length && !r.some(x => x.checked)) { fs.setAttribute('aria-invalid', 'true'); bad = bad || r[0]; } });
        $$('input:not([type=radio]),textarea', form).forEach(f => { if (f.name === 'botcheck') return; const ok = f.checkValidity(); f.setAttribute('aria-invalid', String(!ok)); if (!ok && !bad) bad = f; });
        if (bad) {
          status.className = 'bk-status err';
          status.textContent = bad.name === 'consent' ? L('Please tick the consent box so the request can be sent.', 'अनुरोध भेजने के लिए कृपया सहमति वाला बॉक्स चुनें।')
            : bad.name === 'date' ? L('Please choose a preferred day.', 'कृपया एक पसंदीदा दिन चुनें।')
            : bad.name === 'time' ? L('Please choose a time of day.', 'कृपया दिन का समय चुनें।')
            : L('Please check the highlighted field.', 'कृपया चिह्नित जानकारी जाँच लें।');
          bad.focus(); return;
        }
        const fd = new FormData(form);
        if (fd.get('botcheck')) return;
        const data = { name: fd.get('name'), phone: fd.get('phone'), email: fd.get('email') || '', preferred_date: fd.get('date'), preferred_time: fd.get('time'), session_type: fd.get('mode'), discreet: fd.get('discreet') ? 'Yes, keep messages discreet' : 'No preference', note: fd.get('note') || '', site_language: lang() };
        const text = `Session request\nName: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email}\nPreferred: ${data.preferred_date}, ${data.preferred_time}\nType: ${data.session_type}\nDiscreet: ${data.discreet}\nNote: ${data.note}`;
        if (!configured) { fallback(text, false); return; }
        const btn = $('button[type=submit]', form); btn.disabled = true; status.textContent = L('Sending…', 'भेजा जा रहा है…');
        try {
          let res;
          if (B.provider === 'formspree') res = await fetch(`https://formspree.io/f/${B.formspreeId}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
          else res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: B.web3formsKey, subject: `Session request: ${data.name}`, from_name: ND.brand + ' website', ...data }) });
          if (!res.ok) throw new Error(res.status);
          box.innerHTML = `<div class="bk-done" role="status" tabindex="-1"><div class="seal" aria-hidden="true"></div><h3>${LH('Request received.', 'अनुरोध मिल गया।')}</h3><p>${LH('Asha will personally confirm a time with you within 24 hours. This is not yet a confirmed appointment.', 'आशा 24 घंटे के भीतर ख़ुद आपसे समय तय करेंगी। यह अभी पक्की अपॉइंटमेंट नहीं है।')}</p><p style="font-size:.9rem;color:var(--muted)">${LH('If you feel unsafe before then, call Tele-MANAS 14416 (24×7).', 'अगर तब तक असुरक्षित महसूस हो, तो Tele-MANAS 14416 (24×7) पर कॉल करें।')}</p></div>`;
          $('.bk-done', box).focus();
        } catch (err) { btn.disabled = false; fallback(text, true); }
      });
      function fallback(text, failed) {
        const u = wa(text), m = ND.email ? `mailto:${ND.email}?subject=${encodeURIComponent('Session request')}&body=${encodeURIComponent(text)}` : '';
        status.className = 'bk-status err';
        status.innerHTML = (failed ? L('Sorry, the request couldn’t be sent from here. Nothing was submitted.', 'माफ़ कीजिए, अनुरोध यहाँ से नहीं जा सका। कुछ भी सबमिट नहीं हुआ।') : L('Online requests aren’t switched on yet, so nothing was sent.', 'ऑनलाइन अनुरोध अभी चालू नहीं हैं, इसलिए कुछ नहीं भेजा गया।')) + ' ' +
          (u || m ? L('You can send the same details directly:', 'आप यही जानकारी सीधे भेज सकते हैं:') + `<span class="bk-alt">${u ? `<a class="btn btn--sm" href="${u}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${m ? `<a class="btn btn--sm btn--ghost" href="${m}">${L('Email', 'ईमेल')}</a>` : ''}</span>` : L('Contact details are still being set up.', 'संपर्क जानकारी अभी जोड़ी जा रही है।'));
      }
    }
  }
})();
/* motifs: animate only on screen */
(() => {
  const ms = document.querySelectorAll('.motif'); if (!ms.length || !('IntersectionObserver' in window)) { ms.forEach(m => m.classList.add('live')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)));
  ms.forEach(m => io.observe(m));
})();
