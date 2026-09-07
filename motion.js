/* Movimento sofisticado e discreto — draphaula.com.br
   Depende de GSAP 3.13 (+ ScrollTrigger, SplitText) e Lenis, carregados por CDN antes deste arquivo.
   Se qualquer dependência faltar, ou se o visitante preferir menos movimento, nada aqui roda e o site
   continua exatamente como está sem animações. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !window.gsap || !window.ScrollTrigger) return;

  const root = document.documentElement;
  const fine = !matchMedia('(pointer: coarse)').matches;
  const desktop = matchMedia('(min-width: 921px)').matches;
  const mobile = matchMedia('(max-width: 680px)').matches;

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  root.classList.add('motion');

  // O observador antigo (.reveal) sai de cena: o GSAP passa a controlar cada revelação.
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));

  /* ---------- 7. Rolagem suave (desktop com mouse) ---------- */
  let lenis = null;
  if (fine && desktop && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.95 });
    root.classList.add('lenis-on');
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2 || !document.querySelector(id)) return;
        e.preventDefault();
        lenis.scrollTo(id, { offset: -80, duration: 1.1 });
        history.pushState(null, '', id);
      });
    });
  }

  const ease = 'power3.out';
  const q = (s, c = document) => c.querySelector(s);
  const qa = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- 2. Revelação de texto linha a linha ---------- */
  const splits = [];
  function revealText(el, opts = {}) {
    let words = [el];
    if (window.SplitText) {
      const split = SplitText.create(el, { type: 'words', wordsClass: 'mo-word', aria: /^H\d$/.test(el.tagName) ? 'auto' : 'none' });
      splits.push(split);
      words = split.words;
    }
    gsap.set(words, { yPercent: 40, opacity: 0, filter: 'blur(6px)' });
    return gsap.to(words, {
      yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 0.85, ease, stagger: 0.028,
      clearProps: 'filter',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      ...opts,
    });
  }

  const pending = [];
  function fadeUp(targets, vars = {}) {
    const els = typeof targets === 'string' ? qa(targets) : targets;
    if (!els.length) return;
    gsap.set(els, { y: 26, opacity: 0 });
    pending.push(...els);
    ScrollTrigger.batch(els, {
      start: 'top bottom-=40px', once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease, stagger: 0.09, ...vars }),
    });
  }

  /* ---------- 1. Hero em camadas ---------- */
  function hero() {
    const heroEl = q('.hero');
    if (!heroEl) return;
    const plaque = q('.brand-plaque'), wa = q('.top-whatsapp'), copy = q('.hero-copy'), stage = q('.portrait-stage');
    const portrait = q('.portrait-composite');

    // Sequência de entrada (uma vez, ao carregar)
    const intro = gsap.timeline({ defaults: { ease, duration: 0.9 } });
    intro
      .from(plaque, { y: 22, opacity: 0, scale: 0.985, duration: 1.1 }, 0.05)
      .from(wa, { y: 18, opacity: 0 }, 0.3)
      .from(stage, { opacity: 0, y: 30, scale: 0.97, duration: 1.3 }, 0.2)
      .add(revealText(q('h1', copy), { scrollTrigger: null, delay: 0 }), 0.45)
      .from(q('.hero-lead', copy), { y: 18, opacity: 0 }, 0.95)
      .from(qa('.hero-specialties a', copy), { y: 16, opacity: 0, stagger: 0.12 }, 1.1)
      .from([q('.plain-whatsapp', copy), q('small', copy)], { y: 12, opacity: 0, stagger: 0.1 }, 1.3)
      .from(q('.ornament-line', copy), { opacity: 0, scale: 0.6 }, 0.6);

    // Parallax por scroll: cada camada em uma profundidade
    const scrub = { trigger: heroEl, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to(stage, { yPercent: mobile ? 6 : 12, ease: 'none', scrollTrigger: scrub });
    gsap.to(q('.brand-row'), { y: mobile ? -14 : -34, ease: 'none', scrollTrigger: scrub });
    gsap.to(copy, { y: mobile ? -8 : -22, ease: 'none', scrollTrigger: scrub });

    // Resposta ao mouse (só desktop com ponteiro fino), poucos pixels
    if (fine && desktop && portrait) {
      const toX = gsap.quickTo(portrait, 'x', { duration: 0.9, ease: 'power2.out' });
      const toY = gsap.quickTo(portrait, 'y', { duration: 0.9, ease: 'power2.out' });
      const toRx = gsap.quickTo(portrait, 'rotationY', { duration: 0.9, ease: 'power2.out' });
      const toPx = gsap.quickTo(plaque, 'x', { duration: 1.2, ease: 'power2.out' });
      gsap.set(portrait, { transformPerspective: 900 });
      heroEl.addEventListener('pointermove', (e) => {
        const r = heroEl.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        toX(nx * 14); toY(ny * 10); toRx(nx * 4); toPx(nx * -6);
      });
      heroEl.addEventListener('pointerleave', () => { toX(0); toY(0); toRx(0); toPx(0); });
    }
  }

  /* ---------- 3. Transições em camadas de papel ---------- */
  function paperStack() {
    const sections = qa('.site-canvas > section');
    sections.forEach((s, i) => {
      const next = sections[i + 1];
      if (!next) return;
      s.classList.add('mo-sheet');
      const dim = document.createElement('i'); dim.className = 'mo-dim'; dim.setAttribute('aria-hidden', 'true'); s.appendChild(dim);
      gsap.to(s, {
        scale: mobile ? 0.985 : 0.975, y: -10, '--dim': 0.12, transformOrigin: 'center top', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 25%', scrub: true },
      });
      gsap.from(next, {
        y: mobile ? 24 : 44, ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 45%', scrub: true },
      });
    });
  }

  /* ---------- 4. Trajetória: linha do tempo + foto viva ---------- */
  function story() {
    const copy = q('.story-copy'), img = q('.story-image img'), fig = q('.story-image');
    if (!copy) return;
    const line = document.createElement('i');
    line.className = 'mo-timeline'; line.setAttribute('aria-hidden', 'true');
    copy.appendChild(line);
    copy.classList.add('has-timeline');
    const ps = qa('p', copy);
    const placeLine = () => {
      if (!ps.length) return;
      const first = ps[0], last = ps[ps.length - 1];
      const top = first.offsetTop + parseFloat(getComputedStyle(first).fontSize) * 0.62;
      const bottom = last.offsetTop + parseFloat(getComputedStyle(last).fontSize) * 0.62 + 8;
      line.style.top = top + 'px';
      line.style.height = Math.max(0, bottom - top) + 'px';
      line.style.left = (first.offsetLeft + 3) + 'px';
    };
    placeLine();
    ScrollTrigger.addEventListener('refresh', placeLine);
    gsap.set(line, { scaleY: 0, transformOrigin: 'top' });
    gsap.to(line, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: copy, start: 'top 65%', end: 'bottom 70%', scrub: 0.4 } });
    ps.forEach((p) => {
      gsap.set(p, { opacity: 0, x: -14 });
      pending.push(p);
      ScrollTrigger.create({
        trigger: p, start: 'top 78%', once: true,
        onEnter: () => { p.classList.add('lit'); gsap.to(p, { opacity: 1, x: 0, duration: 0.8, ease }); },
      });
    });
    revealText(q('h2', copy));
    fadeUp([q('.eyebrow', copy), q('.small-ornament', copy)].filter(Boolean));
    if (img && fig) {
      gsap.fromTo(img, { scale: 1.16, yPercent: -5 }, { scale: 1.02, yPercent: 4, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
      revealText(q('figcaption', fig));
    }
  }

  /* ---------- 5. Serviços, cuidado, contato, mensagem ---------- */
  function sections() {
    revealText(q('.section-heading h2'));
    fadeUp('.section-heading .small-ornament');
    fadeUp('.service-grid article', { stagger: 0.1 });
    fadeUp('.care-strip > div', { stagger: 0.12 });

    revealText(q('.contact-copy h2'));
    fadeUp(qa('.contact-copy .small-ornament, .contact-copy h3, .contact-copy address, .hours-copy, .contact-meta div'));
    fadeUp('.contact-actions a', { stagger: 0.08 });
    const still = q('.contact-still'), stillImg = q('.contact-still img');
    if (still && stillImg) {
      gsap.fromTo(stillImg, { scale: 1.14, yPercent: 5 }, { scale: 1.02, yPercent: -4, ease: 'none', scrollTrigger: { trigger: still, start: 'top bottom', end: 'bottom top', scrub: true } });
      revealText(q('blockquote', still));
    }

    revealText(q('.form-wrap h2'));
    fadeUp(qa('.form-wrap .eyebrow, .form-wrap > p'));
    fadeUp('#contact-form label, #contact-form .submit-button', { stagger: 0.06 });
    fadeUp('.map-frame', { duration: 0.9 });
  }

  /* ---------- Cabeçalho compacto ao rolar ---------- */
  function header() {
    const h = q('.site-header');
    if (!h || mobile) return;
    ScrollTrigger.create({ start: 60, end: 'max', toggleClass: { targets: h, className: 'compact' } });
  }

  // Rede de seguranca: ao chegar perto do rodape, tudo que ainda estiver oculto aparece.
  function safetyNet() {
    const footer = q('.site-footer');
    if (!footer) return;
    ScrollTrigger.create({
      trigger: footer, start: 'top bottom', once: true,
      onEnter: () => gsap.to(pending.filter((el) => parseFloat(getComputedStyle(el).opacity) < 1), { y: 0, opacity: 1, duration: 0.6, ease, stagger: 0.04, overwrite: 'auto' }),
    });
  }

  function start() {
    hero();
    story();
    sections();
    paperStack();
    header();
    safetyNet();
    ScrollTrigger.refresh();
  }

  // As fontes precisam estar prontas para o SplitText medir as linhas certas.
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(() => requestAnimationFrame(start));
  window.addEventListener('load', () => ScrollTrigger.refresh());
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 200); });
})();
