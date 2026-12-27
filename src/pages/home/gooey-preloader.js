// Home page only.
// Gooey Preloader: vanilla port of the Annnimate React component for Webflow.
// Markup lives in the Designer (hero = [data-anm-gooey-preloader]). Config via attributes on the hero:
// data-min-duration (0.8-6), data-goo (6-24), data-blobs (3-8), data-reveal-duration (0.5-2).
// Logo ([data-anm-gp-mark] svg): its outline draws on while the blobs gather, the fill
// wipes across at the end, and it fades away as the circle opens. Two lines draw it: one starts at the top centre, one at the
// bottom centre, and they run in opposite directions until each has drawn half and the outline is closed
// (stroke dashes, like GSAP DrawSVG, but able to wrap past the path's start so they can begin anywhere).
// Hero attributes: data-mark-stroke = outline width in px (default 1.25), data-mark-stroke-color = outline colour
// (default the site's sage variable), data-mark-draw-from = where on the outline it starts, % of its length
// (default 32.25 = top centre of the noa mark; the second line always starts halfway round, at the bottom centre).
// The fill sweeps across the logo as a soft gradient (lib/mark-wipe.js), white at its leading edge and settling in light
// green. Optional hero attributes: data-mark-wipe = direction, as in data-anm-reveal (right, left, up, down, diagonal,
// diagonal-up or degrees; 125), or off for a plain fade; data-mark-wipe-from = leading colour (#f9f9f3), -to = final
// colour (#d6f0d2), -duration = seconds (0.9), -soft = width of the gradient, 0.05-2 (0.6), -at = % of the outline
// drawn when it starts (90), -hold = seconds the finished logo stays before the circle opens (0.2), -ease = any GSAP
// ease (sine.inOut).
// Repeat visits: after the first full run in a browser tab, a reload plays a short version (the blobs
// close in and the logo draws in about half a second, then the circle opens a little faster).
// data-repeat="full" turns that off; data-repeat-duration sets the short build-up (0.3-1.5s, default 0.6).
// Arriving from another page of the site: the page transition is the intro, so the loader is skipped.
// Events on the hero (all bubble): `anm:preloader-start` when it (re)starts, `anm:preloader-reveal`
// while the circle is opening (the hero text starts on this), `anm:preloader-done` when it finishes.
import { gsap, CustomEase } from '../../lib/gsap-global.js';
import { createMarkWipe } from '../../lib/mark-wipe.js';
import { toAngle } from '../../lib/gradient-reveal.js';
import { onPageEnter } from '../../lib/page-enter.js';

export function initGooeyPreloader() {

  var de = document.documentElement;
  function release() { de.classList.remove('gp-loading'); }
  var root = document.querySelector('[data-anm-gooey-preloader]');
  if (!root) { release(); return; }
  gsap.registerPlugin(CustomEase);
  CustomEase.create('annnimate', 'M0,0 C0.3,0.9 0.1,1 1,1');
  CustomEase.create('annnimateInOut', 'M0,0 C0.7,0 0.16,1 1,1');

  var NS = 'http://www.w3.org/2000/svg';
  var SIZE = [0.34, 0.26, 0.4, 0.22, 0.3, 0.28, 0.36, 0.24];
  var DIST = [2.1, 1.7, 2.4, 1.9, 2.25, 1.8, 2.0, 2.3];
  var JITTER = [0.2, -0.15, 0.1, -0.25, 0.05, 0.18, -0.1, 0.22];
  var SWIRL = 1.1, STEPS = 4, STEP_AT = [0.12, 0.4, 0.68, 0.96], STEP_DUR = 0.55, FINISH_AT = 0.985;
  var FLOW_EASE = 6, STEP_HOLD = 0.1, LOWER = 0.45, MARK_SHARE = 0.48, MARK_FROM = 0.8, MARK_REVEAL = 0.95;
  // Logo timing, as fractions of the blob progress: outline draws DRAW_FROM..DRAW_TO, fill fades in MARK_FROM..1.
  var DRAW_FROM = 0.06, DRAW_TO = 0.88, MARK_OUT = 0.5;
  var OPEN_AT = 0, PHOTO_IN = 0.4, RING_GAP = 32, PAGE_ZOOM = 1.3, LINE_PARK = 115, MAX_WAIT = 8;

  function num(v, f) { var n = parseFloat(v); return isNaN(n) ? f : n; }
  function clamp(a, b, v) { return Math.min(b, Math.max(a, v)); }
  function q(s) { return root.querySelector('[data-anm-' + s + ']'); }

  var ds = root.dataset;
  var minDuration = clamp(0.8, 6, num(ds.minDuration, 2));
  var gooStrength = clamp(6, 24, num(ds.goo, 14));
  var blobCount = Math.round(clamp(3, 8, num(ds.blobs, 5)));
  var revealDuration = clamp(0.5, 2, num(ds.revealDuration, 1.1));
  var markStroke = clamp(0.5, 4, num(ds.markStroke, 1.25));
  var markStrokeColor = ds.markStrokeColor || 'var(--_colour---colour--sage, #bdc6b8)';
  var drawFrom = clamp(0, 100, num(ds.markDrawFrom, 32.25));
  var markDraw = { t: 0 };
  var wipe = { on: false, p: 0, done: false, tween: null, fill: null };
  var SEEN_KEY = 'noa:preloader-seen';
  var repeatFull = ds.repeat === 'full';
  var repeatDuration = clamp(0.3, 1.5, num(ds.repeatDuration, 0.6));
  var quick = false, quickTween = null;
  function seen() { try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } }
  function markSeen() { try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }

  var loader = q('gp-loader'), svg = q('gp-svg'), page = q('gp-page'), blobGroup = q('gp-blobs');
  var blobFilter = q('gp-filter'), mark = q('gp-mark'), count = q('gp-count'), pageImg = q('gp-page-img');
  var lines = [].slice.call(root.querySelectorAll('[data-anm-gp-line]'));
  if (!loader || !svg || !page || !blobGroup || !blobFilter) { release(); return; }
  var blobBlur = blobFilter.querySelector('feGaussianBlur');
  var markSvg = mark && mark.querySelector('svg');
  var markShapes = markSvg ? [].slice.call(markSvg.querySelectorAll('path, circle, ellipse, rect, polygon, polyline, line')) : [];

  var prog = { v: 0 }, flow = { v: 0, t: 0 }, goo = { blobs: 0 }, clip = { r: 0 };
  var w = 1, h = 1, disc = 120, blobs = [], mass = null, digits = [];
  var countFrom = 0, countTo = 0, ringScale = 1, landedAt = 0, target = 0, startedAt = 0;
  var running = false, follow = null, exitTl = null, resizeTimer = null;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function smoothstep(a, b, x) { var t = clamp(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); }

  // Waits for the images in the hero (the loader's own excluded), capped so it can never hang.
  function assetProgress() {
    if (startedAt && (performance.now() - startedAt) / 1000 > MAX_WAIT) return 1;
    var imgs = [].slice.call(root.querySelectorAll('img')).filter(function (i) { return !loader.contains(i); });
    if (!imgs.length) return 1;
    return imgs.filter(function (i) { return i.complete; }).length / imgs.length;
  }
  function applyBlur() { blobBlur.setAttribute('stdDeviation', goo.blobs.toFixed(2)); }
  function make(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    parent.appendChild(el); return el;
  }
  function measure() {
    w = Math.max(1, root.clientWidth); h = Math.max(1, root.clientHeight);
    disc = clamp(120, 210, w * 0.12);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    root.style.setProperty('--gp-mark', Math.round(disc * MARK_SHARE) + 'px');
    sizeMarkStroke();
  }
  // Outline width in the logo's own units, so it is markStroke px on screen whatever the logo size.
  function sizeMarkStroke() {
    if (!markShapes.length) return;
    var vb = markSvg.viewBox && markSvg.viewBox.baseVal;
    var units = vb && vb.width ? vb.width : markSvg.getBoundingClientRect().width || 1;
    var px = disc * MARK_SHARE;
    gsap.set(markShapes, { attr: { 'stroke-width': (markStroke * units / px).toFixed(4) } });
  }
  // Read on every play, so the attributes can be changed between runs.
  function resetWipe() {
    if (wipe.tween) wipe.tween.kill();
    wipe.tween = null; wipe.p = reduced ? 1 : 0; wipe.done = false;
    wipe.on = markShapes.length > 0 && ds.markWipe !== 'off';
    if (!wipe.on) { if (wipe.fill) wipe.fill.off(); return; }
    wipe.fill = wipe.fill || createMarkWipe(markSvg, markShapes);
    wipe.fill.set(wipe.p);
    wipe.fill.configure({
      angle: toAngle((ds.markWipe || '125').trim()), soft: clamp(0.05, 2, num(ds.markWipeSoft, 0.6)),
      from: ds.markWipeFrom || '#f9f9f3', to: ds.markWipeTo || '#d6f0d2',
    });
  }
  function startWipe() {
    if (wipe.tween) return;
    var speed = quick ? 0.6 : 1; // repeat visits: shorter, like the rest of the build-up
    wipe.tween = gsap.timeline({ onComplete: function () { wipe.done = true; if (quick && flow.v >= 0.999) finish(); } })
      .to(wipe, {
        p: 1, duration: clamp(0.1, 4, num(ds.markWipeDuration, 0.9)) * speed, ease: ds.markWipeEase || 'sine.inOut',
        onUpdate: function () { wipe.fill.set(wipe.p); paintMark(flow.v); },
      })
      .to({}, { duration: Math.max(0.001, clamp(0, 2, num(ds.markWipeHold, 0.2)) * speed) });
  }
  function resetMark() {
    if (!markShapes.length) return;
    resetWipe();
    markShapes.forEach(function (el) { el.style.stroke = markStrokeColor; });
    gsap.set(markShapes, {
      attr: { 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      fillOpacity: reduced ? 1 : 0, strokeOpacity: 1,
    });
    setDraw(reduced ? 1 : 0);
  }
  // Shows t (0-1) of each outline, centred on drawFrom and growing both ways. The dash pattern
  // repeats every full length, so a segment that runs past the path's start wraps around.
  function setDraw(t) {
    markDraw.t = t;
    markShapes.forEach(function (el) {
      var len = el.getTotalLength ? el.getTotalLength() : 0;
      if (!len) return;
      // Two dashes half a length apart, each growing forward from its start point.
      var half = len / 2, seg = half * t, gap = half - seg;
      el.style.strokeDasharray = [seg, gap, seg, gap].map(function (n) { return n.toFixed(3); }).join(' ');
      el.style.strokeDashoffset = (-len * drawFrom / 100).toFixed(3);
    });
  }
  function paintMark(v) {
    if (!mark) return;
    if (!markShapes.length || reduced) { gsap.set(mark, { autoAlpha: reduced ? 1 : smoothstep(MARK_FROM, 1, v) }); return; }
    var fill = smoothstep(MARK_FROM, 1, v);
    gsap.set(mark, { autoAlpha: v > 0.001 ? 1 : 0 });
    var drawn = smoothstep(DRAW_FROM, DRAW_TO, v);
    setDraw(drawn);
    if (wipe.on) {
      gsap.set(markShapes, { fillOpacity: 1, strokeOpacity: 1 - smoothstep(0.45, 1, wipe.p) });
      if (drawn >= clamp(0, 99, num(ds.markWipeAt, 90)) / 100) startWipe();
      return;
    }
    gsap.set(markShapes, { fillOpacity: fill, strokeOpacity: 1 - fill });
  }
  function applyClip() { page.style.setProperty('--gp-r', clip.r.toFixed(2) + 'px'); }
  function buildBlobs() {
    blobGroup.textContent = '';
    mass = make('circle', { cx: w / 2, cy: h / 2, r: 0 }, blobGroup);
    blobs = [];
    for (var i = 0; i < blobCount; i++) {
      blobs.push({ el: make('circle', { cx: w / 2, cy: h / 2, r: 0 }, blobGroup),
        angle: (i / blobCount) * Math.PI * 2 + JITTER[i] - Math.PI / 2, spin: i % 2 ? -1 : 1, size: SIZE[i], dist: DIST[i] });
    }
  }
  function buildCounter() {
    if (!count) return;
    count.textContent = '';
    digits = [['', '1'], '01234567890'.split(''), '01234567890'.split('')].map(function (cells) {
      var col = document.createElement('span'); col.className = 'gp_digit';
      var strip = document.createElement('span'); strip.className = 'gp_strip';
      cells.forEach(function (c) { var cell = document.createElement('span'); cell.className = 'gp_cell'; cell.textContent = c; strip.appendChild(cell); });
      col.appendChild(strip); count.appendChild(col); return strip;
    });
  }
  function measureCount() {
    if (!count || !digits.length) return;
    var width = count.offsetWidth, margin = parseFloat(getComputedStyle(count).left) || 0;
    countFrom = -width / 3; countTo = w - margin * 2 - width;
    var lane = margin + count.offsetHeight + RING_GAP;
    ringScale = clamp(0.4, 1, (h / 2 - lane) / (Math.max.apply(null, DIST) * disc * LOWER + disc / 4));
  }
  function counterEnd() {
    return Math.max(minDuration * STEP_AT[STEPS - 1], minDuration * STEP_AT[0] + (STEPS - 1) * (STEP_DUR + STEP_HOLD)) + STEP_DUR;
  }
  function digitsOf(n) { return n >= 100 ? [1, 10, 10] : [0, Math.floor(n / 10), n % 10]; }
  function paintCounter(v) {
    if (!digits.length) return;
    var n = v * 100, k = Math.min(STEPS - 1, Math.floor(n / 25)), t = clamp(0, 1, (n - k * 25) / 25);
    var a = digitsOf(k * 25), b = digitsOf((k + 1) * 25);
    if (b[2] < a[2]) b[2] += 10;
    for (var i = 0; i < 3; i++) digits[i].style.transform = 'translateY(' + (-(a[i] + (b[i] - a[i]) * t)).toFixed(3) + 'em)';
    count.style.transform = 'translateX(' + (countFrom + (countTo - countFrom) * v).toFixed(2) + 'px)';
  }
  function paint() {
    var v = flow.v, s = reduced ? 1 : smoothstep(0, 0.8, v), cx = w / 2, cy = h / 2, radius = disc / 2;
    mass.setAttribute('r', (radius * (reduced ? 1 : 0.45 + 0.55 * v)).toFixed(2));
    blobs.forEach(function (b) {
      var a = b.angle + b.spin * v * SWIRL, d = b.dist * disc * ringScale * (1 - s);
      b.el.setAttribute('cx', (cx + Math.cos(a) * d).toFixed(2));
      b.el.setAttribute('cy', (cy + Math.sin(a) * d * (Math.sin(a) > 0 ? LOWER : 1)).toFixed(2));
      b.el.setAttribute('r', (b.size * radius).toFixed(2));
    });
    goo.blobs = reduced ? 0 : gooStrength * smoothstep(0.25, 0.7, v);
    applyBlur();
    paintMark(v);
    paintCounter(prog.v);
    loader.setAttribute('aria-valuenow', String(Math.round(prog.v * 100)));
  }
  function parkPage() {
    gsap.set(page, { opacity: reduced ? 1 : 0 });
    if (pageImg) gsap.set(pageImg, { scale: reduced ? 1 : PAGE_ZOOM, force3D: true });
    if (lines.length) gsap.set(lines, { yPercent: reduced ? 0 : LINE_PARK, force3D: true });
  }
  function emit(name) { root.dispatchEvent(new CustomEvent('anm:preloader-' + name, { bubbles: true })); }
  function buildExit() {
    if (exitTl) exitTl.kill();
    var full = Math.hypot(w, h) / 2 + 2;
    var reveal = quick ? Math.min(revealDuration, 0.9) : revealDuration;
    var tl = gsap.timeline({ onComplete: done });
    tl.to(goo, { blobs: 0, duration: 0.5, ease: 'annnimate', onUpdate: applyBlur }, 0);
    if (digits.length) tl.to(digits, { yPercent: '-=110', duration: 0.6, ease: 'annnimateInOut' }, 0);
    tl.fromTo(page, { opacity: 0 }, { opacity: 1, duration: PHOTO_IN, ease: 'annnimate' }, OPEN_AT);
    tl.fromTo(clip, { r: parseFloat(mass.getAttribute('r')) || disc / 2 }, { r: full, duration: reveal, ease: 'annnimateInOut', onUpdate: applyClip }, OPEN_AT);
    if (mark) {
      // Finish the logo (full outline + fill), then fade it out while the circle opens.
      if (markShapes.length) {
        tl.to(markDraw, { t: 1, duration: 0.2, ease: 'annnimate', onUpdate: function () { setDraw(markDraw.t); } }, 0);
        tl.to(markShapes, { fillOpacity: 1, strokeOpacity: 0, duration: 0.2, ease: 'annnimate' }, 0);
      }
      tl.fromTo(mark, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: 0.92, duration: reveal * MARK_OUT, ease: 'annnimateInOut' }, OPEN_AT + 0.1);
    }
    if (pageImg) tl.fromTo(pageImg, { scale: PAGE_ZOOM }, { scale: 1, duration: reveal, ease: 'annnimateInOut', force3D: true }, OPEN_AT);
    if (lines.length) tl.to(lines, { yPercent: 0, duration: 0.9, ease: 'annnimate', stagger: 0.08, force3D: true }, OPEN_AT + reveal * 0.6);
    // Nav and scroll come back while the circle is still growing.
    tl.call(release, null, OPEN_AT + reveal * 0.6);
    // Hero text starts as the circle is about half open, so it lands just after the reveal.
    tl.call(emit, ['reveal'], OPEN_AT + reveal * 0.45);
    exitTl = tl;
  }
  function done() { settle(); emit('done'); }
  function settle() {
    gsap.set(page, { clearProps: 'opacity' });
    if (mark) gsap.set(mark, { autoAlpha: 0 });
    gsap.set(loader, { autoAlpha: 0 });
    page.style.removeProperty('--gp-r');
    loader.classList.add('is-done');
    loader.setAttribute('aria-valuenow', '100');
    release();
    markSeen();
  }
  function finish() {
    running = false;
    if (reduced) {
      emit('reveal');
      gsap.set(page, { opacity: 1 });
      page.style.removeProperty('--gp-r');
      if (mark) gsap.to(mark, { autoAlpha: 0, duration: 0.3, ease: 'none' });
      gsap.to(loader, { autoAlpha: 0, duration: 0.3, ease: 'none', onComplete: done });
      return;
    }
    buildExit();
  }
  function tick() {
    if (!running) return;
    var now = performance.now();
    var dt = flow.t ? Math.min(0.05, (now - flow.t) / 1000) : 0;
    flow.t = now;
    var assets = assetProgress();
    var raw = Math.min(1, (now - startedAt) / 1000 / (counterEnd() - 1 / FLOW_EASE), assets);
    flow.v = reduced ? raw : flow.v + (raw - flow.v) * (1 - Math.exp(-dt * FLOW_EASE));
    var frac = (now - startedAt) / 1000 / minDuration;
    var due = STEP_AT.filter(function (at) { return frac >= at; }).length;
    var want = Math.min(due, Math.floor(assets * STEPS + 1e-6)) / STEPS;
    var settled = !follow || !follow.isActive();
    if (want > target + 0.001 && settled && now - landedAt >= STEP_HOLD * 1000) {
      target = Math.min(want, target + 1 / STEPS);
      follow = gsap.to(prog, { v: target, duration: reduced ? 0 : STEP_DUR, ease: 'annnimateInOut', onComplete: function () { landedAt = performance.now(); } });
    }
    paint();
    if (target >= 1 && prog.v >= FINISH_AT && smoothstep(MARK_FROM, 1, flow.v) >= MARK_REVEAL && (!wipe.on || wipe.done)) finish();
  }
  // Short replay for repeat visits: the blobs close in and the logo draws in repeatDuration, then the
  // normal exit runs. The counter is skipped.
  function playQuick() {
    if (count) gsap.set(count, { autoAlpha: 0 });
    prog.v = 1; target = 1; flow.v = 0.45; paint();
    quickTween = gsap.to(flow, { v: 1, duration: repeatDuration, ease: 'annnimateInOut', onUpdate: paint, onComplete: function () { if (!wipe.on || wipe.done) finish(); } });
  }
  function play(opts) {
    quick = !reduced && !repeatFull && !(opts && opts.full) && seen();
    if (quickTween) quickTween.kill(); quickTween = null;
    if (count) gsap.set(count, { clearProps: 'opacity,visibility' });
    if (exitTl) exitTl.kill(); exitTl = null;
    if (follow) follow.kill();
    gsap.killTweensOf([goo, clip, loader, mark, page, markDraw].concat(markShapes));
    if (mark) gsap.set(mark, { scale: 1 });
    resetMark();
    gsap.set(loader, { autoAlpha: 1 });
    loader.classList.remove('is-done');
    goo.blobs = 0; clip.r = 0; applyClip();
    prog.v = 0; landedAt = 0; flow.v = 0; flow.t = 0; target = 0;
    buildBlobs(); buildCounter(); measureCount(); parkPage(); paint();
    startedAt = performance.now();
    emit('start');
    if (quick) { playQuick(); return; }
    running = true;
  }

  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      measure(); measureCount();
      if (running) { buildBlobs(); paint(); }
    }, 150);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) gsap.globalTimeline.pause(); else gsap.globalTimeline.resume();
  });

  blobFilter.id = 'gp-blobs-1';
  blobGroup.setAttribute('filter', 'url(#gp-blobs-1)');
  measure();
  gsap.ticker.add(tick);
  if (document.fonts) document.fonts.ready.then(function () { if (running) measureCount(); });
  if (de.hasAttribute('data-page-entering')) {
    settle();
    onPageEnter(function () { emit('done'); }); // starts the hero text
  } else play();
  // window.gooeyPreloader.play() replays (short if already seen); play({ full: true }) forces the full run.
  window.gooeyPreloader = { play: play };
}
