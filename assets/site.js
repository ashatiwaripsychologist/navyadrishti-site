/* Navyadrishti — site behaviour. No tracking. Nothing typed or tapped is stored, except the EN/HI choice. */
(() => {
  'use strict';
  const ND = window.ND || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = mqReduce.matches;
  root.classList.add(reduce ? 'reduce' : 'motion');
  mqReduce.addEventListener && mqReduce.addEventListener('change', e => { reduce = e.matches; root.classList.toggle('reduce', reduce); root.classList.toggle('motion', !reduce); });

  /* ---------- language ---------- */
  const lang = () => root.dataset.lang === 'hi' ? 'hi' : 'en';
  const L = (en, hi) => lang() === 'hi' ? (hi ?? en) : en;
  const setLang = l => {
    root.dataset.lang = l; root.lang = l === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('nd-lang', l); } catch (e) {}
    document.dispatchEvent(new CustomEvent('nd:lang'));
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-lang-toggle]')) setLang(lang() === 'hi' ? 'en' : 'hi'); });

  /* ---------- menu ---------- */
  const menuBtn = $('[data-menu]');
  const closeNav = () => { document.body.classList.remove('nav-open'); menuBtn && menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn && menuBtn.addEventListener('click', () => { const o = document.body.classList.toggle('nav-open'); menuBtn.setAttribute('aria-expanded', String(o)); });
  $$('.nav a').forEach(a => a.addEventListener('click', closeNav));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });

  /* ---------- header state + journey progress ---------- */
  const header = $('[data-header]');
  const jr = $('[data-jr]'), jrSteps = $$('[data-jr-step]'), jrMarks = $$('[data-jr-mark]'), jrList = $('.jr-steps');
  let jrNow = -1;
  const paint = () => {
    header && header.classList.toggle('is-scrolled', scrollY > 30);
    if (jr && jrList) {
      const r = jrList.getBoundingClientRect(), m = innerHeight * .55;
      jr.style.setProperty('--jp', Math.max(0, Math.min(1, (m - r.top) / r.height)).toFixed(3));
      let a = -1; jrSteps.forEach((s, i) => { if (s.getBoundingClientRect().top < m) a = i; });
      if (a !== jrNow) { jrNow = a; jrSteps.forEach((s, i) => s.classList.toggle('on', i === a)); jrMarks.forEach((d, i) => { d.classList.toggle('done', i <= a); d.classList.toggle('now', i === a); }); }
    }
  };
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { paint(); ticking = false; }); } }, { passive: true });
  addEventListener('resize', paint); paint();

  /* ---------- nav: active section ---------- */
  const navLinks = $$('[data-nav]');
  if (navLinks.length && location.pathname === '/' && 'IntersectionObserver' in window) {
    const no = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; navLinks.forEach(a => { const on = a.dataset.nav === e.target.id; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(a => { const s = document.getElementById(a.dataset.nav); s && no.observe(s); });
    const top = $('#top'); top && new IntersectionObserver(es => es.forEach(e => e.isIntersecting && navLinks.forEach(a => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); })), { rootMargin: '-45% 0px -50% 0px' }).observe(top);
  }

  /* ---------- hero: lavender silk — pointer-reactive glow (desktop), paused off-screen ---------- */
  $$('.aurora').forEach(au => {
    const host = au.parentElement;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => au.classList.toggle('off', !e.isIntersecting))).observe(host);
    if (!matchMedia('(pointer:fine)').matches) return;
    host.addEventListener('pointermove', e => {
      if (reduce) return;
      const r = host.getBoundingClientRect();
      au.style.setProperty('--gx', (e.clientX - r.left) + 'px'); au.style.setProperty('--gy', (e.clientY - r.top) + 'px'); au.style.setProperty('--go', '1');
    }, { passive: true });
    host.addEventListener('pointerleave', () => au.style.setProperty('--go', '0'));
  });

  /* ---------- reveals ---------- */
  const rvs = $$('.rv, .rv-lines, .rv-clip');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(el => el.hasAttribute('data-now') ? requestAnimationFrame(() => el.classList.add('in')) : io.observe(el));
  }

  /* ---------- GSAP + Lenis (desktop, motion allowed): calm smooth scroll ---------- */
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let lenis = null;
  const scrollToEl = el => { if (!el) return; lenis ? lenis.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
  if (!reduce && matchMedia('(pointer:fine) and (min-width:900px)').matches) {
    addEventListener('load', () => setTimeout(() => {
      Promise.all([loadScript('/assets/vendor/lenis.min.js'), loadScript('/assets/vendor/gsap.min.js')]).then(() => loadScript('/assets/vendor/ScrollTrigger.min.js')).then(() => {
        const { gsap, ScrollTrigger, Lenis } = window; if (!gsap || !Lenis) return;
        gsap.registerPlugin(ScrollTrigger);
        lenis = new Lenis({ duration: 1.25, easing: t => 1 - Math.pow(1 - t, 3), smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
        $$('a[href^="#"], a[href^="/#"]').forEach(a => a.addEventListener('click', e => {
          const href = a.getAttribute('href'); if (href.startsWith('/') && location.pathname !== '/') return;
          const id = href.replace(/^\//, ''); if (id.length < 2) return;
          const tgt = $(id); if (!tgt) return; e.preventDefault(); lenis.scrollTo(tgt, { offset: -90 }); history.replaceState(null, '', id);
          setTimeout(() => { tgt.setAttribute('tabindex', '-1'); tgt.focus({ preventScroll: true }); }, 900);
        }));
        const hc = $('.hero-c');
        hc && gsap.to(hc, { yPercent: -6, opacity: .5, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      }).catch(() => {});
    }, 300));
  }

  /* ---------- concern card light follows pointer ---------- */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }));

  /* ---------- WhatsApp / email ---------- */
  const wa = text => ND.whatsapp ? `https://wa.me/${ND.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : '';
  const mail = (subj, body) => ND.email ? `mailto:${ND.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body || '')}` : '';
  const setWa = () => $$('[data-wa]').forEach(a => { const u = wa(L('Hi Asha, I’d like to ask about a first session.', 'नमस्ते आशा जी, मैं पहले सेशन के बारे में पूछना चाहता/चाहती हूँ।')); if (u) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; } else a.href = '#book'; });
  setWa(); document.addEventListener('nd:lang', setWa);

  /* =================================================================
     FIT CHECK — 5 taps, nothing stored or sent. Each answer softens the colours behind.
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
    { k: 'when', q: ['What time of day suits you best?', 'दिन का कौन-सा समय आपके लिए सबसे अच्छा है?'], o: [
      ['morning', 'Mornings', 'सुबह'], ['afternoon', 'Afternoons', 'दोपहर'], ['evening', 'Evenings, after work or college', 'शाम, काम या कॉलेज के बाद'], ['weekend', 'Weekends', 'सप्ताहांत'], ['flex', 'I’m flexible', 'कोई भी समय चलेगा']] },
    { k: 'lng', q: ['Which language feels easiest?', 'किस भाषा में बात करना सबसे आसान लगेगा?'], o: [
      ['en', 'English', 'अंग्रेज़ी'], ['hi', 'Hindi', 'हिंदी'], ['mix', 'A mix of both', 'दोनों मिलाकर']] }
  ];
  const fit = { i: 0, a: {} };
  const PHR = {
    long: { weeks: ['for a few weeks', 'कुछ हफ़्तों से'], months: ['for a few months', 'कुछ महीनों से'], year: ['for more than a year', 'एक साल से ज़्यादा समय से'], waves: ['on and off', 'रुक-रुककर'] },
    hope: { calm: ['feel calmer day to day', 'रोज़मर्रा में थोड़ी शांति'], understand: ['understand yourself better', 'ख़ुद को बेहतर समझना'], cope: ['find practical ways to cope', 'निपटने के व्यावहारिक तरीके'], talk: ['have someone really listen', 'कोई जो सच में सुने'], unsure: ['work out what you need, which is a fine place to start', 'यह समझना कि आपको क्या चाहिए — शुरुआत के लिए यह बिल्कुल ठीक है'] },
    when: { morning: ['in the morning', 'सुबह के समय'], afternoon: ['in the afternoon', 'दोपहर में'], evening: ['in the evening', 'शाम को'], weekend: ['at the weekend', 'सप्ताहांत पर'], flex: ['at whatever time suits that week', 'उस हफ़्ते जो समय सही लगे'] },
    lng: { en: ['in English', 'अंग्रेज़ी में'], hi: ['in Hindi', 'हिंदी में'], mix: ['in whatever mix of Hindi and English comes naturally', 'हिंदी-अंग्रेज़ी जैसी भी मिली-जुली भाषा सहज लगे'] }
  };
  const mindPhrase = k => ({ anxiety: ['worry and overthinking have', 'चिंता और ज़्यादा सोचना'], 'stress-burnout': ['stress and exhaustion have', 'तनाव और थकान'], 'relationships-family': ['things in a relationship or your family have', 'रिश्ते या परिवार की बातें'], 'grief-loss': ['a loss has', 'किसी को खोने का दुख'], 'self-esteem': ['the way you see yourself has', 'ख़ुद के बारे में आपकी सोच'], 'life-transitions': ['exams, career or a big change have', 'परीक्षा, करियर या कोई बड़ा बदलाव'], unsure: ['not feeling like yourself has', 'ख़ुद जैसा महसूस न करना'] })[k];
  const setFp = p => fitSec && fitSec.style.setProperty('--fp', p);
  let fitNote = '';   // in-memory only; prefilled into the booking note if the visitor opts in

  function fitRender(focus) {
    if (!fitEl) return;
    if (fit.a.mind === 'crisis') { setFp(.12); fitEl.innerHTML = `<div class="fit-step">${crisisHTML()}</div>`; focus && $('h3', fitEl).focus(); return; }
    if (fit.i >= FQ.length) { setFp(1); fitEl.innerHTML = `<div class="fit-step">${summaryHTML()}</div>`; focus && $('h3', fitEl).focus(); return; }
    setFp(fit.i / FQ.length);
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
    const long = PHR.long[a.long], hope = PHR.hope[a.hope], when = PHR.when[a.when], lg = PHR.lng[a.lng];
    const con = CON[a.mind];
    const en = `It sounds like ${m[0]} been weighing on you ${long[0]}, and you’d like to ${hope[0]}. That makes complete sense, and it’s exactly the kind of thing counselling is for.`;
    const hi = `ऐसा लगता है कि ${long[1]} ${m[1]} आप पर भारी पड़ रहे हैं, और आप चाहते हैं ${hope[1]}। यह पूरी तरह समझ में आता है — काउंसलिंग ठीक इसी के लिए है।`;
    return `<div class="fit-res"><h3 tabindex="-1">${L('Here’s what I’m hearing', 'जो मैंने समझा')}</h3><p>${L(en, hi)}</p>
      <p><b>${L('A first session could look like this:', 'पहला सेशन कुछ ऐसा हो सकता है:')}</b></p>
      <ul><li>${L(`${ND.duration || 50} minutes online, ${when[0]}, ${lg[0]}.`, `${ND.duration || 50} मिनट ऑनलाइन, ${when[1]}, ${lg[1]}।`)}</li>
      <li>${L('Asha asks what’s been happening and listens. You share only what you’re ready to.', 'आशा पूछेंगी कि क्या चल रहा है, और सुनेंगी। आप उतना ही बताएँ जितना आप तैयार हों।')}</li>
      <li>${L('You leave with a clearer picture, and one or two small things to try.', 'आप थोड़ी साफ़ तस्वीर और एक-दो छोटे क़दम लेकर जाएँगे।')}</li></ul>
      <label class="chk"><input type="checkbox" data-fit-share><span>${L('Add these answers to my booking note (optional; only sent if you complete a booking).', 'ये जवाब मेरे बुकिंग नोट में जोड़ दें (वैकल्पिक — सिर्फ़ बुकिंग पूरी करने पर जाएँगे)।')}</span></label>
      <div class="cta-row" style="margin:0"><a class="btn" href="#book" data-fit-book>${L('Book a first session', 'पहला सेशन बुक करें')}</a>${con ? `<a class="lnk" href="/${con.slug}/">${L('Read about ' + con.en.toLowerCase(), con.hi + ' के बारे में पढ़ें')}</a>` : ''}<button type="button" class="lnk" data-frestart>${L('Start again', 'फिर से शुरू करें')}</button></div></div>`;
  }
  const fitSummaryText = () => { const a = fit.a, o = k => (FQ.find(x => x.k === k).o.find(x => x[0] === a[k]) || [])[1] || ''; return 'Fit check: ' + ['mind', 'long', 'hope', 'when', 'lng'].map(o).join(' · '); };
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
      if (e.target.closest('[data-frestart]')) { fit.i = 0; fit.a = {}; fitNote = ''; fitRender(true); return; }
      if (e.target.closest('[data-fit-book]')) {
        const share = $('[data-fit-share]', fitEl);
        fitNote = share && share.checked ? fitSummaryText() : '';
        const n = $('[data-bf=note]'); if (n && fitNote && !n.value.includes('Fit check:')) n.value = (n.value ? n.value + '\n' : '') + fitNote;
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
    stroop(el) {
      const COL = [['Pink', 'गुलाबी', '#C2456A'], ['Green', 'हरा', '#2F7A55'], ['Purple', 'बैंगनी', '#6A47B0'], ['Orange', 'नारंगी', '#B25E16']];
      const N = 10; let round = 0, score = 0, times = [], t0 = 0, cur = 0, state = 'intro', last = null;
      const nm = x => L(x[0], x[1]);
      const intro = () => { state = 'intro'; el.innerHTML = `<div class="st-demo" aria-hidden="true"><span style="color:${COL[1][2]}">${nm(COL[0])}</span><span style="color:${COL[3][2]}">${nm(COL[2])}</span><span style="color:${COL[0][2]}">${nm(COL[1])}</span></div><p class="st-p">${L('Tap the <b>ink colour</b>, not the word.<br>Sounds easy… your brain may disagree.', 'शब्द नहीं, <b>स्याही का रंग</b> चुनें।<br>आसान लगता है… पर दिमाग़ शायद न माने।')}</p><button type="button" class="btn btn--sm" data-go>${L(`Start · ${N} rounds`, `शुरू करें · ${N} राउंड`)}</button>`; };
      const next = () => {
        if (round >= N) return end();
        state = 'play'; let w = Math.floor(Math.random() * 4), c = Math.floor(Math.random() * 4);
        if (Math.random() < .8) while (c === w) c = Math.floor(Math.random() * 4);
        cur = c; last = w;
        el.innerHTML = `<div class="st-meta"><span>${L(`Round ${round + 1} / ${N}`, `राउंड ${round + 1} / ${N}`)}</span><span>${L(`${score} correct`, `${score} सही`)}</span></div><div class="st-word" style="color:${COL[c][2]}" aria-label="${L('Word', 'शब्द')}: ${nm(COL[w])}">${nm(COL[w])}</div><div class="st-opts" role="group" aria-label="${L('Ink colour', 'स्याही का रंग')}">${COL.map((x, j) => `<button type="button" data-a="${j}"><i style="background:${x[2]}" aria-hidden="true"></i>${nm(x)}</button>`).join('')}</div>`;
        t0 = performance.now();
      };
      const end = () => {
        state = 'end'; const avg = times.reduce((a, b) => a + b, 0) / Math.max(1, times.length) / 1000;
        el.innerHTML = `<div class="st-end" aria-live="polite"><b>${score}/${N} · ${avg.toFixed(2)}s</b><p>${L('That tiny hesitation is the <em>Stroop effect</em>: reading is automatic, so your brain has to actively override a habit. Therapy works a little like this: noticing automatic thoughts, then choosing a different response.', 'वह छोटी-सी झिझक <em>स्ट्रूप इफ़ेक्ट</em> है: पढ़ना अपने-आप होता है, इसलिए दिमाग़ को एक आदत को जान-बूझकर रोकना पड़ता है। थेरेपी भी कुछ ऐसे ही काम करती है: अपने-आप आने वाले विचारों को पहचानना, और फिर अलग तरह से जवाब देना चुनना।')}</p><button type="button" class="btn btn--sm" data-go>${L('Try again', 'फिर से')}</button></div>`;
        $('[data-go]', el).focus();
      };
      el.addEventListener('click', e => {
        if (e.target.closest('[data-go]')) { round = 0; score = 0; times = []; next(); $('[data-a]', el).focus(); return; }
        const a = e.target.closest('[data-a]'); if (!a || a.disabled) return;
        times.push(performance.now() - t0);
        const ok = +a.dataset.a === cur; if (ok) score++;
        a.classList.add(ok ? 'ok' : 'no'); $('[data-a]', el).forEach(b => b.disabled = true);
        round++; setTimeout(() => { next(); const f = $('[data-a]', el); f && f.focus(); }, reduce ? 150 : 380);
      });
      intro(); document.addEventListener('nd:lang', () => state === 'intro' ? intro() : state === 'end' ? end() : null);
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
     BOOKING — our own calendar. Real availability comes from Asha's Google Calendar via our
     Apps Script backend (_backend/Code.gs); payment via Razorpay when booking.payOnline is true, otherwise the fee is settled separately.
     Flow: session type → calendar → times → details → summary → pay → verified → booked.
     "Booked" is shown ONLY after the backend confirms the booking (and, with payOnline, verifies the payment). Nothing is stored here.
     ================================================================= */
  const API = ND.booking || {};
  const TZ = 'Asia/Kolkata';
  const calOn = !!API.url;
  const TYPES = {
    discovery: { mins: API.discoveryDuration || 20, fee: API.discoveryFee || '200', en: 'Discovery call', hi: 'डिस्कवरी कॉल', dEn: 'A short call to see if it’s a fit', dHi: 'तालमेल देखने के लिए एक छोटी कॉल' },
    session: { mins: ND.duration || 50, fee: ND.fee || '', en: 'Individual session', hi: 'व्यक्तिगत सेशन', dEn: 'A full counselling session', dHi: 'पूरा काउंसलिंग सेशन' }
  };
  const ICON = {
    chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
  };
  const loc = () => lang() === 'hi' ? 'hi-IN' : 'en-IN';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // dates are handled as IST calendar keys "YYYY-MM-DD"
  const istKey = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const keyDate = k => new Date(k + 'T12:00:00+05:30');
  const addDays = (k, n) => istKey(new Date(keyDate(k).getTime() + n * 864e5));
  const dmy = k => k.split('-').reverse().join('/');                                   // dd/mm/yyyy
  const fmtDay = (k, o) => new Intl.DateTimeFormat(loc(), { timeZone: TZ, ...o }).format(keyDate(k));
  const fmtTime = iso => new Intl.DateTimeFormat(loc(), { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));
  const longWhen = iso => `${fmtDay(istKey(new Date(iso)), { weekday: 'long', day: 'numeric', month: 'long' })} (${dmy(istKey(new Date(iso)))}), ${fmtTime(iso)} IST`;
  const todayKey = () => istKey(new Date());
  const maxKey = () => addDays(todayKey(), API.aheadDays || 45);
  const monthStart = k => k.slice(0, 8) + '01';
  const monthEnd = k => { const [y, m] = k.split('-').map(Number); return istKey(new Date(Date.UTC(y, m, 0, 6))); };
  const shiftMonth = (k, n) => { const [y, m] = k.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1, 6)); return d.toISOString().slice(0, 8) + '01'; };

  /* ---- our backend: GET ?action=slots ---- */
  const cache = new Map();
  async function fetchSlots(type, start, end, fresh) {
    const key = `${type}|${start}|${end}`;
    if (!fresh && cache.has(key)) return cache.get(key);
    const q = new URLSearchParams({ action: 'slots', type, start, end });
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
    try {
      const res = await fetch(`${API.url}?${q}`, { signal: ctl.signal });
      if (!res.ok) throw new Error('slots ' + res.status);
      const j = await res.json();
      if (!j || j.error) throw new Error('slots ' + (j && j.error));
      const raw = j.data || {};
      const now = Date.now(), out = {};
      for (const [d, arr] of Object.entries(raw)) {
        const list = (Array.isArray(arr) ? arr : []).map(x => typeof x === 'string' ? x : (x.start || x.time)).filter(s => s && new Date(s).getTime() > now);
        if (list.length) out[d] = list;
      }
      cache.set(key, out);
      return out;
    } finally { clearTimeout(to); }
  }

  /* ---- booking UI: one card, two panes.
          LEFT  = who · session type · live summary · trust lines (sticky on desktop)
          RIGHT = stepper → [Date + Time] → [Details] → Done.   Mobile: single column + sticky bottom bar. ---- */
  const bkEl = $('[data-booking]');
  const st = { type: 'session', step: 'pick', view: monthStart(todayKey()), date: null, slot: null, slots: {}, loading: false, error: false, warn: '', done: null };
  const form = { name: '', email: '', phone: '', note: '', agree: false };
  const money = f => { const n = Number(String(f || '').replace(/[^\d.]/g, '')); return n ? '₹' + n.toLocaleString('en-IN') : ''; };
  const istHour = iso => Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(new Date(iso))) % 24;
  const shortDay = k => fmtDay(k, { weekday: 'short', day: 'numeric', month: 'short' });
  const TRUST = API.trust || [];
  const payNote = fee => { const p = API.payNote || []; const s = L(p[0] || 'The fee is paid by UPI before your session; details come with your confirmation email.', p[1] || 'फ़ीस सेशन से पहले UPI से दी जाती है; जानकारी पुष्टि ईमेल में आएगी।'); return s.replace(/\{fee\}/g, fee || L('the fee', 'फ़ीस')); };
  const confirmLabel = () => API.payOnline ? L(`Confirm & pay ${money(TYPES[st.type].fee)}`, `पुष्टि करें और ${money(TYPES[st.type].fee)} दें`) : L('Confirm booking', 'बुकिंग पक्की करें');
  const say = msg => { const l = $('[data-live]', bkEl); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };
  const waAsk = extra => wa(`Hi Asha, I’d like to book a ${TYPES[st.type].en.toLowerCase()}${extra || ''}.`);

  // smooth height change of a container while its content swaps (skipped under reduced motion)
  function morph(el, fn, anim) {
    if (reduce || !anim || !el) { fn(); return; }
    const h0 = el.offsetHeight; fn(); const h1 = el.offsetHeight;
    if (Math.abs(h1 - h0) < 2) return;
    el.style.height = h0 + 'px'; el.style.overflow = 'hidden'; void el.offsetHeight;
    el.style.transition = 'height .45s cubic-bezier(.2,.7,.2,1)'; el.style.height = h1 + 'px';
    const end = () => { el.style.height = el.style.overflow = el.style.transition = ''; el.removeEventListener('transitionend', end); };
    el.addEventListener('transitionend', end); setTimeout(end, 650);
  }

  function shell() {
    const ini = String(ND.name || 'A').split(/\s+/).map(w => w[0]).join('').slice(0, 2);
    const pf = ND.photo ? `<img class="bkc-pf" src="${esc(ND.photo)}" alt="" width="56" height="56" loading="lazy">` : `<span class="bkc-pf bkc-pf--ph" aria-hidden="true">${esc(ini)}</span>`;
    bkEl.innerHTML = `
      <aside class="bkc-l"><div class="bkc-l-in">
        <div class="bkc-who">${pf}<div><b>${esc(ND.name || '')}</b><small>${L('Counselling Psychologist', 'काउंसलिंग साइकोलॉजिस्ट')}</small></div></div>
        <div class="bkc-types" role="radiogroup" aria-label="${L('Session type', 'सेशन का प्रकार')}" data-types></div>
        <div class="bkc-sum" data-sum></div>
        ${TRUST.length ? `<ul class="bkc-trust">${TRUST.map(x => `<li>${ICON.check}<span>${esc(L(x[0], x[1]))}</span></li>`).join('')}</ul>` : ''}
      </div></aside>
      <div class="bkc-r">
        <ol class="bkc-steps" data-steps aria-label="${L('Booking steps', 'बुकिंग के चरण')}"></ol>
        <div class="bkc-stage" data-stage></div>
      </div>
      <div class="bkc-bar" data-bar hidden></div>
      <p class="sr-only" aria-live="polite" data-live></p>`;
  }
  function renderTypes() {
    const box = $('[data-types]', bkEl); if (!box) return;
    box.innerHTML = Object.entries(TYPES).map(([k, x]) => `<button type="button" role="radio" class="bkc-type" data-type="${k}" aria-checked="${st.type === k}" tabindex="${st.type === k ? 0 : -1}"><i aria-hidden="true"></i><span><b>${L(x.en, x.hi)}</b><small>${[money(x.fee), x.mins + ' ' + L('min', 'मिनट')].filter(Boolean).join(' · ')}</small></span></button>`).join('');
  }
  function renderSum() {
    const box = $('[data-sum]', bkEl); if (!box) return;
    const x = TYPES[st.done ? st.done.type : st.type], s = st.done ? st.done.start : st.slot, d = s ? istKey(new Date(s)) : st.date;
    const row = (k, v, ph) => `<div><dt>${k}</dt><dd${v ? '' : ' class="is-ph"'}>${v || ph}</dd></div>`;
    box.innerHTML = `<p class="bkc-sum-h">${st.done && st.done.status === 'confirmed' ? L('Booked', 'बुक हो गया') : L('Your booking', 'आपकी बुकिंग')}</p><dl>
      ${row(L('Session', 'सेशन'), `${L(x.en, x.hi)} · ${x.mins} ${L('min', 'मिनट')}`)}
      ${row(L('Date', 'तारीख़'), d ? shortDay(d) : '', L('Not chosen yet', 'अभी नहीं चुनी'))}
      ${row(L('Time', 'समय'), s ? fmtTime(s) + ' IST' : '', L('Not chosen yet', 'अभी नहीं चुना'))}
      ${money(x.fee) ? row(L('Fee', 'फ़ीस'), money(x.fee)) : ''}</dl>`;
  }
  function renderSteps() {
    const box = $('[data-steps]', bkEl); if (!box) return;
    const cur = st.done ? 4 : st.step === 'details' ? 3 : st.date ? 2 : 1;
    box.innerHTML = [L('Date', 'तारीख़'), L('Time', 'समय'), L('Details', 'जानकारी')].map((n, i) => {
      const k = i + 1, done = k < cur, back = done && st.step === 'details' && !st.done;
      const inner = `<i aria-hidden="true">${done ? ICON.check : k}</i>${n}${done ? `<span class="sr-only"> (${L('done', 'पूरा')})</span>` : ''}`;
      return `<li class="${done ? 'is-done' : ''}${k === cur ? ' is-cur' : ''}"${k === cur ? ' aria-current="step"' : ''}>${back ? `<button type="button" data-goto="pick">${inner}</button>` : `<span>${inner}</span>`}</li>`;
    }).join('');
  }
  function renderBar() {
    const b = $('[data-bar]', bkEl); if (!b) return;
    if (st.done || st.error || st.step !== 'pick' || !calOn) { b.hidden = true; return; }
    const x = TYPES[st.type]; b.hidden = false;
    b.innerHTML = `<span>${st.slot ? `${shortDay(st.date)} · ${fmtTime(st.slot)}${money(x.fee) ? ' · ' + money(x.fee) : ''}` : L('Pick a date and time', 'तारीख़ और समय चुनें')}</span><button type="button" class="btn btn--sm" data-continue ${st.slot ? '' : 'disabled'}>${L('Continue', 'आगे बढ़ें')}</button>`;
  }
  function sync() { $$('[data-continue]', bkEl).forEach(b => { b.disabled = !st.slot; }); renderSum(); renderSteps(); renderBar(); }

  function renderStage(anim) {
    const box = $('[data-stage]', bkEl); if (!box) return;
    morph(box, () => {
      if (st.done) box.innerHTML = doneHTML();
      else if (st.step === 'details') box.innerHTML = detailsHTML();
      else {
        box.innerHTML = `<div class="bkc-pick"><div class="bkc-cal" data-cal></div><div class="bkc-times" data-slots></div>
          ${calOn ? `<div class="bkc-go"><button type="button" class="btn" data-continue ${st.slot ? '' : 'disabled'}>${L('Continue', 'आगे बढ़ें')} <span aria-hidden="true">→</span></button></div>` : ''}</div>`;
        renderCal(); renderSlots();
      }
    }, anim);
  }
  function renderCal() {
    const box = $('[data-cal]', bkEl); if (!box) return;
    const v = st.view, tk = todayKey(), mk = maxKey();
    const canPrev = v > monthStart(tk), canNext = shiftMonth(v, 1) <= mk;
    const wd = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(loc(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))));
    const offset = (keyDate(v).getUTCDay() + 6) % 7, days = Number(monthEnd(v).slice(8));
    const cells = Array(offset).fill(null);
    for (let d = 1; d <= days; d++) cells.push(v.slice(0, 8) + String(d).padStart(2, '0'));
    while (cells.length % 7) cells.push(null);
    let weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    weeks = weeks.filter(w => w.some(k => k && k >= tk));                    // start at the current week, hide past weeks
    const open = k => !!k && k >= tk && k <= mk && (st.slots[k] || []).length > 0;
    const all = weeks.flat().filter(Boolean);
    const focusK = (st.date && all.includes(st.date) && st.date) || all.find(open) || all.find(k => k >= tk) || all[0];
    let h = `<div class="bk-cal-h"><button type="button" class="bk-nav" data-mnav="-1" ${canPrev ? '' : 'disabled'} aria-label="${L('Previous month', 'पिछला महीना')}">${ICON.chevL}</button>
      <div class="bk-month">${new Intl.DateTimeFormat(loc(), { month: 'long', year: 'numeric', timeZone: TZ }).format(keyDate(v))}</div>
      <button type="button" class="bk-nav" data-mnav="1" ${canNext ? '' : 'disabled'} aria-label="${L('Next month', 'अगला महीना')}">${ICON.chevR}</button></div>
      <div class="bk-wd" aria-hidden="true">${wd.map(d => `<span>${d}</span>`).join('')}</div><div class="bk-days">`;
    weeks.flat().forEach(k => {
      if (!k) { h += '<span></span>'; return; }
      const o = open(k), n = (st.slots[k] || []).length;
      const label = `${fmtDay(k, { weekday: 'long', day: 'numeric', month: 'long' })}${k === tk ? ', ' + L('today', 'आज') : ''}, ${st.loading ? L('loading', 'लोड हो रहा है') : o ? L(`${n} open times`, `${n} समय ख़ाली`) : L('no openings', 'कोई समय नहीं')}`;
      h += `<button type="button" class="bk-day${o ? ' is-open' : ''}${k === tk ? ' is-today' : ''}${k < tk ? ' is-past' : ''}${st.date === k ? ' is-sel' : ''}" data-date="${k}"${o ? '' : ' aria-disabled="true"'} tabindex="${k === focusK ? 0 : -1}" aria-label="${label}"${st.date === k ? ' aria-pressed="true"' : ''}>${Number(k.slice(8))}</button>`;
    });
    box.innerHTML = h + '</div>';
    box.classList.toggle('is-busy', st.loading);
  }
  function renderSlots() {
    const box = $('[data-slots]', bkEl); if (!box) return;
    if (!calOn) {
      const u = waAsk(), e = mail('Session booking', `Hi Asha, I’d like to book a ${TYPES[st.type].en.toLowerCase()}.`);
      box.innerHTML = `<div class="bkc-hint"><b>${L('Live times are being set up', 'उपलब्ध समय जोड़े जा रहे हैं')}</b><p>${L('Open slots from Asha’s calendar will appear here soon. Until then, message her and she’ll find a time with you.', 'आशा के कैलेंडर के ख़ाली समय जल्द यहाँ दिखेंगे। तब तक उन्हें संदेश भेजें — वे आपके साथ समय तय करेंगी।')}</p><div class="bk-alt">${u ? `<a class="btn btn--sm" href="${u}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${e ? `<a class="btn btn--sm btn--ghost" href="${e}">${L('Email', 'ईमेल')}</a>` : ''}</div></div>`;
      return;
    }
    if (st.error) {
      const u = waAsk();
      box.innerHTML = `<div class="bkc-hint" role="alert"><b>${L('We couldn’t load live availability', 'उपलब्ध समय लोड नहीं हो सके')}</b><p>${L('Nothing has been booked. Please try again in a moment, or message Asha directly.', 'कोई बुकिंग नहीं हुई है। कृपया थोड़ी देर में फिर कोशिश करें, या आशा को सीधे संदेश भेजें।')}</p><div class="bk-alt"><button type="button" class="btn btn--sm" data-retry>${L('Try again', 'फिर कोशिश करें')}</button>${u ? `<a class="btn btn--sm btn--ghost" href="${u}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div></div>`;
      return;
    }
    if (st.loading) { box.innerHTML = `<div class="bkc-skel" aria-hidden="true"><b></b>${'<i></i>'.repeat(7)}</div><p class="sr-only">${L('Loading live availability…', 'उपलब्ध समय लोड हो रहे हैं…')}</p>`; return; }
    const anyOpen = Object.keys(st.slots).some(k => k >= todayKey() && k <= maxKey());
    if (!anyOpen) {
      const canNext = shiftMonth(st.view, 1) <= maxKey(), u = waAsk(', but couldn’t find a time online');
      box.innerHTML = `<div class="bkc-hint"><b>${L('No openings left this month', 'इस महीने कोई समय ख़ाली नहीं')}</b><div class="bk-alt">${canNext ? `<button type="button" class="btn btn--sm" data-mnav="1">${L('See next month', 'अगला महीना देखें')} →</button>` : ''}${u ? `<a class="btn btn--sm btn--ghost" href="${u}" target="_blank" rel="noopener">${L('Ask on WhatsApp', 'WhatsApp पर पूछें')}</a>` : ''}</div></div>`;
      return;
    }
    if (!st.date) { box.innerHTML = `<p class="bkc-tip">${L('Choose a highlighted date to see open times.', 'ख़ाली समय देखने के लिए हाइलाइट की गई तारीख़ चुनें।')}</p>`; return; }
    const list = st.slots[st.date] || [];
    const G = [[L('Morning', 'सुबह'), h => h < 12], [L('Afternoon', 'दोपहर'), h => h >= 12 && h < 17], [L('Evening', 'शाम'), h => h >= 17]];
    box.innerHTML = `<p class="bkc-times-h">${fmtDay(st.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>` +
      G.map(([n, f]) => { const xs = list.filter(s => f(istHour(s))); return xs.length ? `<div class="bkc-grp"><span class="bkc-grp-n">${n}</span><div class="bkc-chips" role="group" aria-label="${n}, IST">${xs.map((s, i) => `<button type="button" class="bk-slot" style="--i:${i}" data-slot="${s}" aria-pressed="${st.slot === s}">${fmtTime(s)}</button>`).join('')}</div></div>` : ''; }).join('') +
      (st.warn ? `<p class="bk-err" role="alert">${st.warn}</p>` : '');
  }
  function detailsHTML() {
    const x = TYPES[st.type], fee = money(x.fee);
    if (fitNote && !form.note.includes('Fit check:')) form.note = (form.note ? form.note + '\n' : '') + fitNote;
    const consent = ND.consentFormUrl ? `<a href="${esc(ND.consentFormUrl)}" target="_blank" rel="noopener">${L('consent &amp; confidentiality terms', 'सहमति और गोपनीयता शर्तों')}</a>` : `<a href="/terms/" target="_blank">${L('terms of service', 'सेवा की शर्तों')}</a>`;
    const pay = API.payOnline
      ? L(`You’ll pay ${fee} securely with Razorpay (UPI, cards, netbanking). Your time is held for a few minutes and confirmed once payment is complete.`, `आप Razorpay से ${fee} का सुरक्षित भुगतान करेंगे (UPI, कार्ड, नेटबैंकिंग)। तब तक आपका समय कुछ मिनट के लिए रोका जाता है और भुगतान पूरा होते ही पक्का हो जाता है।`)
      : payNote(fee);
    return `<form class="bkc-form" data-form novalidate>
      <button type="button" class="bkc-back" data-goto="pick"><span aria-hidden="true">←</span> ${L('Change time', 'समय बदलें')}</button>
      <p class="bkc-when">${longWhen(st.slot)}</p>
      <div class="bkc-fields">
        <label class="bk-field"><span>${L('Name', 'नाम')} <em>${L('(first name is fine)', '(सिर्फ़ पहला नाम भी चलेगा)')}</em></span><input data-bf="name" autocomplete="given-name" required value="${esc(form.name)}"></label>
        <label class="bk-field"><span>${L('Email', 'ईमेल')} <em>${L('(for the Meet link)', '(Meet लिंक के लिए)')}</em></span><input data-bf="email" type="email" autocomplete="email" required value="${esc(form.email)}"></label>
        <label class="bk-field bk-field--w"><span>${L('Phone / WhatsApp', 'फ़ोन / WhatsApp')} <em>${L('(optional)', '(वैकल्पिक)')}</em></span><input data-bf="phone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(form.phone)}"></label>
        <label class="bk-field bk-field--w"><span>${L('Anything you’d like Asha to know?', 'आशा को कुछ बताना चाहें?')} <em>${L('(optional)', '(वैकल्पिक)')}</em></span><textarea data-bf="note" rows="2">${esc(form.note)}</textarea></label>
      </div>
      <label class="bkc-agree"><input type="checkbox" data-bf="agree" ${form.agree ? 'checked' : ''} required><span>${L(`I’ve read the <a href="/privacy/" target="_blank">privacy notice</a> and agree to the ${consent}.`, `मैंने <a href="/privacy/" target="_blank">गोपनीयता सूचना</a> पढ़ ली है और ${consent} से सहमत हूँ।`)}</span></label>
      <button type="submit" class="btn btn--block" data-confirm ${form.agree ? '' : 'disabled'} aria-describedby="bk-agree-hint">${confirmLabel()}</button>
      <p class="bk-small" id="bk-agree-hint"${form.agree ? ' hidden' : ''}>${L('Tick the box above to continue.', 'आगे बढ़ने के लिए ऊपर का बॉक्स टिक करें।')}</p>
      <p class="bk-err" data-ferr role="alert" hidden></p>
      <p class="bkc-pay">${pay}</p>
      <p class="bk-small">${L('This is not for emergencies.', 'यह आपात स्थिति के लिए नहीं है।')} <a href="#crisis">${L('Crisis helplines', 'संकट हेल्पलाइन')}</a></p>
    </form>`;
  }
  function doneHTML() {
    const b = st.done, x = TYPES[b.type], ok = b.status === 'confirmed', cf = b.status === 'conflict';
    const first = b.first ? ', ' + esc(b.first) : '';
    const u = wa(`Hi Asha, I just booked a ${x.en.toLowerCase()} for ${longWhen(b.start)}.`);
    const h = ok ? L(`You’re booked${first}.`, `आपकी बुकिंग हो गई${first}।`)
      : cf ? L('Payment received, but that time was just taken', 'भुगतान मिला, पर वह समय अभी-अभी बुक हो गया')
      : L('Payment received, confirming your booking', 'भुगतान मिला, बुकिंग की पुष्टि हो रही है');
    const p = ok ? L('Your Google Meet link has been sent to your email, with a calendar invite.', 'Google Meet लिंक और कैलेंडर इनवाइट आपके ईमेल पर भेज दिए गए हैं।') + (API.payOnline ? '' : ' ' + payNote(money(x.fee)))
      : cf ? L('Asha has been notified and will contact you today to choose another time or refund you in full.', 'आशा को सूचना दे दी गई है; वे आज ही आपसे संपर्क करके दूसरा समय तय करेंगी या पूरा पैसा लौटा देंगी।')
      : L('We couldn’t confirm it from this page, but the system checks every few minutes. You’ll get a confirmation email shortly. If nothing arrives within 15 minutes, please message Asha.', 'इस पेज से पुष्टि नहीं हो सकी, पर सिस्टम हर कुछ मिनट में जाँच करता है। जल्द ही आपको पुष्टि ईमेल मिलेगा। 15 मिनट में कुछ न आए तो आशा को संदेश भेजें।');
    return `<div class="bkc-done" role="status" tabindex="-1">
      <div class="seal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></div>
      <h3>${h}</h3>
      <p class="bkc-when">${longWhen(b.start)}</p>
      <p>${p}</p>
      <div class="bk-alt">${cf ? '' : `<button type="button" class="btn btn--sm" data-ics>${L('Add to calendar (.ics)', 'कैलेंडर में जोड़ें (.ics)')}</button>`}
        ${ND.consentFormUrl ? `<a class="btn btn--sm btn--ghost" href="${esc(ND.consentFormUrl)}" target="_blank" rel="noopener">${L('Fill the consent form', 'सहमति फ़ॉर्म भरें')}</a>` : ''}
        ${u ? `<a class="btn btn--sm btn--ghost" href="${u}" target="_blank" rel="noopener">${L('WhatsApp Asha', 'आशा को WhatsApp करें')}</a>` : ''}</div>
      <p class="bk-small">${ND.consentFormUrl ? L('Please fill the short consent form before your first session. ', 'कृपया पहले सेशन से पहले छोटा सहमति फ़ॉर्म भर दें। ') : ''}${L('To reschedule or cancel, just reply to your confirmation email.', 'समय बदलने या रद्द करने के लिए बस पुष्टि ईमेल का जवाब दें।')}</p>
    </div>`;
  }
  function renderAll(anim) { renderTypes(); renderStage(anim); sync(); }

  let loadSeq = 0;
  async function loadMonth(fresh) {
    if (!calOn) { renderCal(); renderSlots(); return; }
    const seq = ++loadSeq, tk = todayKey();
    const start = st.view < tk ? tk : st.view, end = monthEnd(st.view) > maxKey() ? maxKey() : monthEnd(st.view);
    st.loading = true; st.error = false; renderCal(); renderSlots(); sync();
    try {
      const got = await fetchSlots(st.type, start, end, fresh);
      if (seq !== loadSeq) return;
      st.slots = got; st.loading = false;
      if (st.date && !got[st.date]) { st.date = null; st.slot = null; }
      if (st.slot && !(got[st.date] || []).includes(st.slot)) st.slot = null;
    } catch (e) {
      if (seq !== loadSeq) return;
      st.loading = false; st.error = true; st.slots = {};
    }
    if (st.step === 'pick' && !st.done) { const box = $('[data-stage]', bkEl); morph(box, () => { renderCal(); renderSlots(); }, true); }
    sync();
  }
  let start = () => { shell(); st.slots = {}; renderAll(); loadMonth(); };
  function choose(type, slot) {      // used by the Next-available chip, the journey options and the type toggle
    if (type) st.type = type;
    if (slot) { const k = istKey(new Date(slot)); st.view = monthStart(k); st.date = k; st.slot = slot; }
    else { st.view = monthStart(todayKey()); st.date = null; st.slot = null; }
    st.step = 'pick'; st.warn = ''; st.done = null; start();
  }
  function goStep(step) {
    st.step = step; renderAll(true);
    if (step === 'details') { const n = $('[data-bf=name]', bkEl); n && n.focus({ preventScroll: true }); if (innerWidth < 860) scrollToEl(bkEl); }
    else { const s = $('.bk-slot[aria-pressed=true]', bkEl) || $('.bk-day[tabindex="0"]', bkEl); s && s.focus({ preventScroll: true }); }
  }

  /* ---- confirm → hold the slot on our backend (it re-checks availability, so no double booking)
          → [payOnline: Razorpay checkout → backend verifies the payment signature] → booked ---- */
  const post = async body => {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 90000);
    try {
      const res = await fetch(API.url, { method: 'POST', body: JSON.stringify(body), signal: ctl.signal });   // text/plain → no CORS preflight
      return await res.json();
    } finally { clearTimeout(to); }
  };
  let busy = false;
  const btnReset = () => { busy = false; const b = $('[data-confirm]', bkEl); if (b) { b.disabled = !form.agree; b.textContent = confirmLabel(); } };
  const showErr = msg => { const e = $('[data-ferr]', bkEl); if (e) { e.hidden = false; e.innerHTML = msg; } btnReset(); };
  const contactLine = () => { const u = wa(`Hi Asha, I tried to book a ${TYPES[st.type].en.toLowerCase()} online.`); return u ? ` <a href="${u}" target="_blank" rel="noopener">${L('Message on WhatsApp', 'WhatsApp करें')}</a>` : ''; };
  let rzpReady = null;
  const loadRzp = () => rzpReady || (rzpReady = window.Razorpay ? Promise.resolve() : loadScript('https://checkout.razorpay.com/v1/checkout.js').catch(e => { rzpReady = null; throw e; }));

  // no reply (timeout / network): the backend may still have booked it, so say so honestly and don't invite a double booking
  function unsure() {
    const e = $('[data-ferr]', bkEl), b = $('[data-confirm]', bkEl);
    if (b) { b.disabled = true; b.textContent = L('Check your email first', 'पहले अपना ईमेल देखें'); }
    if (e) { e.hidden = false; e.innerHTML = L('We didn’t get a reply from the booking system in time, so your booking <b>may have gone through</b>. Please check your email (and spam) for a confirmation in the next few minutes before trying again.', 'बुकिंग सिस्टम से समय पर जवाब नहीं मिला, इसलिए हो सकता है <b>आपकी बुकिंग हो चुकी हो</b>। दोबारा कोशिश करने से पहले कुछ मिनट में अपना ईमेल (और स्पैम) देख लें।') + contactLine(); }
    cache.clear();
    setTimeout(() => { busy = false; const x = $('[data-confirm]', bkEl); if (x) { x.disabled = !form.agree; x.textContent = confirmLabel(); } }, 120000);
  }
  async function confirm() {
    const f = k => $(`[data-bf=${k}]`, bkEl);
    let bad = null;
    ['name', 'email'].forEach(k => { const el = f(k), ok = el.value.trim() && el.checkValidity(); el.setAttribute('aria-invalid', String(!ok)); if (!ok && !bad) bad = el; });
    if (bad) { showErr(L('Please add your name and a valid email, so the confirmation and Meet link can reach you.', 'कृपया अपना नाम और सही ईमेल लिखें, ताकि पुष्टि और Meet लिंक आप तक पहुँचे।')); bad.focus(); return; }
    if (!f('agree').checked) { f('agree').setAttribute('aria-invalid', 'true'); showErr(L('Please tick the box to agree to the privacy notice and terms.', 'कृपया गोपनीयता सूचना और शर्तों से सहमति के लिए बॉक्स पर टिक करें।')); f('agree').focus(); return; }
    ['name', 'email', 'phone', 'note'].forEach(k => form[k] = f(k).value.trim());
    const btn = $('[data-confirm]', bkEl); busy = true; btn.disabled = true; btn.textContent = API.payOnline ? L('Holding your time…', 'आपका समय रोका जा रहा है…') : L('Booking your time… this can take up to 30 seconds', 'आपका समय बुक हो रहा है… इसमें 30 सेकंड तक लग सकते हैं');
    $('[data-ferr]', bkEl).hidden = true;
    let h;
    try { [h] = await Promise.all([post({ action: 'hold', type: st.type, slot: st.slot, name: form.name, email: form.email, phone: form.phone, note: form.note }), API.payOnline ? loadRzp() : null]); }
    catch (e) { unsure(); return; }
    if (h.error === 'taken') {
      cache.clear(); st.slot = null; st.step = 'pick'; st.warn = L('Sorry, that time was just taken. Please choose another.', 'माफ़ कीजिए, यह समय अभी-अभी बुक हो गया। कृपया दूसरा समय चुनें।');
      renderAll(true); loadMonth(true); return;
    }
    if (h.error === 'too_many_holds') { showErr(L('You already have a booking in progress. Please finish it, or try again in about 15 minutes.', 'आपकी एक बुकिंग पहले से प्रक्रिया में है। उसे पूरा करें, या लगभग 15 मिनट बाद फिर कोशिश करें।')); return; }
    if (!h.error && h.status) { finish(h.status, h); return; }     // booked directly (no online payment)
    if (h.error || !h.orderId) { showErr(L('Online booking isn’t available right now. Nothing was booked or charged.', 'ऑनलाइन बुकिंग अभी उपलब्ध नहीं है। कोई बुकिंग या भुगतान नहीं हुआ।') + contactLine()); return; }
    pay(h);
  }

  function pay(h) {
    const x = TYPES[st.type];
    let settled = false;
    const rzp = new window.Razorpay({
      key: h.keyId, order_id: h.orderId, amount: h.amount, currency: h.currency || 'INR',
      name: ND.brand || 'Navyadrishti', description: `${x.en} · ${longWhen(st.slot)}`,
      prefill: { name: form.name, email: form.email, contact: form.phone },
      notes: { bookingId: h.bookingId }, theme: { color: '#3B2A5C' },
      timeout: (h.holdMinutes || 12) * 60,
      handler: async resp => {
        settled = true;
        const b = $('[data-confirm]', bkEl); if (b) { b.disabled = true; b.textContent = L('Payment received, confirming…', 'भुगतान मिला, पुष्टि हो रही है…'); }
        let v = null;
        try { v = await post({ action: 'verify', bookingId: h.bookingId, ...resp }); } catch (e) { v = null; }
        finish(v && v.status ? v.status : 'unknown', v);
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          post({ action: 'release', bookingId: h.bookingId }).catch(() => {});
          showErr(L('Payment wasn’t completed, so nothing was booked. You can try again.', 'भुगतान पूरा नहीं हुआ, इसलिए कोई बुकिंग नहीं हुई। आप फिर कोशिश कर सकते हैं।'));
        }
      }
    });
    rzp.on('payment.failed', () => { /* Razorpay shows the reason and lets them retry inside the same window */ });
    rzp.open();
  }

  function finish(status, v) {
    const start = (v && v.start) || st.slot, mins = TYPES[st.type].mins;
    st.done = { type: st.type, start, end: (v && v.end) || new Date(new Date(start).getTime() + mins * 6e4).toISOString(), status, first: form.name.split(/\s+/)[0] };
    form.name = form.email = form.phone = form.note = ''; form.agree = false; fitNote = '';      // forget personal data
    cache.clear(); renderAll(true); refreshNext();
    const d = $('.bkc-done', bkEl); d && d.focus({ preventScroll: true }); scrollToEl(bkEl);
  }
  function ics(b) {
    const z = s => new Date(s).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const x = TYPES[b.type];
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Navyadrishti//Booking//EN', 'BEGIN:VEVENT', `UID:${z(b.start)}-${b.type}@navyadrishti`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(b.start)}`, `DTEND:${z(b.end)}`, `SUMMARY:${x.en} with ${ND.name || 'Asha'} (${ND.brand || ''})`, 'DESCRIPTION:Online on Google Meet. The Meet link is in your confirmation email.', 'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Session in 30 minutes', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'session.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  if (bkEl) {
    bkEl.addEventListener('click', e => {
      const tg = e.target;
      const ty = tg.closest('[data-type]'); if (ty) { if (ty.dataset.type !== st.type || st.done) { choose(ty.dataset.type); say(L(TYPES[st.type].en, TYPES[st.type].hi)); } return; }
      const mn = tg.closest('[data-mnav]'); if (mn && !mn.disabled) { st.view = shiftMonth(st.view, +mn.dataset.mnav); st.date = null; st.slot = null; st.warn = ''; loadMonth(); return; }
      const dy = tg.closest('[data-date]');
      if (dy) {
        if (dy.getAttribute('aria-disabled') === 'true') return;
        st.date = dy.dataset.date; st.slot = null; st.warn = '';
        morph($('[data-stage]', bkEl), () => { renderCal(); renderSlots(); }, true); sync();
        const f = $(`.bk-day[data-date="${st.date}"]`, bkEl); f && f.focus({ preventScroll: true });
        say(`${fmtDay(st.date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${L(`${(st.slots[st.date] || []).length} open times`, `${(st.slots[st.date] || []).length} समय ख़ाली`)}`);
        const s = $('[data-slots]', bkEl); innerWidth < 860 && s && s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
        return;
      }
      const sl = tg.closest('[data-slot]');
      if (sl) { st.slot = sl.dataset.slot; st.warn = ''; $$('.bk-slot', bkEl).forEach(b => b.setAttribute('aria-pressed', String(b === sl))); sync(); say(`${L('Selected', 'चुना गया')} ${longWhen(st.slot)}`); return; }
      if (tg.closest('[data-continue]')) { if (st.slot) goStep('details'); return; }
      if (tg.closest('[data-goto]')) { goStep('pick'); return; }
      if (tg.closest('[data-ics]')) { ics(st.done); return; }
      if (tg.closest('[data-retry]')) { cache.clear(); loadMonth(true); }
    });
    bkEl.addEventListener('submit', e => { e.preventDefault(); confirm(); });
    bkEl.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.bf; if (k) { form[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; e.target.removeAttribute('aria-invalid'); } });
    bkEl.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.bf === 'agree') { form.agree = e.target.checked; e.target.removeAttribute('aria-invalid'); const b = $('[data-confirm]', bkEl), h = $('#bk-agree-hint', bkEl); if (b && !busy) b.disabled = !form.agree; if (h) h.hidden = form.agree; } });
    bkEl.addEventListener('keydown', e => {
      const d = e.target.closest && e.target.closest('.bk-day');
      if (d) {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        let t = null;
        if (step) t = $(`.bk-day[data-date="${addDays(d.dataset.date, step)}"]`, bkEl);
        else if (e.key === 'Home' || e.key === 'End') { const all = $$('.bk-day', bkEl); t = e.key === 'Home' ? all[0] : all[all.length - 1]; }
        if (t) { e.preventDefault(); $$('.bk-day', bkEl).forEach(x => x.tabIndex = -1); t.tabIndex = 0; t.focus(); }
        return;
      }
      const r = e.target.closest && e.target.closest('[role=radio]');
      if (r && /^Arrow/.test(e.key)) { e.preventDefault(); const o = r.dataset.type === 'session' ? 'discovery' : 'session'; choose(o); const n = $(`[data-type="${o}"]`, bkEl); n && n.focus(); }
    });
    document.addEventListener('nd:lang', () => { if (!bkEl.querySelector('.bkc-l')) return; const f = $('[data-form]', bkEl); shell(); renderAll(); if (f) { const n = $('[data-bf=name]', bkEl); n && n.focus({ preventScroll: true }); } });
    // lazy start: only hit the API when the booking section is near (or the chip needs it)
    if (calOn && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); if (!bkEl.querySelector('.bkc-l')) start(); } }, { rootMargin: '600px 0px' }); io.observe(bkEl); } else start();
  }
  // journey "Choose how to start" options pre-select the session type
  document.addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (p && calOn && bkEl) { choose(p.dataset.pick); } });

  /* ---- "Next available" chips: first REAL open Individual-session slot; hidden otherwise ---- */
  const chips = $$('[data-next]');
  let nextSlot = null;
  function paintNext() {
    chips.forEach(c => {
      if (!nextSlot) { c.hidden = true; return; }
      const k = istKey(new Date(nextSlot));
      const day = k === todayKey() ? L('Today', 'आज') : k === addDays(todayKey(), 1) ? L('Tomorrow', 'कल') : fmtDay(k, { weekday: 'short', day: 'numeric', month: 'short' });
      $('[data-next-label]', c).textContent = `${day}, ${fmtTime(nextSlot)} IST`;
      c.setAttribute('aria-label', `${L('Next available', 'अगला ख़ाली समय')}: ${longWhen(nextSlot)}. ${L('Book this time', 'यह समय बुक करें')}`);
      c.hidden = false;
    });
  }
  async function refreshNext() {
    if (!calOn || !chips.length) return;
    try {
      const tk = todayKey(), got = await fetchSlots('session', tk, addDays(tk, Math.min(API.aheadDays || 45, 30)), true);
      const k = Object.keys(got).sort()[0];
      nextSlot = k ? got[k][0] : null;
    } catch (e) { nextSlot = null; }
    paintNext();
  }
  if (calOn && chips.length) {
    (window.requestIdleCallback || (f => setTimeout(f, 300)))(refreshNext, { timeout: 2500 });
    document.addEventListener('nd:lang', paintNext);
    chips.forEach(c => c.addEventListener('click', () => {
      if (!nextSlot) return;
      if (!bkEl) { location.href = '/#book'; return; }
      choose('session', nextSlot); scrollToEl($('#book'));
      setTimeout(() => { const n = $('[data-bf=name]', bkEl); n && n.focus({ preventScroll: true }); }, reduce ? 50 : 1200);
    }));
  }
})();
/* motifs: animate only on screen */
(() => {
  const ms = document.querySelectorAll('.motif'); if (!ms.length || !('IntersectionObserver' in window)) { ms.forEach(m => m.classList.add('live')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)));
  ms.forEach(m => io.observe(m));
})();
