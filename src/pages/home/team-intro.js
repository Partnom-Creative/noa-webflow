// Home page only. Scroll intro for the team section (team.js builds the carousel it ends in).
// The section pins; the team portraits sit upright in a ring and turn as you scroll, then fly
// into their slots in the carousel row, last (rightmost) first and first last, one after the
// other so no two are in the air together over the same spot. No text shows during the ring:
// once every portrait has landed, the title, intro, button, names and arrows stagger in.
// Scrubbed, so it runs backwards on scroll up. Tablet and up only: phones and reduced motion get the carousel straight away.
// Landing works like Flip: each portrait's real slot is measured, and the image is moved there
// from the ring with transforms, so it lands exactly on its place in the row.
// Motion is squish and stretch only: portraits stretch while the ring turns fast and ease back.
import { gsap, ScrollTrigger, SplitText } from '../../lib/gsap-global.js';

var MEDIA = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
var PIN_LENGTH = '+=300%';   // scroll distance the pin lasts
var SCRUB = 0.6;
var SPIN_END = 0.3;          // share of the scroll spent only turning
var SPIN_DEG = 180;          // the ring turns at least this far before the first portrait leaves
// One portrait in the air at a time: each leaves the ring as the one before it lands.
var LAND_EACH = (0.96 - 0.3) / 8; // share of the scroll one portrait's flight takes
var LAND_STAGGER = LAND_EACH;
var REVEAL_AT = 0.97;        // text comes in once the scroll passes this (all portraits landed)
var RING_H = 0.2;            // portrait height in the ring, share of the screen height
var EDGE = 24;
var TOP_SAFE = 80;           // room kept clear for the fixed nav at the top
var FLEX_MAX = 0.06;
var FLEX_FULL = 240;         // degrees per second that give the full stretch

var clamp01 = gsap.utils.clamp(0, 1);
var inOut = gsap.parseEase('power2.inOut');
var moveEase = gsap.parseEase('sine.inOut');
var growEase = gsap.parseEase('power4.inOut');

function initOne(root) {
  var track = root.querySelector('[data-anm-team-track]');
  var band = root.querySelector('[data-anm-team-band]');
  var title = root.querySelector('.tm_title');
  if (!track || !band || !title) return;
  var items = [].slice.call(track.children);
  var imgs = items.map(function (it) { return it.querySelector('.tm_img'); });
  if (!items.length || imgs.some(function (i) { return !i; })) return;
  var intro = root.querySelector('.tm_intro');
  var btn = root.querySelector('.tm_btn');
  var nav = root.querySelector('.tm_nav');
  var metas = [].slice.call(root.querySelectorAll('.tm_name, .tm_role'));

  // Portraits that start off screen in the row are on screen in the ring, so load them now.
  imgs.forEach(function (img) { img.loading = 'eager'; });

  var mm = gsap.matchMedia();
  mm.add(MEDIA, function () {
    var state = { p: 0 };
    var geo = null;
    gsap.set(items, { position: 'relative' });
    var flex = 0, lastAngle = null, lastT = 0, ticking = false, shown = false;

    // Text reveal, played once the portraits have landed (and reversed if you scroll back up).
    // Words and lines rise out of a mask; easing is ease-out only, no overshoot.
    var splits = [];
    function split(el, type) {
      var sp = new SplitText(el, { type: type, mask: 'lines', linesClass: 'tm_line', wordsClass: 'tm_word' });
      splits.push(sp);
      return sp;
    }
    var reveal = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    reveal.from(split(title, 'lines,words').words, { yPercent: 110, duration: 0.9, stagger: 0.07 }, 0);
    if (intro) reveal.from(split(intro, 'lines').lines, { yPercent: 110, duration: 0.8, stagger: 0.08 }, 0.25);
    if (btn) reveal.from(btn, { autoAlpha: 0, y: 16, duration: 0.6 }, 0.55);
    if (metas.length) reveal.from(metas, { autoAlpha: 0, y: 10, duration: 0.5, stagger: 0.04 }, 0.35);
    if (nav) reveal.from(nav, { autoAlpha: 0, duration: 0.5 }, 0.7);

    function measure() {
      gsap.set(imgs, { clearProps: 'transform' });
      var r0 = root.getBoundingClientRect();
      var tx = gsap.getProperty(track, 'x') || 0;
      var vw = root.clientWidth, vh = window.innerHeight;
      var slots = imgs.map(function (img) {
        var r = img.getBoundingClientRect();
        return { x: r.left - r0.left - tx, y: r.top - r0.top, w: r.width, h: r.height };
      });
      // The ring fits between the nav and the bottom of the screen (nothing sits in its middle).
      var ratio = slots[0].w / slots[0].h;
      var hR = vh * RING_H;
      var half = Math.min((vh - TOP_SAFE) / 2 - hR / 2, vw / 2 - hR * ratio / 2) - EDGE;
      geo = { cx: vw / 2, cy: TOP_SAFE + (vh - TOP_SAFE) / 2, radius: half, hR: hR, slots: slots };
      planSpin();
    }

    // Before each portrait leaves, the ring turns to put it at the ring point nearest its own
    // slot, so its flight is a short hop that never crosses a portrait already in the row.
    // spins[o] is the ring angle at the moment the o-th portrait (rightmost first) leaves.
    function planSpin() {
      var n = imgs.length, spins = [], prev = null;
      for (var o = 0; o < n; o++) {
        var i = n - 1 - o, sl = geo.slots[i];
        var dx = sl.x + sl.w / 2 - geo.cx, dy = sl.y + sl.h / 2 - geo.cy;
        var want = Math.atan2(dx, -dy) * 180 / Math.PI - (360 * i) / n;
        if (prev === null) {
          // first departure: arrive after a good spin of at least SPIN_DEG
          want = ((want % 360) + 360) % 360;
          while (want < SPIN_DEG) want += 360;
        } else {
          var d = ((((want - prev) % 360) + 540) % 360) - 180; // shortest way round
          want = prev + d;
        }
        spins.push(want);
        prev = want;
      }
      geo.spins = spins;
    }

    function angleAt(p) {
      var sp = geo.spins, n = sp.length;
      if (p <= SPIN_END) return sp[0] * inOut(p / SPIN_END);
      var k = (p - SPIN_END) / LAND_EACH, o = Math.min(n - 1, Math.floor(k));
      if (o >= n - 1) return sp[n - 1];
      return sp[o] + (sp[o + 1] - sp[o]) * inOut(clamp01(k - o));
    }

    function render() {
      if (!geo) return;
      var p = state.p, n = imgs.length;
      var angle = angleAt(p);
      var tx = gsap.getProperty(track, 'x') || 0;
      imgs.forEach(function (img, i) {
        var s = geo.slots[i];
        var ringScale = geo.hR / s.h;
        var order = n - 1 - i; // rightmost slot leaves the ring first, first slot last
        var raw = clamp01((p - SPIN_END - order * LAND_STAGGER) / LAND_EACH);
        var t = inOut(raw);
        var tPos = moveEase(raw);   // moves out ahead of growing, so it clears its neighbour sooner
        var tSize = growEase(raw);
        // once it has left, its flight starts from where the ring put it, not where the ring is now
        var a = ((360 * i) / n + (raw > 0 ? geo.spins[order] : angle)) * Math.PI / 180;
        // landed portraits on top, the one in the air under them, the ring under both
        items[i].style.zIndex = raw >= 1 ? 3 : raw > 0 ? 2 : 1;
        var f = flex * (1 - t);
        var sx = gsap.utils.interpolate(ringScale, 1, tSize) * (1 + f);
        var sy = gsap.utils.interpolate(ringScale, 1, tSize) * (1 - f * 0.5);
        // ring spot (centre of the portrait) and its slot in the row, both in section coordinates
        var rx = geo.cx + geo.radius * Math.sin(a), ry = geo.cy - geo.radius * Math.cos(a);
        var lx = s.x + tx + s.w / 2, ly = s.y + s.h / 2;
        var mx = gsap.utils.interpolate(rx, lx, tPos), my = gsap.utils.interpolate(ry, ly, tPos);
        gsap.set(img, {
          x: mx - s.w * sx / 2 - s.x, y: my - s.h * sy / 2 - s.y,
          scaleX: sx, scaleY: sy, transformOrigin: '0 0', force3D: true,
        });
      });
      band.style.pointerEvents = p < 0.999 ? 'none' : '';
      var landed = p >= REVEAL_AT;
      if (landed !== shown) {
        shown = landed;
        if (landed) reveal.timeScale(1).play(); else reveal.timeScale(2.5).reverse();
      }
    }

    // Stretch follows how fast the ring turns, easing toward it with no overshoot.
    function tick() {
      var now = performance.now();
      var angle = angleAt(state.p);
      var dt = Math.max(0.001, (now - lastT) / 1000);
      var speed = lastAngle === null ? 0 : Math.abs(angle - lastAngle) / dt;
      lastAngle = angle; lastT = now;
      var target = FLEX_MAX * Math.min(1, speed / FLEX_FULL);
      flex += (target - flex) * Math.min(1, dt * 8);
      if (flex < 1e-4) flex = 0;
      render();
    }
    function startTick() { if (!ticking) { ticking = true; lastAngle = null; lastT = performance.now(); gsap.ticker.add(tick); } }
    function stopTick() { if (ticking) { gsap.ticker.remove(tick); ticking = false; } flex = 0; render(); }

    var tl = gsap.timeline({ paused: true });
    // The scrub keeps easing after the scroll stops, so redraw from the timeline itself.
    tl.to(state, { p: 1, duration: 1, ease: 'none', onUpdate: function () { if (!ticking) render(); } });

    var st = ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: PIN_LENGTH,
      pin: true,
      anticipatePin: 1,
      scrub: SCRUB,
      animation: tl,
      invalidateOnRefresh: true,
      onRefreshInit: function () { gsap.set(imgs, { clearProps: 'transform' }); },
      onRefresh: function () { measure(); render(); },
      onToggle: function (self) { if (self.isActive) startTick(); else gsap.delayedCall(SCRUB + 0.2, function () { if (!st.isActive) stopTick(); }); },
    });
    root.classList.add('is-team-intro');
    measure();
    render();

    return function () {
      stopTick();
      st.kill();
      tl.kill();
      reveal.kill();
      splits.forEach(function (sp) { sp.revert(); });
      gsap.set(imgs, { clearProps: 'transform,transformOrigin' });
      gsap.set(items, { clearProps: 'position,zIndex' });
      gsap.set([btn, nav].concat(metas).filter(Boolean), { clearProps: 'opacity,visibility,transform' });
      band.style.pointerEvents = '';
      root.classList.remove('is-team-intro');
    };
  });
}

export function initTeamIntro() {
  if (!gsap || !ScrollTrigger || !SplitText) return;
  var run = function () {
    [].forEach.call(document.querySelectorAll('[data-anm-team]'), initOne);
    ScrollTrigger.refresh();
  };
  // Lines are split by the real font, so wait for it.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
}
