/* Northbound Studio — interactions
   Libraries: GSAP + ScrollTrigger, Lenis (smooth scroll) */
(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const img = (id, w = 1400) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;

  /* ---------- Images: real Unsplash photos, graceful fallback ---------- */
  const loadImg = (el) => new Promise((res) => {
    const w = +el.dataset.w || 1400;
    el.onload = () => res(true);
    el.onerror = () => { el.removeAttribute('src'); el.style.visibility = 'hidden'; res(false); };
    el.src = img(el.dataset.img, w);
  });
  $$('img[data-img]').forEach((el) => { if (el.getAttribute('loading') !== 'lazy') loadImg(el); else lazyObserve(el); });
  function lazyObserve(el) {
    const io = new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { loadImg(el); o.disconnect(); } }, { rootMargin: '900px' });
    io.observe(el);
  }

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  gsap.registerPlugin(ScrollTrigger);
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = (target, opts = {}) => lenis
    ? lenis.scrollTo(target, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts })
    : (typeof target === 'number' ? window.scrollTo({ top: target }) : $(target)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- Menu & anchors ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const setMenu = (open) => {
    menu.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    lenis && (open ? lenis.stop() : lenis.start());
    document.body.style.overflow = open && !lenis ? 'hidden' : '';
    if (open) gsap.fromTo('.menu li', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .07, duration: .8, ease: 'power3.out', delay: .25 });
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); closeLB(); } });
  $$('[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    e.preventDefault();
    const wasOpen = menu.classList.contains('is-open');
    if (wasOpen) setMenu(false);
    setTimeout(() => scrollTo(href === '#hero' ? 0 : href), wasOpen ? 350 : 0);
  }));
  $('#toTop').addEventListener('click', () => scrollTo(0));

  /* Hide nav on scroll down, show on scroll up */
  const nav = $('#nav'); let lastY = 0;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => {
    const y = s.scroll();
    nav.classList.toggle('is-hidden', y > lastY && y > 300 && !menu.classList.contains('is-open'));
    lastY = y;
  } });

  /* ---------- Footer, year ---------- */
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Testimonials ---------- */
  (() => {
    const qs = $$('.quote'), count = $('#qCount'); let i = 0, timer;
    const go = (n) => {
      const next = (n + qs.length) % qs.length; if (next === i) return;
      const cur = qs[i], nxt = qs[next];
      if (reduce) { cur.classList.remove('is-active'); nxt.classList.add('is-active'); }
      else {
        gsap.to(cur, { opacity: 0, y: -30, duration: .4, onComplete: () => {
          cur.classList.remove('is-active'); nxt.classList.add('is-active');
          gsap.fromTo(nxt, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .7, ease: 'power3.out' });
        } });
      }
      i = next; count.textContent = `${i + 1} / ${qs.length}`;
    };
    const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(i + 1), 7000); };
    $('#nextQ').addEventListener('click', () => { go(i + 1); auto(); });
    $('#prevQ').addEventListener('click', () => { go(i - 1); auto(); });
    $('.voices').addEventListener('mouseenter', () => clearInterval(timer));
    $('.voices').addEventListener('mouseleave', auto);
    auto();
  })();

  /* ---------- Contact form validation ---------- */
  (() => {
    const form = $('#contactForm'), ok = $('#formOk');
    const rules = {
      name: (v) => v.trim().length < 2 ? 'Enter your name.' : '',
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email, like name@company.com.',
      interest: (v) => v ? '' : 'Choose what you need help with.',
      message: (v) => v.trim().length < 20 ? 'Tell us a bit more, at least 20 characters.' : ''
    };
    const check = (el) => {
      const msg = rules[el.name](el.value), f = el.closest('.field');
      f.classList.toggle('has-error', !!msg);
      $('.err', f).textContent = msg;
      el.setAttribute('aria-invalid', !!msg);
      return !msg;
    };
    $$('input,select,textarea', form).forEach((el) => {
      el.addEventListener('blur', () => check(el));
      el.addEventListener('input', () => el.closest('.field').classList.contains('has-error') && check(el));
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = $$('input,select,textarea', form);
      const valid = fields.map(check).every(Boolean);
      if (!valid) { fields.find((el) => el.getAttribute('aria-invalid') === 'true')?.focus(); return; }
      /* Replace with a real endpoint, e.g. fetch('/api/contact', { method:'POST', body:new FormData(form) }) */
      form.reset(); ok.hidden = false;
      gsap.fromTo(ok, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: 'power3.out' });
    });
  })();

  /* ---------- Lightbox (project galleries) ---------- */
  const lb = $('#lightbox'), lbImg = $('#lbImg'); let gal = [], gi = 0, lastFocus = null;
  const showLB = (n) => {
    gi = (n + gal.length) % gal.length;
    gsap.to(lbImg, { opacity: 0, duration: .15, onComplete: () => {
      lbImg.src = img(gal[gi], 1800);
      lbImg.onload = () => gsap.to(lbImg, { opacity: 1, duration: .4 });
      lbImg.onerror = () => gsap.set(lbImg, { opacity: 1 });
    } });
    $('#lbCount').textContent = `${gi + 1} / ${gal.length}`;
  };
  function openLB(p) {
    lastFocus = document.activeElement;
    gal = p.dataset.gallery.split(',');
    $('#lbTitle').innerHTML = p.dataset.title; $('#lbDesc').textContent = p.dataset.desc;
    lbImg.alt = `${p.dataset.title.replace('&amp;', '&')} project image`;
    lb.hidden = false; lenis && lenis.stop(); document.body.style.overflow = 'hidden';
    gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: .4 });
    showLB(0); $('#lbClose').focus();
  }
  function closeLB() {
    if (lb.hidden) return;
    gsap.to(lb, { opacity: 0, duration: .3, onComplete: () => {
      lb.hidden = true; document.body.style.overflow = ''; lenis && lenis.start(); lastFocus && lastFocus.focus();
    } });
  }
  $$('.project').forEach((p) => p.addEventListener('click', () => openLB(p)));
  $('#lbClose').addEventListener('click', closeLB);
  $('#lbNext').addEventListener('click', () => showLB(gi + 1));
  $('#lbPrev').addEventListener('click', () => showLB(gi - 1));
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lightbox__stage')) closeLB(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'ArrowRight') showLB(gi + 1);
    if (e.key === 'ArrowLeft') showLB(gi - 1);
  });

  /* ---------- Magnetic buttons ---------- */
  if (fine && !reduce) {
    $$('.magnetic').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' });
      const my = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * .3); my((e.clientY - (r.top + r.height / 2)) * .4);
      });
      el.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }

  /* ---------- Reduced motion: show final states and stop here ---------- */
  if (reduce) {
    $('#loader').remove();
    gsap.set('.line>span,.curtain__text span', { clearProps: 'all' });
    gsap.set('.curtain__frame', { clipPath: 'inset(0% round 0rem)' });
    gsap.set('.project__img', { clipPath: 'inset(0 0 0% 0)' });
    $$('.reveal-words').forEach((h) => (h.style.opacity = 1));
    $$('[data-count]').forEach((b) => (b.textContent = b.dataset.count + (b.dataset.suffix || '')));
    gsap.set('.about__img img,.project__img img,.curtain__frame img', { scale: 1 });
    $$('.timeline li').forEach((l) => l.classList.add('is-on'));
    $('#timelineFill').style.transform = 'scale(1)';
    $$('.why__list li').forEach((l) => l.classList.add('is-active'));
    return;
  }

  /* ---------- Split text into words for scroll reveal ---------- */
  $$('.reveal-words').forEach((h) => {
    h.innerHTML = h.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
  });

  /* ---------- Preloader → hero intro ---------- */
  lenis && lenis.stop();
  const heroImg = $('.hero__bg img');
  const heroReady = new Promise((r) => { if (heroImg.complete && heroImg.src) r(); else { heroImg.addEventListener('load', r); heroImg.addEventListener('error', r); setTimeout(r, 4000); } });
  const counter = { v: 0 }, countEl = $('#loaderCount');
  const intro = gsap.timeline({ paused: true });
  intro
    .to('.loader__word span', { yPercent: -105, duration: .7, ease: 'power3.in' })
    .to('.loader', { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=.1')
    .from('.hero__bg', { scale: 1.25, duration: 1.8, ease: 'power3.out' }, '<')
    .to('.line>span', { yPercent: 0, duration: 1.1, stagger: .12, ease: 'expo.out' }, '-=.7')
    .from('.hero__lede,.hero__cta', { y: 30, opacity: 0, duration: .9, stagger: .1, ease: 'power3.out' }, '-=.7')
    .from('.marquee', { opacity: 0, duration: 1 }, '-=.6')
    .add(() => { $('#loader').style.display = 'none'; lenis && lenis.start(); initScroll(); });
  gsap.set('.line>span', { yPercent: 110 });
  gsap.to('.loader__word span', { y: 0, duration: 1, ease: 'expo.out' });
  gsap.to(counter, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => (countEl.textContent = Math.round(counter.v)) });
  Promise.all([heroReady, new Promise((r) => setTimeout(r, 1700))]).then(() => intro.play());

  /* ---------- Scroll animations ---------- */
  function initScroll() {
    const mm = gsap.matchMedia();

    /* Hero parallax + fade */
    gsap.to('.hero__bg', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__inner', { yPercent: -10, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true } });

    /* About: word-by-word reveal, image reveal and parallax, counters */
    $$('.reveal-words').forEach((h) => gsap.to($$('.word', h), { opacity: 1, stagger: .08, ease: 'none',
      scrollTrigger: { trigger: h, start: 'top 80%', end: 'bottom 55%', scrub: true } }));
    $$('.about__img').forEach((w) => {
      gsap.fromTo(w, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: w, start: 'top 85%' } });
      gsap.to($('img', w), { scale: 1, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('[data-speed]').forEach((el) => gsap.to(el, { y: +el.dataset.speed, ease: 'none', scrollTrigger: { trigger: '.about__media', start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('[data-count]').forEach((b) => {
      const o = { v: 0 }, target = +b.dataset.count;
      ScrollTrigger.create({ trigger: b, start: 'top 90%', once: true, onEnter: () =>
        gsap.to(o, { v: target, duration: 2, ease: 'power2.out', onUpdate: () => (b.textContent = Math.round(o.v) + (b.dataset.suffix || '')) }) });
    });

    /* Full-screen transition: pinned image expands to fill the screen */
    const curtain = gsap.timeline({ scrollTrigger: { trigger: '.curtain', start: 'top top', end: '+=120%', scrub: true, pin: true, anticipatePin: 1 } });
    curtain
      .to('.curtain__frame', { clipPath: 'inset(0% 0% 0% 0% round 0rem)', ease: 'none', duration: 1 })
      .to('.curtain__frame img', { scale: 1, ease: 'none', duration: 1 }, 0)
      .from('.curtain__text span', { yPercent: 120, opacity: 0, stagger: .15, ease: 'power3.out', duration: .6 }, .35);

    /* Projects: clip reveal + zoom settle */
    $$('.project').forEach((p) => {
      const wrap = $('.project__img', p), im = $('img', p);
      gsap.to(wrap, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 85%' } });
      gsap.to(im, { scale: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.work .section-head h2', { yPercent: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.work .section-head', start: 'top 85%' } });

    /* Why: sticky left, active item swaps image */
    const whyImg = $('#whyImg');
    $$('.why__list li').forEach((li) => ScrollTrigger.create({
      trigger: li, start: 'top 60%', end: 'bottom 60%',
      onToggle: (s) => {
        li.classList.toggle('is-active', s.isActive);
        if (s.isActive && !whyImg.src.includes(li.dataset.img)) {
          gsap.to(whyImg, { opacity: 0, duration: .25, onComplete: () => {
            whyImg.onload = () => gsap.to(whyImg, { opacity: 1, duration: .4 });
            whyImg.style.visibility = 'visible'; whyImg.src = img(li.dataset.img, 900);
          } });
        }
      }
    }));

    /* Testimonial headline & footer wordmark */
    gsap.from('.footer__word', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'center bottom', scrub: true } });
    gsap.from('.contact__intro h2,.form', { y: 60, opacity: 0, duration: 1.1, stagger: .15, ease: 'expo.out', scrollTrigger: { trigger: '.contact', start: 'top 70%' } });

    /* Desktop: pinned horizontal services + pinned process timeline */
    mm.add('(min-width:1001px)', () => {
      const track = $('#servicesTrack');
      const dist = () => Math.max(0, track.scrollWidth - (window.innerWidth - track.getBoundingClientRect().left));
      const hTween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: {
        trigger: '.services', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
      $$('.panel__img img').forEach((im) => gsap.fromTo(im, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: im.closest('.panel'), containerAnimation: hTween, start: 'left 95%', end: 'right 5%', scrub: true } }));

      const lis = $$('.timeline li'), fill = $('#timelineFill');
      ScrollTrigger.create({ trigger: '.process', start: 'top top', end: '+=140%', pin: true, scrub: true, anticipatePin: 1,
        onUpdate: (s) => {
          gsap.set(fill, { scaleX: s.progress });
          lis.forEach((li, i) => li.classList.toggle('is-on', s.progress >= (i / lis.length) * .9 + (i === 0 ? 0 : .02)));
        } });
    });

    /* Mobile / tablet: vertical timeline, no pinning */
    mm.add('(max-width:1000px)', () => {
      gsap.to('#timelineFill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: true } });
      $$('.timeline li').forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 75%', onEnter: () => li.classList.add('is-on'), onLeaveBack: () => li.classList.remove('is-on') }));
      $$('.panel').forEach((p) => gsap.from(p, { opacity: 0, x: 40, duration: .8, scrollTrigger: { trigger: '.services__track', start: 'top 85%' } }));
    });

    ScrollTrigger.refresh();
  }

  /* Refresh triggers once all images have settled */
  window.addEventListener('load', () => setTimeout(() => ScrollTrigger.refresh(), 600));
})();
