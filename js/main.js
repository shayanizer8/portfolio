/* =========================================================
   Muhammad Shayan — Portfolio motion
   Every effect is an init*() that is configured through data-* attributes
   and has a reduced-motion fallback.
   ========================================================= */

const { gsap, ScrollTrigger, SplitText, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const reduceMotion = () => motionQuery.matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const num = (v, fallback, min = -Infinity) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? Math.max(min, n) : fallback;
};
const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3355FF';
const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#ECE8E1';

let lenis = null;
let refreshTimer = 0;
const scheduleRefresh = () => {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 100);
};


/* ---------------------------------------------------------
   Fit text to its container width (data-fit-text)
   --------------------------------------------------------- */
function initFitText() {
  const els = [...document.querySelectorAll('[data-fit-text]')];
  if (!els.length) return;
  const fit = () => els.forEach(el => {
    el.style.fontSize = '100px';
    const range = document.createRange();
    range.selectNodeContents(el);
    const w = range.getBoundingClientRect().width;
    if (w) el.style.fontSize = `${(100 * el.clientWidth) / w * 0.99}px`;
  });
  fit();
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fit, 60); }, { passive: true });
  document.fonts?.ready.then(fit);
}

/* ---------------------------------------------------------
   Smooth scroll (Lenis) synced with ScrollTrigger
   --------------------------------------------------------- */
function initSmoothScroll() {
  if (reduceMotion() || !Lenis) return;
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// Layout position of an element, ignoring transforms (parallax / reveal offsets would otherwise
// make the page land a little past the section).
function layoutTop(el) {
  let y = 0;
  for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
  return y;
}

function scrollToTarget(hash) {
  const el = hash === '#hero' || hash === '#top' ? null : document.querySelector(hash);
  if (el === null && hash !== '#hero' && hash !== '#top') return;
  const top = el ? layoutTop(el) : 0;
  if (lenis) lenis.scrollTo(top, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top, behavior: reduceMotion() ? 'auto' : 'smooth' });
}

function initAnchorLinks() {
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || link.closest('.menu')) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) { e.preventDefault(); return; }
    e.preventDefault();
    scrollToTarget(hash);
  });
}

/* ---------------------------------------------------------
   Page load
   --------------------------------------------------------- */
function initPageLoad() {
  const nav = document.querySelector('#nav');
  const lines = document.querySelectorAll('.hero-name__inner');
  document.documentElement.classList.remove('is-loading');

  if (reduceMotion()) {
    gsap.set(nav, { autoAlpha: 1 });
    return;
  }

  gsap.set(nav, { autoAlpha: 0 });
  gsap.set(lines, { yPercent: 115 });

  gsap.timeline({ onComplete: scheduleRefresh })
    .to(lines, { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.1 }, 0.15)
    .to(nav, { autoAlpha: 1, duration: 1, ease: 'expo.inOut' }, 0.5);
}

/* ---------------------------------------------------------
   Nav: sits at the bottom of the first screen and rides up to the top
   --------------------------------------------------------- */
function initNavRise() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;
  const trigger = nav.querySelector('.nav-button');
  const small = matchMedia('(max-width: 767px)');
  let h = nav.offsetHeight, frame = 0, lastY = scrollY;
  const update = () => {
    frame = 0;
    const y = scrollY;
    const rise = Math.max(0, innerHeight - h - y);
    nav.style.transform = `translate3d(0, ${rise}px, 0)`;
    // phones: once docked at the top, tuck the button away while reading down, bring it back on any scroll up
    const menuOpen = trigger?.getAttribute('aria-expanded') === 'true';
    if (Math.abs(y - lastY) > 4) {
      nav.classList.toggle('is-tucked', small.matches && !menuOpen && rise === 0 && y > lastY && y > innerHeight);
      lastY = y;
    }
    if (menuOpen) nav.classList.remove('is-tucked');
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  new ResizeObserver(() => { h = nav.offsetHeight; schedule(); }).observe(nav);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  update();
}

/* ---------------------------------------------------------
   Parallax: data-speed (positive = moves faster than scroll)
   --------------------------------------------------------- */
function initParallax() {
  if (reduceMotion()) return;
  document.querySelectorAll('[data-speed]').forEach(el => {
    const speed = num(el.dataset.speed, 0);
    gsap.fromTo(el, { y: () => speed * innerHeight * 0.5 }, {
      y: () => -speed * innerHeight * 0.5,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });
  });
}

/* ---------------------------------------------------------
   Spinning star with scroll-velocity boost
   --------------------------------------------------------- */
function initStar() {
  const star = document.querySelector('.star');
  if (!star || reduceMotion()) return;
  const setRot = gsap.quickSetter(star, 'rotation', 'deg');
  let rotation = 0, boost = 0, dir = 1;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate(self) {
      const v = self.getVelocity();
      if (Math.abs(v) > 0.1) dir = Math.sign(v);
      boost = gsap.utils.clamp(-7, 7, boost + v * 0.0008);
    }
  });
  gsap.ticker.add((_, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta / (1000 / 60), 3);
    boost *= Math.pow(0.92, dt);
    rotation = (rotation + (0.25 * dir + boost) * dt) % 360;
    setRot(rotation);
  });
}

/* ---------------------------------------------------------
   Hairlines draw left → right (replay on every downward entry)
   --------------------------------------------------------- */
function initLines() {
  document.querySelectorAll('.line').forEach(line => {
    if (reduceMotion()) return;
    gsap.fromTo(line, { scaleX: 0 }, {
      scaleX: 1, duration: 1.6, ease: 'expo.inOut',
      scrollTrigger: { trigger: line, start: 'top 95%', toggleActions: 'restart none none reset' }
    });
  });
}

/* ---------------------------------------------------------
   Reveal groups: children fade up with a stagger
   --------------------------------------------------------- */
function initRevealGroups() {
  document.querySelectorAll('[data-reveal-group]').forEach(group => {
    const kids = group.children.length ? [...group.children] : [group];
    if (reduceMotion()) return;
    const stagger = num(group.dataset.stagger, 100, 0) / 1000;
    gsap.timeline({
      scrollTrigger: { trigger: group, start: group.dataset.start || 'top 85%', toggleActions: 'restart none none reset' }
    }).fromTo(kids, { y: group.dataset.distance || '2em', autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: 0.8, ease: 'power4.inOut', stagger
    });
  });
}

/* ---------------------------------------------------------
   Masked per-character rise ("WORK")
   --------------------------------------------------------- */
function initStaggerChars() {
  if (reduceMotion()) return;
  document.querySelectorAll('[data-stagger-char]').forEach(el => {
    SplitText.create(el, {
      type: 'lines, chars',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        scheduleRefresh();
        return gsap.timeline({
          scrollTrigger: { trigger: el, start: el.dataset.staggerCharStart || 'top 85%', toggleActions: 'restart none none reset' }
        }).fromTo(self.chars, { yPercent: 120 }, {
          yPercent: 0, duration: 1, ease: 'power4.out', stagger: num(el.dataset.staggerCharStagger, 0.1, 0)
        });
      }
    });
  });
}

/* ---------------------------------------------------------
   Gradient wave text: dim → accent flash → ink, scrubbed by scroll
   --------------------------------------------------------- */
function initGradientWave() {
  document.querySelectorAll('[data-gradient-wave-text]').forEach(heading => {
    const split = SplitText.create(heading, { type: 'words, chars', autoSplit: true, onSplit });
    function onSplit(self) {
      if (reduceMotion()) return;
      const chars = self.chars;
      const dim = 'rgba(236, 232, 225, 0.18)';
      const wave = accent();
      const end = ink();
      const dur = num(heading.dataset.waveDuration, 0.45, 0);
      const fx = new Map();
      const prog = { v: 0 };
      let count = 0;
      gsap.set(chars, { color: dim });

      const kill = i => { fx.get(i)?.kill(); fx.delete(i); };
      const paint = instant => {
        const next = Math.round(prog.v * chars.length);
        if (instant) {
          fx.forEach(a => a.kill()); fx.clear();
          chars.forEach((c, i) => gsap.set(c, { color: i < next ? end : dim }));
        } else {
          for (let i = Math.min(count, next); i < Math.max(count, next); i++) {
            kill(i);
            fx.set(i, i < next
              ? gsap.timeline({ onComplete: () => fx.delete(i) })
                  .to(chars[i], { color: wave, duration: dur * 0.3, ease: 'power2.out' })
                  .to(chars[i], { color: end, duration: dur * 0.7, ease: 'power2.in' })
              : gsap.to(chars[i], { color: dim, duration: dur * 0.5, ease: 'none', onComplete: () => fx.delete(i) }));
          }
        }
        count = next;
      };
      scheduleRefresh();
      return gsap.to(prog, {
        v: 1, ease: 'none', onUpdate: () => paint(false),
        scrollTrigger: { trigger: heading, start: 'top 90%', end: 'center 40%', scrub: 0.1, onRefresh: () => paint(true) }
      });
    }
    return split;
  });
}

/* ---------------------------------------------------------
   Stagger link hover (two stacked char layers)
   --------------------------------------------------------- */
function initLinkStagger() {
  if (reduceMotion()) return;
  document.querySelectorAll('[data-link-stagger]').forEach(link => {
    const label = link.textContent.trim();
    if (!label || link.children.length) return;
    const layer = cls => {
      const l = document.createElement('span');
      l.className = `stagger__layer ${cls}`;
      [...label].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'stagger__char';
        s.textContent = ch === ' ' ? ' ' : ch;
        l.append(s);
      });
      return l;
    };
    const inner = document.createElement('span');
    inner.className = 'stagger__inner';
    inner.setAttribute('aria-hidden', 'true');
    const cur = layer('is-current'), hov = layer('is-hover');
    inner.append(cur, hov);
    if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', label);
    link.replaceChildren(inner);

    gsap.set(hov.children, { yPercent: 110 });
    const tl = gsap.timeline({ paused: true, defaults: { duration: 0.45, ease: 'power3.inOut', stagger: 0.018 } })
      .to(cur.children, { yPercent: -110 }, 0)
      .to(hov.children, { yPercent: 0 }, 0.04);
    link.addEventListener('pointerenter', () => tl.play());
    link.addEventListener('pointerleave', () => tl.reverse());
    link.addEventListener('focus', () => tl.play());
    link.addEventListener('blur', () => tl.reverse());
  });
}

/* ---------------------------------------------------------
   Menu: 5-dot plus → cross morph, page push, staggered links
   --------------------------------------------------------- */
function initMenu() {
  const trigger = document.querySelector('.nav-button.is-menu');
  const menu = document.querySelector('.menu');
  const page = document.querySelector('.page-wrapper');
  const dots = [...trigger.querySelectorAll('.menu-dot')];
  const links = [...menu.querySelectorAll('.menu-link')];
  const d = 5;
  const plusX = [0, d, 0, -d], plusY = [-d, 0, d, 0];
  const crossX = [-d, d, d, -d], crossY = [-d, -d, d, d];
  let open = false, pendingHash = null;

  gsap.set(dots.slice(0, 4), { x: i => plusX[i], y: i => plusY[i] });
  gsap.set(dots[4], { scale: 0 });
  gsap.set(menu, { display: 'none', autoAlpha: 0, y: '-2rem' });
  gsap.set(links, { autoAlpha: 0, yPercent: 60 });

  const iconTl = gsap.timeline({ paused: true })
    .to(dots.slice(0, 4), { x: 0, y: 0, scale: 0.8, duration: 0.22, ease: 'power3.in' })
    .to(dots[4], { scale: 1, duration: 0.08, ease: 'power2.out' }, 0.18)
    .to(dots.slice(0, 4), { x: i => crossX[i], y: i => crossY[i], scale: 1, duration: 0.34, ease: 'back.out(1.4)' }, 0.22);

  const finishClose = () => {
    if (open) return;
    gsap.set(menu, { display: 'none' });
    lenis?.start();
    if (pendingHash) { const h = pendingHash; pendingHash = null; scrollToTarget(h); }
  };

  const menuTl = gsap.timeline({ paused: true, onReverseComplete: finishClose })
    .to(page, { y: '5rem', duration: 1.05, ease: 'power3.inOut' }, 0)
    .to(menu, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power4.out' }, 0.18)
    .to(links, { autoAlpha: 1, yPercent: 0, duration: 0.65, stagger: 0.06, ease: 'power4.out' }, 0.75);

  const setOpen = (value, hash = null) => {
    open = value;
    pendingHash = hash;
    trigger.setAttribute('aria-expanded', String(open));
    menu.inert = !open;
    if (open) {
      gsap.set(menu, { display: 'flex' });
      lenis?.stop();
      iconTl.play(); menuTl.play();
      if (reduceMotion()) { iconTl.progress(1); menuTl.progress(1); }
    } else {
      iconTl.reverse(); menuTl.reverse();
      if (reduceMotion()) { iconTl.progress(0); menuTl.progress(0); }
      if (!menuTl.time()) finishClose();
    }
  };

  trigger.addEventListener('click', () => setOpen(!open));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) { setOpen(false); trigger.focus({ preventScroll: true }); }
  });
  links.forEach(link => link.addEventListener('click', e => {
    if (!link.getAttribute('href').startsWith('#')) return; // links to another page navigate normally
    e.preventDefault();
    trigger.focus({ preventScroll: true });
    setOpen(false, link.getAttribute('href'));
  }));
}

/* ---------------------------------------------------------
   Cursor: dot + glowing trail that thins with speed
   --------------------------------------------------------- */
function initCursor() {
  const dot = document.querySelector('[data-cursor-dot]');
  const canvas = document.querySelector('[data-cursor-canvas]');
  if (!dot || !canvas || !finePointer() || reduceMotion()) return;
  const ctx = canvas.getContext('2d');
  const LIFE = 260;
  let points = [], width = 2, running = false, inside = false, moving = false;
  const color = accent();
  const rgb = color.replace('#', '').match(/.{2}/g).map(h => parseInt(h, 16)).join(',');

  gsap.set(dot, { xPercent: -50, yPercent: -50 });
  const xTo = gsap.quickTo(dot, 'x', { duration: 0.25, ease: 'power3' });
  const yTo = gsap.quickTo(dot, 'y', { duration: 0.25, ease: 'power3' });

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    points = [];
  };

  const tick = () => {
    const now = performance.now();
    if (inside && moving) {
      const x = +gsap.getProperty(dot, 'x'), y = +gsap.getProperty(dot, 'y');
      const last = points[points.length - 1];
      if (!last || (x - last.x) ** 2 + (y - last.y) ** 2 >= 0.1) points.push({ x, y, t: now });
      moving = xTo.tween.isActive() || yTo.tween.isActive();
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    points = points.filter(p => now - p.t < LIFE);
    ctx.lineCap = 'round';
    ctx.shadowColor = `rgba(${rgb}, .8)`;
    ctx.shadowBlur = 36;
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      const v = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(1, b.t - a.t);
      const target = 14 - gsap.utils.clamp(0, 1, (v - 0.08) / 2.7) * 12;
      const alpha = (1 - (now - b.t) / LIFE) ** 2;
      if (alpha <= 0.005) continue;
      width += (target - width) * 0.5;
      ctx.beginPath();
      ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
      ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
      ctx.stroke();
    }
    if (!points.length && !moving) { gsap.ticker.remove(tick); running = false; }
  };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (!inside) { xTo(e.clientX, e.clientX); yTo(e.clientY, e.clientY); }
    inside = moving = true;
    gsap.set(dot, { opacity: 1 });
    xTo(e.clientX); yTo(e.clientY);
    if (!running) { gsap.ticker.add(tick); running = true; }
  }, { passive: true });

  document.addEventListener('mouseover', e => {
    const hit = e.target.closest?.('a, button, [data-carousel-pointer="grab"] canvas');
    dot.classList.toggle('is-link', !!hit);
  });
  const stop = () => { inside = moving = false; gsap.set(dot, { opacity: 0 }); };
  document.addEventListener('mouseleave', stop);
  addEventListener('blur', stop);
  addEventListener('resize', resize, { passive: true });
  resize();
}

/* ---------------------------------------------------------
   Live clock
   --------------------------------------------------------- */
function initClock() {
  document.querySelectorAll('[data-clock]').forEach(el => {
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', { timeZone: el.dataset.timezone || undefined, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    } catch { return; }
    const label = el.dataset.clockLabel || '';
    const tick = () => {
      el.textContent = `${label} ${fmt.format(new Date())}`.trim();
      setTimeout(tick, 60000 - (Date.now() % 60000) + 20);
    };
    tick();
  });
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
}


/* ---------------------------------------------------------
   Footer: glow slides in as the card scrolls up
   --------------------------------------------------------- */
function initFooterGlow() {
  const glow = document.querySelector('.footer__glow');
  if (!glow || reduceMotion()) return;
  gsap.from(glow, {
    xPercent: -30, yPercent: 25, scale: 0.8, opacity: 0.4, ease: 'none',
    scrollTrigger: { trigger: '.footer__card', start: 'top bottom', end: 'bottom bottom', scrub: 1.2, invalidateOnRefresh: true }
  });
}

/* ---------------------------------------------------------
   WORK — WebGL glass-lens carousel
   --------------------------------------------------------- */
const LENS_FRAG = /* glsl */`
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uZoom;
  uniform float uDispersion;
  uniform vec3 uAccent;
  const int N = 12;

  void main() {
    vec4 base = texture2D(uTex, vUv);
    vec2 c = vUv - 0.5;
    vec2 e = c / vec2(0.5, 0.47);          // lens ellipse spans the full width
    float d = length(e);
    vec4 outColor = base;
    if (d <= 1.0) {
    float ang = atan(e.y, e.x);
    float rim = smoothstep(0.55, 1.0, d);
    vec2 uv = 0.5 + c * (1.0 - uZoom * d * d);                       // pinch: content bends toward the rim
    uv += vec2(-sin(ang), cos(ang)) * sin(ang * 2.0 + uTime * 0.6) * 0.010 * rim; // liquid rim wobble
    vec2 disp = c * uDispersion * rim;

    vec3 col = vec3(0.0), wsum = vec3(0.0);
    float alpha = 0.0;
    for (int i = 0; i < N; i++) {
      float t = float(i) / float(N - 1);
      vec4 s = texture2D(uTex, uv + disp * (t - 0.5));
      vec3 w = vec3(exp(-pow(t / 0.38, 2.0)), exp(-pow((t - 0.5) / 0.38, 2.0)), exp(-pow((t - 1.0) / 0.38, 2.0)));
      col += s.rgb * w; wsum += w; alpha += s.a;
    }
    col /= max(wsum, vec3(0.001));
    alpha /= float(N);

    float shimmer = 0.88 + 0.12 * sin(ang * 12.0 + uTime * 3.5);
    float ring = exp(-pow((d - 0.985) / 0.006, 2.0)) * shimmer;
    float aura = exp(-pow((d - 0.97) / 0.045, 2.0)) * 0.22;
    col += uAccent * (ring * 0.9 + aura);
    float mask = 1.0 - smoothstep(0.95, 1.0, d);
    vec4 lens = vec4(col, max(alpha, clamp(ring + aura, 0.0, 1.0)));
    outColor = mix(base, lens, mask);
    }
    gl_FragColor = outColor;
    #include <colorspace_fragment>
  }
`;

function placeholderTexture(THREE, item) {
  const title = item.querySelector('.work__title')?.textContent.trim() || 'Project';
  const meta = item.querySelector('.work__meta')?.textContent.trim() || '';
  const color = item.dataset.color || accent();
  const c = document.createElement('canvas');
  c.width = 1500; c.height = 1000;
  const g = c.getContext('2d');
  const hex = color.replace('#', '');
  const [r, gr, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = (0.299 * r + 0.587 * gr + 0.114 * b) / 255;
  const fg = lum > 0.6 ? '#0A0A0B' : '#ECE8E1';

  const lg = g.createLinearGradient(0, 0, 1500, 1000);
  lg.addColorStop(0, color);
  lg.addColorStop(1, `rgb(${r * 0.35 | 0}, ${gr * 0.35 | 0}, ${b * 0.35 | 0})`);
  g.fillStyle = lg; g.fillRect(0, 0, 1500, 1000);
  const rg = g.createRadialGradient(1150, 220, 0, 1150, 220, 760);
  rg.addColorStop(0, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 1500, 1000);

  g.strokeStyle = fg; g.globalAlpha = 0.18; g.lineWidth = 2;
  for (let x = 100; x < 1500; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1000); g.stroke(); }
  g.globalAlpha = 1;
  g.fillStyle = fg;
  g.font = '500 30px Inter, sans-serif';
  g.fillText('PLACEHOLDER — ADD YOUR PROJECT IMAGE', 72, 100);
  g.font = '600 160px Inter, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '-8px';
  g.fillText(title.toUpperCase(), 64, 860, 1370);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.font = '500 34px Inter, sans-serif';
  g.globalAlpha = 0.7;
  g.fillText(meta.toUpperCase(), 72, 930);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function coverFit(tex, w, h, aspect) {
  const a = w / h;
  tex.repeat.set(1, 1); tex.offset.set(0, 0);
  if (a > aspect) { tex.repeat.x = aspect / a; tex.offset.x = (1 - tex.repeat.x) / 2; }
  else { tex.repeat.y = a / aspect; tex.offset.y = (1 - tex.repeat.y) / 2; }
}

async function initCarousel(THREE) {
  const wrap = document.querySelector('[data-carousel]');
  if (!wrap) return;
  const canvas = wrap.querySelector('[data-carousel-canvas]');
  const items = [...wrap.querySelectorAll('[data-carousel-item]')];
  const caption = wrap.querySelector('[data-carousel-caption]');
  const counter = wrap.querySelector('[data-carousel-counter]');
  const total = items.length;
  if (!total) return;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { return; }
  wrap.setAttribute('data-carousel', 'canvas');

  const ASPECT = 1.5, GAP = 40;
  const ease = 0.09, snapEase = 0.06, touchEase = 0.22, friction = 0.865;
  const wheelSpeed = 1.3, dragSpeed = 1.6, touchSpeed = 1, snapIdle = 120;

  let W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
  let panelH = 0, panelW = 0, slot = 0, totalW = 0;
  const measure = () => {
    panelH = Math.min(H * 0.58, (W * (W < 768 ? 0.86 : 0.78)) / ASPECT);
    panelW = panelH * ASPECT;
    slot = panelW + GAP;
    totalW = slot * total;
  };
  measure();

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10);
  const geo = new THREE.PlaneGeometry(1, 1);
  const pr = () => renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(Math.round(W * pr()), Math.round(H * pr()), { type: THREE.HalfFloatType });

  // textures: placeholder first, real media replaces it when available
  const materials = items.map(item => {
    const mat = new THREE.MeshBasicMaterial({ map: placeholderTexture(THREE, item), transparent: true });
    const img = item.querySelector('img');
    const video = item.querySelector('video');
    if (video) {
      video.muted = true; video.loop = true; video.playsInline = true; video.crossOrigin = 'anonymous';
      const use = () => {
        if (!video.videoWidth) return;
        const t = new THREE.VideoTexture(video);
        t.colorSpace = THREE.SRGBColorSpace;
        coverFit(t, video.videoWidth, video.videoHeight, ASPECT);
        mat.map = t; mat.needsUpdate = true;
      };
      video.readyState >= 2 ? use() : video.addEventListener('loadeddata', use, { once: true });
    } else if (img) {
      const url = img.currentSrc || img.src;
      new THREE.TextureLoader().load(url, t => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        coverFit(t, t.image.width, t.image.height, ASPECT);
        mat.map = t; mat.needsUpdate = true;
      }, undefined, () => console.warn('[Carousel] Could not load', url, '— serve the site over http(s) for real images.'));
    }
    return mat;
  });

  const pool = [];
  let used = 0;
  const getMesh = () => {
    if (used >= pool.length) { const m = new THREE.Mesh(geo, materials[0]); scene.add(m); pool.push(m); }
    return pool[used++];
  };

  const lensScene = new THREE.Scene();
  const lensMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: LENS_FRAG,
    uniforms: {
      uTex: { value: rt.texture },
      uRes: { value: new THREE.Vector2(W, H) },
      uTime: { value: 0 },
      uZoom: { value: 0.16 },
      uDispersion: { value: 0.05 },
      uAccent: { value: new THREE.Color(accent()) }
    },
    transparent: true
  });
  lensScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lensMat));
  const lensCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // --- state ---
  let scroll = 0, target = 0, velocity = 0, prev = 0, energy = 0;
  let lastInput = performance.now(), snapped = true, lastIndex = -1;
  let dragging = false, dragId = null, dragX = 0, dragDist = 0, dragVel = 0, dragT = 0, dragType = 'mouse';
  let rects = [], inView = false, raf = 0, lastTick = 0;

  const mod = (n, m) => ((n % m) + m) % m;
  const indexAt = s => mod(Math.round(s / slot), total);

  const showActive = i => {
    counter.textContent = `${String(i + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}`;
    const content = items[i].querySelector('[data-carousel-content]');
    gsap.killTweensOf(caption);
    caption.replaceChildren();
    if (!content) return;
    caption.append(content.cloneNode(true));
    gsap.fromTo(caption, { yPercent: 25, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out' });
  };

  const layout = () => {
    used = 0; rects = [];
    const shrink = 1 - 0.22 * energy;
    const w = panelW * shrink, h = panelH * shrink;
    const reps = Math.ceil(W / totalW) + 1;
    for (let i = 0; i < total; i++) {
      const baseX = mod(i * slot - scroll + totalW / 2, totalW) - totalW / 2;
      for (let r = -reps; r <= reps; r++) {
        const x = baseX + r * totalW;
        if (x < -W / 2 - w / 2 || x > W / 2 + w / 2) continue;
        const m = getMesh();
        m.material = materials[i];
        m.visible = true;
        m.position.set(x, 0, 0);
        m.scale.set(w, h, 1);
        rects.push({ i, x, left: W / 2 + x - w / 2, right: W / 2 + x + w / 2, top: H / 2 - h / 2, bottom: H / 2 + h / 2 });
      }
    }
    for (let k = used; k < pool.length; k++) pool[k].visible = false;
  };

  const hit = (cx, cy) => {
    const b = canvas.getBoundingClientRect();
    const x = (cx - b.left) * (W / b.width), y = (cy - b.top) * (H / b.height);
    return rects.find(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) || null;
  };
  const setPointer = v => wrap.setAttribute('data-carousel-pointer', v);

  const tick = now => {
    raf = 0;
    if (!inView || document.hidden) return;
    const dt = lastTick ? Math.min((now - lastTick) / (1000 / 60), 3) : 1;
    lastTick = now;

    if (!dragging) {
      const decay = Math.pow(friction, dt);
      target += velocity * (1 - decay) / (1 - friction);
      velocity *= decay;
      if (Math.abs(velocity) < 0.05) velocity = 0;
      if (!snapped && Math.abs(velocity) < 0.5 && performance.now() - lastInput > snapIdle) {
        velocity = 0;
        target = Math.round(scroll / slot) * slot;
        snapped = true;
      }
    }
    const f = dragging && dragType !== 'mouse' ? touchEase : snapped ? snapEase : ease;
    scroll += (target - scroll) * (1 - Math.pow(1 - f, dt));

    const idx = indexAt(scroll);
    if (idx !== lastIndex) { lastIndex = idx; showActive(idx); }

    const speed = Math.abs(scroll - prev) / Math.max(0.01, dt);
    prev = scroll;
    const norm = Math.min(1, speed / 60);
    energy += (norm - energy) * (1 - Math.pow(1 - (norm > energy ? 0.25 : 0.06), dt));

    layout();
    lensMat.uniforms.uTime.value = now * 0.001;
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(lensScene, lensCam);
    raf = requestAnimationFrame(tick);
  };
  const start = () => { if (!raf && inView && !document.hidden) { lastTick = 0; raf = requestAnimationFrame(tick); } };

  // --- input ---
  canvas.addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical wheel scrolls the page
    e.preventDefault();
    target += e.deltaX * (e.deltaMode === 1 ? 16 : 1) * wheelSpeed;
    lastInput = performance.now(); snapped = false;
  }, { passive: false });

  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    dragging = true; dragId = e.pointerId; dragType = e.pointerType || 'mouse';
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    dragX = e.clientX; dragDist = 0; dragVel = 0; dragT = performance.now();
    velocity = 0; snapped = false; lastInput = dragT;
    setPointer('grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    if (dragging && e.pointerId === dragId) {
      const sens = dragType === 'mouse' ? dragSpeed : touchSpeed;
      const dx = e.clientX - dragX;
      dragX = e.clientX; dragDist += Math.abs(dx);
      target -= dx * sens;
      const now = performance.now(), dt = Math.max(1, now - dragT) / (1000 / 60);
      dragVel = dragVel * 0.6 + (-dx * sens / dt) * 0.4;
      dragT = now; lastInput = now;
    } else if (e.pointerType === 'mouse') setPointer(hit(e.clientX, e.clientY) ? 'grab' : '');
  });
  const endDrag = e => {
    if (!dragging || (e && dragId !== null && e.pointerId !== dragId)) return;
    dragging = false;
    try { canvas.releasePointerCapture(dragId); } catch {}
    dragId = null;
    const cancelled = e && e.type !== 'pointerup';
    velocity = cancelled || performance.now() - dragT > 90 ? 0 : dragVel;
    lastInput = performance.now();
    const isClick = !cancelled && dragDist < (dragType === 'mouse' ? 6 : 12);
    setPointer(e && hit(e.clientX, e.clientY) ? 'grab' : '');
    if (!isClick) return;
    const h = hit(e.clientX, e.clientY);
    if (!h) return;
    if (Math.abs(h.x) < panelW / 2 && h.i === indexAt(scroll)) {
      items[h.i].querySelector('a[href]')?.click();
    } else {
      velocity = 0;
      target = Math.round((scroll + h.x) / slot) * slot;
      snapped = true;
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  canvas.addEventListener('pointerleave', () => { if (!dragging) setPointer(''); });

  // keyboard: focusing a (screen-reader) list link brings that project to the centre
  items.forEach((item, i) => item.querySelector('a')?.addEventListener('focus', () => {
    const k = Math.round(scroll / slot);
    const diff = mod(i - mod(k, total) + Math.floor(total / 2), total) - Math.floor(total / 2);
    target = (k + diff) * slot; velocity = 0; snapped = true;
  }));

  // entrance nudge: start one slide back and glide onto project 1 the first time it scrolls into view
  scroll = target = prev = -slot;
  ScrollTrigger.create({
    trigger: wrap, start: 'top 75%', once: true,
    onEnter: () => { target = 0; snapped = true; }
  });

  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; start(); }, { threshold: 0 }).observe(wrap);
  document.addEventListener('visibilitychange', start);

  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    const idx = Math.round(scroll / slot);
    W = w; H = h;
    measure();
    scroll = target = prev = idx * slot;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    rt.setSize(Math.round(W * pr()), Math.round(H * pr()));
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 });
    camera.updateProjectionMatrix();
    lensMat.uniforms.uRes.value.set(W, H);
  }).observe(canvas);

  lastIndex = indexAt(scroll);
  showActive(lastIndex);
  scheduleRefresh();
}

/* ---------------------------------------------------------
   Footer 3D monogram "S" (dark chrome + iridescence)
   --------------------------------------------------------- */
async function initSparkle3D(THREE) {
  const canvas = document.querySelector('[data-sparkle-3d]');
  if (!canvas) return;
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Monogram "S": a chunky glyph on a 3×5 grid (stroke = 1 unit).
  // Each point is [x, y, cornerRadius]; outer corners on opposite ends are rounded.
  const U = 0.44; // grid unit → scene units (glyph ≈ 2.2 tall)
  const glyph = [
    [0, 5, 1.5],  // top-left: big round
    [3, 5, 0],
    [3, 4, 0],
    [1, 4, 0.12],
    [1, 3, 0.12],
    [3, 3, 1],    // shoulder into the lower bowl
    [3, 0, 1.5],  // bottom-right: big round
    [0, 0, 0],
    [0, 1, 0],
    [2, 1, 0.12],
    [2, 2, 0.12],
    [0, 2, 1]     // shoulder into the upper bowl
  ];
  const shape = new THREE.Shape();
  glyph.forEach(([x, y, r], i) => {
    const [px, py] = glyph[(i - 1 + glyph.length) % glyph.length];
    const [nx, ny] = glyph[(i + 1) % glyph.length];
    const inLen = Math.hypot(x - px, y - py), outLen = Math.hypot(nx - x, ny - y);
    const rr = Math.min(r, inLen / 2, outLen / 2);
    const ax = x - ((x - px) / inLen) * rr, ay = y - ((y - py) / inLen) * rr;   // start of the curve
    const bx = x + ((nx - x) / outLen) * rr, by = y + ((ny - y) / outLen) * rr; // end of the curve
    if (i === 0) shape.moveTo(ax * U, ay * U); else shape.lineTo(ax * U, ay * U);
    if (rr > 0) {
      // cubic with 0.5523 handles ≈ a true quarter circle
      const k = 0.5523;
      shape.bezierCurveTo(
        (ax + (x - ax) * k) * U, (ay + (y - ay) * k) * U,
        (bx + (x - bx) * k) * U, (by + (y - by) * k) * U,
        bx * U, by * U
      );
    }
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.035, bevelSegments: 6, curveSegments: 48
  });
  geo.center();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x060608, metalness: 1, roughness: 0.2,
    iridescence: 0.55, iridescenceIOR: 1.5, iridescenceThicknessRange: [260, 620],
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15
  });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  const rim = new THREE.DirectionalLight(new THREE.Color(accent()), 4);
  rim.position.set(-3, -2, -2);
  scene.add(rim);
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(3, 4, 5);
  scene.add(key);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const scale = (w < 768 ? 1.35 : 1.6) * Math.min(1, (w / h) / 1.2 + 0.3);
    group.scale.setScalar(scale);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  if (reduceMotion()) {
    group.rotation.set(0.12, -0.35, 0);
    renderer.render(scene, camera);
    return;
  }

  const pointer = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  addEventListener('pointermove', e => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  // a letter must stay readable: it turns in from the side as the footer arrives and settles near front-facing
  const scrollSpin = { v: -1.1 };
  gsap.to(scrollSpin, {
    v: -0.3, ease: 'none',
    scrollTrigger: { trigger: '.footer__card', start: 'top bottom', end: 'bottom bottom', scrub: 1 }
  });

  let inView = false, raf = 0;
  const tick = t => {
    raf = 0;
    if (!inView || document.hidden) return;
    tilt.x += (pointer.y * 0.35 - tilt.x) * 0.05;
    tilt.y += (pointer.x * 0.5 - tilt.y) * 0.05;
    group.rotation.x = 0.12 + tilt.x + Math.sin(t * 0.0006) * 0.08;
    group.rotation.y = tilt.y + scrollSpin.v + Math.sin(t * 0.0005) * 0.18;
    group.rotation.z = Math.sin(t * 0.0004) * 0.04;
    group.position.y = Math.sin(t * 0.0012) * 0.08;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !raf) raf = requestAnimationFrame(tick);
  }).observe(canvas);
}

/* ---------------------------------------------------------
   Lazy WebGL: load three.js only when needed
   --------------------------------------------------------- */
function initWebGL() {
  let THREE = null;
  const load = () => (THREE ||= import('three'));
  const lazy = (selector, init, skipOnReduced) => {
    const el = document.querySelector(selector);
    if (!el || (skipOnReduced && reduceMotion())) return;
    const io = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      try { await init(await load()); }
      catch (err) { console.error('[WebGL]', err); }
    }, { rootMargin: '100% 0px' });
    io.observe(el);
  };
  lazy('[data-carousel]', initCarousel, true); // reduced motion keeps the native snap list
  lazy('[data-sparkle-3d]', initSparkle3D, false);
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
function boot() {
  initFitText();
  initSmoothScroll();
  initAnchorLinks();
  initClock();
  initNavRise();
  initMenu();
  initLinkStagger();
  initPageLoad();
  initParallax();
  initStar();
  initLines();
  initRevealGroups();
  initStaggerChars();
  initGradientWave();
  initCursor();
  initFooterGlow();
  initWebGL();

  document.fonts?.ready.then(scheduleRefresh);
  addEventListener('load', scheduleRefresh, { once: true });
  // re-evaluate everything if the OS motion setting changes
  motionQuery.addEventListener('change', () => location.reload());
}

if (document.fonts?.status !== 'loaded') {
  // split text only after Inter has loaded so line breaks are measured correctly
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(boot);
} else boot();
