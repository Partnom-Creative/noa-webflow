// Home page only. TEST VARIATION of the Gooey Preloader (the original is gooey-preloader.js, unchanged).
// Turned on with ?loader=logo in the URL, or data-loader-variant="logo" on the hero.
// Instead of gathering into one disc, the blobs swirl in and land on the seven round lobes of the noa
// mark (one centre, six around it), then thin necks pour along the logo's chain between the lobes that
// are joined in the real mark (Level 2), so the goo forms a liquid version of the logo. The real
// logo SVG then fades in on top in the same colour so the final mark is crisp, holds for a beat, and the
// circle opens out of the centre lobe while the logo fades.
// Same markup and attributes as the original. Extra hero attributes for this variation:
// data-logo-goo = goo strength once the blobs sit on the lobes, as a share of a lobe's radius (default 0.45),
// data-logo-hold = seconds the finished logo holds before the circle opens (default 0.35),
// data-logo-neck = width of the necks that join the lobes, in the logo's own units (default 1.4; the lobes are 6.13 wide).
// Events: `anm:preloader-start`, `anm:preloader-reveal`, `anm:preloader-done`, as in the original.
import { gsap, CustomEase } from '../../lib/gsap-global.js';

// The noa mark's viewBox is 24 x 21.6075. Seven circles of radius 3.0673 sit on a hex grid.
var LOGO_W = 24, LOGO_H = 21.6075, LOBE_R = 3.0673;
var LOBES = [
  [20.9327, 10.8038], // right
  [16.4664, 18.5402], // bottom right
  [7.5336, 18.5402],  // bottom left
  [3.0673, 10.8038],  // left
  [7.5336, 3.0673],   // top left
  [16.4664, 3.0673],  // top right
];
var CENTRE = [12, 10.8038];
// Level 2: the mark is one chain, top right > right > bottom right > centre > top left > left > bottom left.
// Only these neighbours are joined (by a thin waist); every other pair has a gap. A neck is a round-capped
// line drawn from each of its two lobes towards the middle, so the goo melts it into the lobes.
var NECKS = [
  [LOBES[5], LOBES[0]], [LOBES[0], LOBES[1]], [LOBES[1], CENTRE],
  [CENTRE, LOBES[4]], [LOBES[4], LOBES[3]], [LOBES[3], LOBES[2]],
];

export function initGooeyPreloaderLogo() {

  var de = document.documentElement;
  function release() { de.classList.remove('gp-loading'); }
  var root = document.querySelector('[data-anm-gooey-preloader]');
  if (!root) { release(); return; }
  gsap.registerPlugin(CustomEase);
  CustomEase.create('annnimate', 'M0,0 C0.3,0.9 0.1,1 1,1');
  CustomEase.create('annnimateInOut', 'M0,0 C0.7,0 0.16,1 1,1');

  var NS = 'http://www.w3.org/2000/svg';
  var SIZE = [0.34, 0.26, 0.4, 0.22, 0.3, 0.28];
  var DIST = [2.1, 1.7, 2.4, 1.9, 2.25, 1.8];
  var JITTER = [0.2, -0.15, 0.1, -0.25, 0.05, 0.18];
  var SWIRL = 1.1, STEPS = 4, STEP_AT = [0.12, 0.4, 0.68, 0.96], STEP_DUR = 0.55, FINISH_AT = 0.985;
  var FLOW_EASE = 6, STEP_HOLD = 0.1, LOWER = 0.45, MARK_SHARE = 0.48;
  // As fractions of the blob progress: blobs land on the lobes by LAND, the crisp logo fades in LOGO_FROM..1.
  var LAND = 0.82, LOGO_FROM = 0.9, LOGO_READY = 0.95;
  // Necks pour in along the chain between NECK_FROM and NECK_TO (each one NECK_STAGGER after the last).
  var NECK_FROM = 0.66, NECK_TO = 0.86, NECK_STAGGER = 0.025;
  var PHOTO_IN = 0.4, PAGE_ZOOM = 1.3, LINE_PARK = 115, MAX_WAIT = 8;

  function num(v, f) { var n = parseFloat(v); return isNaN(n) ? f : n; }
  function clamp(a, b, v) { return Math.min(b, Math.max(a, v)); }
  function q(s) { return root.querySelector('[data-anm-' + s + ']'); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var ds = root.dataset;
  var minDuration = clamp(0.8, 6, num(ds.minDuration, 2));
  var gooStrength = clamp(6, 24, num(ds.goo, 14));
  var revealDuration = clamp(0.5, 2, num(ds.revealDuration, 1.1));
  var logoGoo = clamp(0.15, 1.2, num(ds.logoGoo, 0.45));
  var logoHold = clamp(0, 1.5, num(ds.logoHold, 0.35));
  var neckWidth = clamp(0.4, 4, num(ds.logoNeck, 1.4));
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
  var w = 1, h = 1, disc = 120, unit = 1, lobeR = 10, blobs = [], mass = null, necks = [];
  var target = 0, startedAt = 0, landedAt = 0;
  var running = false, follow = null, exitTl = null, resizeTimer = null;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function smoothstep(a, b, x) { var t = clamp(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); }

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
  // The logo is drawn at the same size and place as the original's mark (centred, disc * MARK_SHARE wide),
  // so the lobes are placed in that frame.
  function measure() {
    w = Math.max(1, root.clientWidth); h = Math.max(1, root.clientHeight);
    disc = clamp(120, 210, w * 0.12);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    root.style.setProperty('--gp-mark', Math.round(disc * MARK_SHARE) + 'px');
    unit = disc * MARK_SHARE / LOGO_W;
    lobeR = LOBE_R * unit;
  }
  function lobeAt(p) { return [w / 2 + (p[0] - LOGO_W / 2) * unit, h / 2 + (p[1] - LOGO_H / 2) * unit]; }
  // The crisp logo takes the blobs' colour, so swapping one for the other is invisible.
  function resetMark() {
    if (!mark) return;
    mark.style.color = getComputedStyle(blobGroup).fill || '#3F4A3C';
    if (markShapes.length) {
      markShapes.forEach(function (el) { el.style.stroke = 'none'; el.style.strokeDasharray = ''; });
      gsap.set(markShapes, { fillOpacity: 1, strokeOpacity: 0 });
    }
    gsap.set(mark, { autoAlpha: reduced ? 1 : 0, scale: 1 });
  }
  function applyClip() { page.style.setProperty('--gp-r', clip.r.toFixed(2) + 'px'); }
  function buildBlobs() {
    blobGroup.textContent = '';
    gsap.set(blobGroup, { autoAlpha: 1 });
    mass = make('circle', { cx: w / 2, cy: h / 2, r: 0 }, blobGroup);
    blobs = LOBES.map(function (p, i) {
      var t = lobeAt(p), angle = Math.atan2(t[1] - h / 2, t[0] - w / 2);
      return { el: make('circle', { cx: t[0], cy: t[1], r: 0 }, blobGroup), lobe: p,
        angle: angle + JITTER[i], spin: i % 2 ? -1 : 1, size: SIZE[i], dist: DIST[i] };
    });
    // Two half-necks per join, each growing out of its own lobe until they meet in the middle.
    var ink = getComputedStyle(blobGroup).fill || '#3F4A3C';
    necks = [];
    NECKS.forEach(function (pair, k) {
      [[pair[0], pair[1]], [pair[1], pair[0]]].forEach(function (ends) {
        necks.push({ k: k, from: ends[0], to: ends[1], el: make('line', { 'stroke-linecap': 'round', stroke: ink, fill: 'none', 'stroke-width': 0 }, blobGroup) });
      });
    });
  }
  function paint() {
    var v = flow.v, land = reduced ? 1 : smoothstep(0, LAND, v), radius = disc / 2;
    // Centre lobe: grows as in the original, then settles to a lobe's size.
    var c = lobeAt(CENTRE);
    mass.setAttribute('cx', c[0].toFixed(2)); mass.setAttribute('cy', c[1].toFixed(2));
    mass.setAttribute('r', lerp(radius * (0.45 + 0.55 * v), lobeR, land).toFixed(2));
    var smallest = Infinity;
    blobs.forEach(function (b) {
      var t = lobeAt(b.lobe), a = b.angle + b.spin * (1 - land) * SWIRL, d = b.dist * disc * (1 - land);
      var r = lerp(b.size * radius, lobeR, land);
      smallest = Math.min(smallest, r);
      b.el.setAttribute('cx', (t[0] + Math.cos(a) * d).toFixed(2));
      b.el.setAttribute('cy', (t[1] + Math.sin(a) * d * (Math.sin(a) > 0 ? LOWER : 1)).toFixed(2));
      b.el.setAttribute('r', r.toFixed(2));
    });
    // The goo blur has to stay smaller than the blobs or they melt away, so it follows the smallest
    // blob's radius, easing to a lobe-sized goo that only bridges the gaps between neighbouring lobes.
    goo.blobs = reduced ? 0 : smoothstep(0.15, 0.5, v) * Math.min(gooStrength, smallest * lerp(0.7, logoGoo, land));
    applyBlur();
    necks.forEach(function (n) {
      var at = NECK_FROM + n.k * NECK_STAGGER, grow = reduced ? 1 : smoothstep(at, at + (NECK_TO - NECK_FROM) - (NECKS.length - 1) * NECK_STAGGER, v);
      var a = lobeAt(n.from), b = lobeAt(n.to), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      n.el.setAttribute('x1', a[0].toFixed(2)); n.el.setAttribute('y1', a[1].toFixed(2));
      n.el.setAttribute('x2', lerp(a[0], mid[0], grow).toFixed(2)); n.el.setAttribute('y2', lerp(a[1], mid[1], grow).toFixed(2));
      n.el.setAttribute('stroke-width', (grow > 0 ? neckWidth * unit * (0.6 + 0.4 * grow) : 0).toFixed(2));
    });
    if (mark && !reduced) gsap.set(mark, { autoAlpha: smoothstep(LOGO_FROM, 1, v) });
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
    var hold = quick ? logoHold * 0.5 : logoHold;
    var tl = gsap.timeline({ onComplete: done });
    // Finish the logo, swap the liquid blobs for the crisp mark, hold.
    if (mark) tl.to(mark, { autoAlpha: 1, duration: 0.15, ease: 'annnimate' }, 0);
    tl.set(blobGroup, { autoAlpha: 0 }, 0.15);
    // The circle opens out of the centre lobe while the logo fades and grows slightly.
    var at = Math.max(0.15, hold);
    tl.fromTo(page, { opacity: 0 }, { opacity: 1, duration: PHOTO_IN, ease: 'annnimate' }, at);
    tl.fromTo(clip, { r: lobeR }, { r: full, duration: reveal, ease: 'annnimateInOut', onUpdate: applyClip }, at);
    if (mark) tl.to(mark, { autoAlpha: 0, scale: 1.12, duration: reveal * 0.45, ease: 'annnimateInOut' }, at);
    if (pageImg) tl.fromTo(pageImg, { scale: PAGE_ZOOM }, { scale: 1, duration: reveal, ease: 'annnimateInOut', force3D: true }, at);
    if (lines.length) tl.to(lines, { yPercent: 0, duration: 0.9, ease: 'annnimate', stagger: 0.08, force3D: true }, at + reveal * 0.6);
    tl.call(release, null, at + reveal * 0.6);
    tl.call(emit, ['reveal'], at + reveal * 0.45);
    exitTl = tl;
  }
  function done() {
    gsap.set(page, { clearProps: 'opacity' });
    if (mark) gsap.set(mark, { autoAlpha: 0, scale: 1 });
    gsap.set(loader, { autoAlpha: 0 });
    page.style.removeProperty('--gp-r');
    loader.classList.add('is-done');
    loader.setAttribute('aria-valuenow', '100');
    release();
    markSeen();
    emit('done');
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
  function counterEnd() {
    return Math.max(minDuration * STEP_AT[STEPS - 1], minDuration * STEP_AT[0] + (STEPS - 1) * (STEP_DUR + STEP_HOLD)) + STEP_DUR;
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
    if (target >= 1 && prog.v >= FINISH_AT && smoothstep(LOGO_FROM, 1, flow.v) >= LOGO_READY) finish();
  }
  function playQuick() {
    prog.v = 1; target = 1; flow.v = 0.45; paint();
    quickTween = gsap.to(flow, { v: 1, duration: repeatDuration, ease: 'annnimateInOut', onUpdate: paint, onComplete: finish });
  }
  function play(opts) {
    quick = !reduced && !repeatFull && !(opts && opts.full) && seen();
    if (quickTween) quickTween.kill(); quickTween = null;
    if (count) gsap.set(count, { autoAlpha: 0 });
    if (exitTl) exitTl.kill(); exitTl = null;
    if (follow) follow.kill();
    gsap.killTweensOf([goo, clip, loader, mark, page, blobGroup]);
    resetMark();
    gsap.set(loader, { autoAlpha: 1 });
    loader.classList.remove('is-done');
    goo.blobs = 0; clip.r = 0; applyClip();
    prog.v = 0; landedAt = 0; flow.v = 0; flow.t = 0; target = 0;
    buildBlobs(); parkPage(); paint();
    startedAt = performance.now();
    emit('start');
    if (quick) { playQuick(); return; }
    running = true;
  }

  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      measure();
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
  play();
  // window.gooeyPreloader.play() replays (short if already seen); play({ full: true }) forces the full run.
  // window.gooeyPreloader.scrub(0-1) freezes the build-up at that point, for checking it frame by frame.
  window.gooeyPreloader = { play: play, variant: 'logo', scrub: function (v) {
    running = false; if (quickTween) quickTween.kill(); if (exitTl) exitTl.kill();
    gsap.set(loader, { autoAlpha: 1 }); gsap.set(blobGroup, { autoAlpha: 1 });
    flow.v = prog.v = clamp(0, 1, v); paint();
  }, exit: function () { running = false; flow.v = prog.v = 1; paint(); finish(); } };
}

// True when this variation should run instead of the original.
export function wantsLogoVariant() {
  try { if (new URLSearchParams(location.search).get('loader') === 'logo') return true; } catch (e) {}
  var root = document.querySelector('[data-anm-gooey-preloader]');
  return !!(root && root.getAttribute('data-loader-variant') === 'logo');
}
