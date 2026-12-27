// Portfolio hero: a 3D sphere of portfolio images, rebuilt to move like the gionatannese.com hero.
//
// Sequence (same timings, sizes and easing as the reference):
//   1. A 001 -> 100 counter at the bottom tracks image loading.
//   2. Ten cards pop onto a ring one by one (back.out) while the ring turns; the turn speeds up 7x.
//   3. The ring cards collapse into a stack in the middle, growing as they go.
//   4. All cards burst out of the stack onto a sphere (power3.out with a small overshoot).
//   5. The sphere turns slowly on an axis tilted 23 degrees. Drag to turn it yourself (the wheel scrolls the page and nudges it)
//      (it then stops turning on its own, like the reference). The title words then rise in, left to right.
// Hover a card: its name and round rise in under the sphere. Click a card: it grows to 70% of the hero
// height in the middle while the others are pushed out and fade; a "Close" label follows the cursor.
// Click anywhere or press Escape to close.
//
// Markup lives in the Designer (Portfolio page):
//   [data-anm-portfolio-hero]              root (.pf_hero_wrap). Optional: data-anm-count="18"
//     [data-anm-pf-stage]                    the cards are built in here
//     [data-anm-pf-title]                    the h1; its words rise in once the sphere has formed
//     [data-anm-pf-caption]                  template for the name | round caption (copied for each card shown)
//       [data-anm-pf-caption-name], .pf_hero_caption_divider, [data-anm-pf-caption-round]
//     Collection List (Portfolio, "Show in Portfolio Hero" = on, limit 18), hidden
//       [data-anm-pf-item]                   each item: [data-anm-pf-img] (Cover Image), [data-anm-pf-name], [data-anm-pf-round]
//
// The reference draws its cards with three.js, and they always face the camera, so here they are DOM buttons
// placed with the same camera maths (60 degree field of view). They stay sharp, focusable and clickable.
import { gsap } from '../../lib/gsap-global.js';
import { onPageEnter } from '../../lib/page-enter.js';

// --- Reference settings (sizes are px at the sphere's centre depth) ---
const S = {
  radius: 250,            // sphere radius
  planeSize: 82,          // card height in the sphere
  centerRatio: 120 / 82,  // stacked card height, relative to planeSize
  ringRadius: 240,
  ringSize: 70,           // card height on the ring
  ringCount: 10,
  ringStartAngle: -90,
  ringStep: 36,           // degrees between ring cards
  ringStagger: 0.1,
  ringFade: 1,
  titleLead: 0.1,         // the title starts this long after the burst begins
  titleGlide: 0.06,       // each title half starts this share of the screen width nearer the centre
  revealDelay: 1.5,       // the reference waits 2s for its preloader video; we have none, so a little less
  circleSpin: 0.5,        // ring turn, degrees per frame
  fastSpinDelay: 1.3,
  fastSpinMult: 7.3,
  fastSpinRampDur: 1,
  collapseDelay: 0.8,
  collapseDuration: 1.25,
  collapseStagger: 0.05,
  stackGap: 1.5,
  explodeDelay: 0.2,
  explodeDuration: 1,
  explodeOvershoot: 0.1,
  autoSpeed: 0.001,       // sphere turn, radians per frame
  spinTilt: 23,           // degrees
  dragSpeed: 0.001,
  wheelSpeed: 2e-4,
  friction: 0.94,
  smoothing: 0.11,
  expandHeight: 0.7,      // share of the hero height
  expandPush: 1.8,
  expandDuration: 0.8,
  hoverInDelay: 90,       // ms
  hoverOutDelay: 200,     // ms
  maxGateWait: 30,        // s
};
const CARD_ASPECT = 0.75;
// The CMS cover images are round (square files with transparent corners), so each card shows the largest
// 3:4 rectangle that fits inside the circle: 60% of the width, 80% of the height.
const CROP_W = 0.6;
const CROP_H = 0.8;
const FOV_TAN = Math.tan(Math.PI / 6); // tan(60deg / 2)
const TEXT_EASE = 'power4.out';

function toNumber(value, fallback) {
  const n = parseFloat(value);
  return isNaN(n) ? fallback : n;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --- Quaternions [x, y, z, w] ---
function qAxis(ax, ay, az, angle) {
  const h = angle / 2, s = Math.sin(h);
  return [ax * s, ay * s, az * s, Math.cos(h)];
}

function qMul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

function qNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

function qRotate(q, v) {
  const [x, y, z, w] = q;
  const ix = w * v[0] + y * v[2] - z * v[1];
  const iy = w * v[1] + z * v[0] - x * v[2];
  const iz = w * v[2] + x * v[1] - y * v[0];
  const iw = -x * v[0] - y * v[1] - z * v[2];
  return [
    ix * w - iw * x - iy * z + iz * y,
    iy * w - iw * y - iz * x + ix * z,
    iz * w - iw * z - ix * y + iy * x,
  ];
}

// Evenly spread points on a sphere (golden angle).
function fibonacci(i, n) {
  const step = 2 / n;
  const y = i * step - 1 + step / 2;
  const r = Math.sqrt(1 - y * y);
  const phi = Math.PI * (3 - Math.sqrt(5)) * i;
  return [Math.cos(phi) * r, y, Math.sin(phi) * r];
}

// Webflow gives CMS images a srcset; take a size that stays sharp when the card is opened large.
function pickSource(img) {
  const set = (img.getAttribute('srcset') || '').split(',').map((s) => {
    const [url, w] = s.trim().split(/\s+/);
    return { url, w: parseInt(w, 10) || 0 };
  }).filter((c) => c.url && c.w);
  if (set.length) {
    set.sort((a, b) => a.w - b.w);
    const want = Math.min(2000, (window.innerHeight * S.expandHeight / CROP_H) * Math.min(window.devicePixelRatio || 1, 2));
    return (set.find((c) => c.w >= want) || set[set.length - 1]).url;
  }
  return img.getAttribute('src') || img.currentSrc || '';
}

// Wraps each word of an element in a mask + inner span, and returns the inner spans in reading order.
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  return words.map((w, i) => {
    const mask = document.createElement('span');
    mask.className = 'pf_hero_word_mask';
    const inner = document.createElement('span');
    inner.className = 'pf_hero_word';
    inner.textContent = w;
    mask.appendChild(inner);
    el.appendChild(mask);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    return inner;
  });
}

export function initPortfolioHeroes() {
  const instances = Array.from(document.querySelectorAll('[data-anm-portfolio-hero]')).map(createPortfolioHero).filter(Boolean);
  window.portfolioHeroes = instances;
  return instances;
}

export function createPortfolioHero(root) {
  // --- 1. Selectors ---
  const stage = root.querySelector('[data-anm-pf-stage]');
  const title = root.querySelector('[data-anm-pf-title]');
  const captionTpl = root.querySelector('[data-anm-pf-caption]');

  // --- 2. Config ---
  const maxCount = clamp(Math.round(toNumber(root.dataset.anmCount, 18)), 1, 60);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  const data = Array.from(root.querySelectorAll('[data-anm-pf-item]')).map((item) => {
    const img = item.querySelector('[data-anm-pf-img]') || item.querySelector('img');
    const name = (item.querySelector('[data-anm-pf-name]') || {}).textContent || '';
    const round = (item.querySelector('[data-anm-pf-round]') || {}).textContent || '';
    return { src: img ? pickSource(img) : '', alt: (img && img.getAttribute('alt')) || name, name: name.trim(), round: round.trim() };
  }).filter((d) => d.src).slice(0, maxCount);

  if (!stage || !data.length) {
    if (title) gsap.set(title, { visibility: 'visible' });
    return null;
  }

  const titleWords = title ? Array.from(title.querySelectorAll('.pf_hero_title_part')).flatMap(splitWords) : [];
  if (titleWords.length) gsap.set(titleWords, { yPercent: 100, opacity: 0 });

  // --- 3. Cards ---
  const n = data.length;
  const cards = shuffle(data).map((d, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pf_hero_card';
    el.setAttribute('aria-label', d.round ? `${d.name}, ${d.round}` : d.name);
    el.setAttribute('aria-expanded', 'false');
    el.style.setProperty('--pf-crop-w', String(CROP_W));
    el.style.setProperty('--pf-crop-h', String(CROP_H));
    el.style.pointerEvents = 'none';
    const img = document.createElement('img');
    img.className = 'pf_hero_card_img';
    img.alt = d.alt;
    img.decoding = 'async';
    img.draggable = false;
    el.appendChild(img);
    stage.appendChild(el);
    return {
      ...d, el, img, index: i,
      dir: fibonacci(i, n),
      base: [0, 0, 0],
      ring: i < S.ringCount ? i : -1,
      appear: { h: 0.01, o: 0 },   // ring pop-in
      collapse: 0,
      explode: 0,
      stackZ: 0,
      s0: 0,
      expStart: null,
      expStartH: 0,
      expand: 0,
      loaded: false,
      boxH: 1,
    };
  });
  const ringCards = cards.filter((c) => c.ring >= 0);

  // --- 4. State ---
  let W = 0, H = 0, camD = 1;
  let planeH = S.planeSize, centerH = S.planeSize * S.centerRatio, radius = S.radius, ringR = S.ringRadius, ringH = S.ringSize;
  let intro = true;          // ring / collapse / explode phases
  let collapsing = false;
  let exploding = false;
  let ringAngle = 0;
  const fast = { ramp: 0 };
  let q = [0, 0, 0, 1];      // sphere rotation
  let tiltAxis = [0, 1, 0];
  let interacted = false;    // like the reference, the auto spin stops once the visitor turns the sphere
  let velX = 0, velY = 0, accX = 0, accY = 0, smX = 0, smY = 0, lastX = 0, lastY = 0;
  let expanded = null;
  let running = false;
  const timers = [];

  // --- 5. Layout ---
  function openHeight() {
    let h = H * S.expandHeight;
    if (W <= 640) h = Math.min(h, (W - 16) / CARD_ASPECT);
    return h;
  }

  function measure() {
    W = root.clientWidth;
    H = root.clientHeight;
    camD = H / (2 * FOV_TAN);
    const mobile = W <= 640;
    const k = W >= 1025 && W <= 1440 ? 0.8 : 1;
    planeH = mobile ? 60 : S.planeSize * k;
    centerH = planeH * S.centerRatio;
    radius = mobile ? Math.max(0, (W - 48) / 2 - (planeH * CARD_ASPECT) / 2) : S.radius * k;
    ringR = S.ringRadius * (mobile ? 0.75 : 1);
    ringH = S.ringSize * (mobile ? 0.75 : 1);
    const tilt = (S.spinTilt * Math.PI) / 180;
    tiltAxis = [Math.sin(tilt), Math.cos(tilt), 0];
    const boxH = openHeight();
    cards.forEach((c) => {
      c.base = [c.dir[0] * radius, c.dir[1] * radius, c.dir[2] * radius];
      // Each card's box is its open size; everything smaller is a scale-down, so the opened image stays sharp.
      c.boxH = boxH;
      c.el.style.width = boxH * CARD_ASPECT + 'px';
      c.el.style.height = boxH + 'px';
    });
  }

  function ringPos(r) {
    const a = ((S.ringStartAngle + S.ringStep * r) * Math.PI) / 180 + ringAngle;
    return [Math.cos(a) * ringR, Math.sin(a) * ringR, 0];
  }

  // --- 6. Frame ---
  // p is a point in camera space (px, y up, z towards the viewer); h is the card height at the centre depth.
  function place(c, p, h, alpha, z) {
    const s = camD / Math.max(1, camD - p[2]);
    const k = (h * s) / c.boxH;
    const x = W / 2 + p[0] * s - (c.boxH * CARD_ASPECT * k) / 2;
    const y = H / 2 - p[1] * s - (h * s) / 2;
    c.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${k.toFixed(5)})`;
    c.el.style.opacity = alpha.toFixed(3);
    c.el.style.visibility = alpha < 0.002 ? 'hidden' : '';
    c.el.style.zIndex = String(z);
  }

  function tick() {
    // Sphere rotation: drag / wheel momentum, then the slow auto spin on the tilted axis.
    accX += velX;
    accY += velY;
    velX *= S.friction;
    velY *= S.friction;
    smX += (accX - smX) * S.smoothing;
    smY += (accY - smY) * S.smoothing;
    const dX = smX - lastX, dY = smY - lastY;
    lastX = smX;
    lastY = smY;
    if (dX) q = qMul(qAxis(0, 1, 0, dX), q);
    if (dY) q = qMul(qAxis(1, 0, 0, dY), q);
    if ((exploding || !intro) && !interacted && !reduce) q = qMul(qAxis(tiltAxis[0], tiltAxis[1], tiltAxis[2], S.autoSpeed), q);
    q = qNorm(q);

    if (intro && !exploding) ringAngle += (S.circleSpin * (1 + (S.fastSpinMult - 1) * fast.ramp) * Math.PI) / 180;

    const open = cards.reduce((m, c) => Math.max(m, c.expand), 0);
    const push = 1 + (S.expandPush - 1) * open;
    const openH = openHeight();

    for (const c of cards) {
      if (exploding) {
        const t = c.explode;
        const o = 1 + S.explodeOvershoot * Math.sin(Math.PI * t);
        const b = qRotate(q, c.base);
        const p = [0, 1, 2].map((k) => (c.expStart[k] + (b[k] - c.expStart[k]) * t) * o);
        place(c, p, c.expStartH + (planeH - c.expStartH) * t, 1, Math.round(p[2] + 1000));
        continue;
      }
      if (intro) {
        if (c.ring < 0) { place(c, [0, 0, 0], 1, 0, 0); continue; }
        const rp = ringPos(c.ring);
        if (collapsing) {
          const t = c.collapse;
          place(c, [rp[0] * (1 - t), rp[1] * (1 - t), c.stackZ * t], c.s0 + (centerH - c.s0) * t, c.appear.o, 20 + c.ring);
        } else {
          c.s0 = c.appear.h;
          place(c, rp, Math.max(0.01, c.appear.h), c.appear.o, c.ring + 1);
        }
        continue;
      }
      const t = c.expand;
      const b = qRotate(q, c.base);
      const k = (t > 1e-4 ? 1 : push) * (1 - t);
      place(c, [b[0] * k, b[1] * k, b[2] * k], planeH + (openH - planeH) * t, t > 1e-4 ? 1 : 1 - open, t > 1e-4 ? 5000 : Math.round(b[2] + 1000));
    }
  }

  function start() {
    if (running) return;
    running = true;
    gsap.ticker.add(tick);
  }

  function stop() {
    if (!running) return;
    running = false;
    gsap.ticker.remove(tick);
  }

  // --- 7. Loading counter (001 -> 100) ---
  const counterWrap = document.createElement('div');
  counterWrap.className = 'pf_hero_counter';
  counterWrap.setAttribute('aria-hidden', 'true');
  const counter = document.createElement('div');
  counter.className = 'pf_hero_counter_num u-text-style-large';
  counter.textContent = '001';
  counterWrap.appendChild(counter);
  root.appendChild(counterWrap);
  const count = { n: 1 };
  let countTween = null;
  let countTarget = 1;
  function showCount() {
    counter.textContent = String(clamp(Math.round(count.n), 1, 100)).padStart(3, '0');
  }
  function countTo(v, onDone) {
    if (v <= countTarget && !onDone) return;
    countTarget = v;
    if (countTween) countTween.kill();
    countTween = gsap.to(count, { n: v, duration: 0.5, ease: 'power1.out', onUpdate: showCount, onComplete: onDone });
  }

  // --- 8. Intro ---
  // Runs as the cards burst out: the words rise in, left to right, while each half
  // glides out from the centre towards its edge, riding the burst.
  let titleShown = false;
  function revealTitle(delay = 0) {
    if (!title || titleShown) return;
    titleShown = true;
    gsap.set(title, { visibility: 'visible' });
    if (!titleWords.length) return;
    if (reduce) { gsap.set(titleWords, { yPercent: 0, opacity: 1 }); return; }
    gsap.to(titleWords, { yPercent: 0, opacity: 1, duration: 0.9, ease: TEXT_EASE, stagger: 0.07, delay });
    const parts = Array.from(title.querySelectorAll('.pf_hero_title_part'));
    parts.forEach((part, i) => {
      const dir = i === 0 ? 1 : i === parts.length - 1 ? -1 : 0;
      if (!dir) return;
      gsap.fromTo(part, { x: () => dir * window.innerWidth * S.titleGlide }, {
        x: 0, duration: S.explodeDuration + 0.4, ease: 'power3.out', delay, clearProps: 'transform',
      });
    });
  }

  function finishIntro() {
    intro = false;
    exploding = false;
    collapsing = false;
    cards.forEach((c) => { c.el.style.pointerEvents = ''; });
    revealTitle();
  }

  function explode() {
    cards.forEach((c) => {
      if (c.ring >= 0) {
        const rp = ringPos(c.ring);
        c.expStart = [rp[0] * (1 - c.collapse), rp[1] * (1 - c.collapse), c.stackZ * c.collapse];
        c.expStartH = c.s0 + (centerH - c.s0) * c.collapse;
      } else {
        c.expStart = [0, 0, 0];
        c.expStartH = centerH;
      }
      c.explode = 0;
    });
    exploding = true;
    revealTitle(S.titleLead);
    let left = cards.length;
    cards.forEach((c) => {
      gsap.to(c, {
        explode: 1, duration: S.explodeDuration, ease: 'power3.out',
        onComplete: () => { if (--left === 0) finishIntro(); },
      });
    });
  }

  function collapse() {
    collapsing = true;
    ringCards.forEach((c, i) => {
      c.stackZ = i * S.stackGap;
      gsap.to(c, { collapse: 1, duration: S.collapseDuration, ease: 'power2.inOut', delay: i * S.collapseStagger });
    });
  }

  function reveal() {
    countTo(100, () => gsap.to(counter, { yPercent: -200, duration: 0.7, ease: TEXT_EASE }));
    ringCards.forEach((c, i) => {
      gsap.fromTo(c.appear, { o: 0 }, { o: 1, duration: S.ringFade, ease: 'power3.out', delay: i * S.ringStagger });
      gsap.fromTo(c.appear, { h: 0.01 }, { h: ringH, duration: S.ringFade, ease: 'back.out(1.7)', delay: i * S.ringStagger });
    });
    const tFast = S.fastSpinDelay;
    const tCollapse = tFast + S.collapseDelay;
    const tExplode = tCollapse + (9 * S.collapseStagger + S.collapseDuration) + S.explodeDelay;
    timers.push(
      setTimeout(() => gsap.to(fast, { ramp: 1, duration: S.fastSpinRampDur, ease: 'power2.in' }), tFast * 1000),
      setTimeout(collapse, tCollapse * 1000),
      setTimeout(explode, tExplode * 1000),
    );
  }

  function skipIntro() {
    countTo(100);
    gsap.set(counter, { yPercent: -200 });
    finishIntro();
  }

  function loadImages() {
    let done = 0;
    cards.forEach((c) => {
      const fin = () => {
        if (c.loaded) return;
        c.loaded = true;
        done++;
        countTo(Math.min(99, Math.round((done / cards.length) * 100)));
      };
      c.img.onload = fin;
      c.img.onerror = fin;
      c.img.src = c.src;
      if (c.img.complete && c.img.naturalWidth) fin();
    });
    // Wait for the ring's images (as the reference does), never longer than maxGateWait.
    return new Promise((resolve) => {
      const t0 = Date.now();
      const check = () => {
        if (ringCards.every((c) => c.loaded) || Date.now() - t0 > S.maxGateWait * 1000) resolve();
        else setTimeout(check, 100);
      };
      check();
    });
  }

  // --- 9. Caption (name | round): a copy of the template per card shown, so old and new can cross ---
  let captionCur = null;
  let captionFor = null;
  function makeCaption(c) {
    const el = captionTpl.cloneNode(true);
    el.removeAttribute('data-anm-pf-caption');
    el.classList.add('is-live');
    el.setAttribute('aria-hidden', 'true');
    const nameEl = el.querySelector('[data-anm-pf-caption-name]');
    const roundEl = el.querySelector('[data-anm-pf-caption-round]');
    const divider = el.querySelector('.pf_hero_caption_divider');
    if (nameEl) nameEl.textContent = c.name;
    if (roundEl) roundEl.textContent = c.round;
    if (!c.round) {
      if (roundEl) roundEl.remove();
      if (divider) divider.remove();
    }
    const parts = Array.from(el.children).map((child) => {
      const mask = document.createElement('div');
      mask.className = 'pf_hero_caption_mask';
      el.insertBefore(mask, child);
      mask.appendChild(child);
      return child;
    });
    root.appendChild(el);
    // Each part rises back to its own opacity from the Designer (the round is dimmed to 30% by its class).
    const targets = parts.map((p) => parseFloat(getComputedStyle(p).opacity) || 1);
    return { el, parts, targets };
  }

  function showCaption(c) {
    if (!captionTpl || captionFor === c) return;
    hideCaption();
    if (!c) return;
    captionFor = c;
    const cap = makeCaption(c);
    captionCur = cap;
    gsap.fromTo(cap.parts, { yPercent: 100, opacity: 0 }, {
      yPercent: 0, opacity: (i) => cap.targets[i], duration: 0.9, ease: TEXT_EASE, stagger: 0.07,
    });
  }

  function hideCaption() {
    const cur = captionCur;
    captionCur = null;
    captionFor = null;
    if (!cur) return;
    gsap.killTweensOf(cur.parts);
    gsap.to(cur.parts, {
      yPercent: -100, opacity: 0, duration: 0.75, ease: TEXT_EASE, stagger: 0.07,
      onComplete: () => cur.el.remove(),
    });
  }

  let hoverIn = null, hoverOut = null, hovered = null;
  function setHovered(c) {
    if (expanded || c === hovered) return;
    hovered = c;
    clearTimeout(hoverIn);
    clearTimeout(hoverOut);
    if (c) hoverIn = setTimeout(() => showCaption(c), S.hoverInDelay);
    else hoverOut = setTimeout(() => showCaption(null), S.hoverOutDelay);
  }

  // --- 10. "Close" label that follows the cursor while a card is open ---
  const label = document.createElement('div');
  label.className = 'pf_hero_cursor';
  label.textContent = 'Close';
  label.setAttribute('aria-hidden', 'true');
  root.appendChild(label);
  gsap.set(label, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.6 });
  const labelX = gsap.quickTo(label, 'x', { duration: 0.5, ease: 'power3.out' });
  const labelY = gsap.quickTo(label, 'y', { duration: 0.5, ease: 'power3.out' });
  let labelOn = false;
  function showLabel(on) {
    if (on === labelOn || coarse) return;
    labelOn = on;
    gsap.to(label, { opacity: on ? 1 : 0, scale: on ? 1 : 0.6, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
  }

  // --- 11. Open / close ---
  const dur = reduce ? 0 : S.expandDuration;
  function open(c) {
    if (intro || !c) return;
    if (expanded) gsap.to(expanded, { expand: 0, duration: dur, ease: 'power4.out', overwrite: true });
    expanded = c;
    clearTimeout(hoverIn);
    clearTimeout(hoverOut);
    hovered = null;
    gsap.to(c, { expand: 1, duration: dur, ease: 'power4.out', overwrite: true });
    showCaption(c);
    root.classList.add('is-open');
    c.el.setAttribute('aria-expanded', 'true');
    if (title) gsap.to(title, { autoAlpha: 0, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
  }

  function close() {
    if (!expanded) return;
    const c = expanded;
    expanded = null;
    gsap.to(c, { expand: 0, duration: dur, ease: 'power4.out', overwrite: true });
    showCaption(null);
    showLabel(false);
    root.classList.remove('is-open');
    c.el.setAttribute('aria-expanded', 'false');
    if (title) gsap.to(title, { autoAlpha: 1, duration: 0.6, delay: 0.3, ease: 'power2.out', overwrite: 'auto' });
  }

  // --- 12. Pointer: drag to turn, wheel to turn, click to open ---
  let dragging = false, downX = 0, downY = 0, prevX = 0, prevY = 0, travel = 0;
  function cardAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const btn = el && el.closest('.pf_hero_card');
    return btn ? cards.find((c) => c.el === btn) || null : null;
  }

  function updateCursor(x, y) {
    if (expanded) {
      root.style.cursor = 'pointer';
      showLabel(true);
      return;
    }
    if (dragging) { root.style.cursor = 'grabbing'; return; }
    const c = intro ? null : cardAt(x, y);
    setHovered(c);
    if (c) { root.style.cursor = 'pointer'; return; }
    const r = root.getBoundingClientRect();
    const d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2);
    root.style.cursor = !intro && d <= radius ? 'grab' : '';
  }

  function inside(e) {
    const r = root.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }

  function onDown(e) {
    if (intro || e.button > 0) return;
    dragging = true;
    downX = prevX = e.clientX;
    downY = prevY = e.clientY;
    travel = 0;
    if (!expanded) root.style.cursor = 'grabbing';
  }

  function onMove(e) {
    if (e.pointerType !== 'touch') {
      const r = root.getBoundingClientRect();
      labelX(e.clientX - r.left);
      labelY(e.clientY - r.top);
    }
    if (dragging) {
      const dx = e.clientX - prevX, dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      travel += Math.hypot(dx, dy);
      if (!expanded) {
        velX += dx * S.dragSpeed;
        velY += dy * S.dragSpeed;
        interacted = true;
      }
      return;
    }
    if (inside(e)) updateCursor(e.clientX, e.clientY);
  }

  function onUp(e) {
    if (!dragging) return;
    dragging = false;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && travel < 10) {
      if (expanded) close();
      else open(cardAt(e.clientX, e.clientY));
    }
    if (inside(e)) updateCursor(e.clientX, e.clientY);
  }

  function onLeave() {
    setHovered(null);
    showLabel(false);
  }

  // The wheel scrolls the page as normal (the portfolio list sits below the hero); it only nudges the sphere.
  function onWheel(e) {
    if (intro || expanded) return;
    velX += e.deltaY * S.wheelSpeed;
    interacted = true;
  }

  // Keyboard: Enter / Space on a focused card opens it (pointer clicks are handled on pointerup).
  function onClick(e) {
    if (e.detail !== 0) return;
    const btn = e.target.closest('.pf_hero_card');
    if (!btn) return;
    if (expanded) close();
    else open(cards.find((c) => c.el === btn));
  }

  function onKey(e) {
    if (e.key === 'Escape' && expanded) {
      const c = expanded;
      close();
      c.el.focus({ preventScroll: true });
    }
  }

  root.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  root.addEventListener('pointerleave', onLeave);
  root.addEventListener('wheel', onWheel, { passive: true });
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  root.style.touchAction = 'none';

  const ro = new ResizeObserver(() => { measure(); tick(); });
  ro.observe(root);
  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) start(); else stop();
  });
  io.observe(root);

  // --- 13. Go ---
  measure();
  tick();
  start();
  const gate = loadImages();
  if (reduce) {
    gate.then(skipIntro);
  } else {
    gsap.set(counter, { yPercent: 100 });
    onPageEnter(() => {
      gsap.to(counter, { yPercent: 0, duration: 0.75, delay: 0.5, ease: TEXT_EASE });
      timers.push(setTimeout(() => gate.then(reveal), S.revealDelay * 1000));
    });
  }

  return {
    root,
    open: (i) => open(cards[i]),
    close,
    destroy() {
      stop();
      timers.forEach(clearTimeout);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      cards.forEach((c) => c.el.remove());
      counterWrap.remove();
      label.remove();
    },
  };
}
