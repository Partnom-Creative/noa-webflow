// Home page only. Scroll intro for the team section (team.js builds the carousel it ends in).
// The section pins; the team portraits sit upright in a ring and turn as you scroll, then fly
// into their slots in the carousel row in one smooth go, rightmost first and the first slot
// last, with a short overlap between them. No text shows during the ring:
// once every portrait has landed, the title and intro sweep in with the site's gradient reveal
// (lib/gradient-reveal.js; its data-anm-reveal-* attributes work on both), then the button, names
// and arrows fade in. On phones the title and intro play the same reveal as they scroll into view.
// Scrubbed, so it runs backwards on scroll up. Tablet and up only: phones and reduced motion get the carousel straight away.
// Landing works like Flip: each portrait's real slot is measured, and the image is moved there
// from the ring with transforms, so it lands exactly on its place in the row.
// Motion is squish and stretch only: portraits stretch while the ring turns fast and ease back.
import { gsap, ScrollTrigger } from '../../lib/gsap-global.js';
import { initReveal } from '../../lib/gradient-reveal.js';

var MEDIA = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
var PIN_LENGTH = '+=320%';   // scroll distance the pin lasts
var SCRUB = 1;
var SPIN_END = 0.3;          // share of the scroll spent only turning
var LAND_END = 0.72;         // every portrait has landed by here; the rest of the pin holds the finished section
var SPIN_DEG = 200;          // how far the ring turns over the whole intro
var LAND_STAGGER = 0.025;    // delay between portraits leaving the ring (share of the scroll)
var STAGGER_BUDGET = 0.14;   // most scroll all the delays may use together, so a bigger team still lands slowly
var REVEAL_AT = 0.74;        // text comes in here, with the section still pinned so it can be read
var INTRO_DELAY = '300ms';   // the intro follows the title; data-anm-reveal-delay on it wins
var RING_H = 0.2;            // portrait height in the ring, share of the screen height
var EDGE = 24;
var TOP_SAFE = 80;           // room kept clear for the fixed nav at the top
var FLEX_MAX = 0.06;
var FLEX_FULL = 240;         // degrees per second that give the full stretch

var clamp01 = gsap.utils.clamp(0, 1);
var inOut = gsap.parseEase('power2.inOut');

function initOne(root) {
  var track = root.querySelector('[data-anm-team-track]');
  var band = root.querySelector('[data-anm-team-band]');
  var title = root.querySelector('.tm_title');
  if (!track || !band || !title) return;
  var items = [].slice.call(track.children);
  var imgs = items.map(function (it) { return it.querySelector('.tm_img'); });
  if (!items.length || imgs.some(function (i) { return !i; })) return;
  var intro = root.querySelector('.tm_intro');
  // The "View team" link (Webflow gives it the shared ec_btn class).
  var btn = root.querySelector('.tm_btn, .tm_side a, .tm_top .ec_btn');
  var nav = root.querySelector('.tm_nav');
  var metas = [].slice.call(root.querySelectorAll('.tm_name, .tm_role'));

  var texts = [];
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (intro && !intro.hasAttribute('data-anm-reveal-delay')) intro.setAttribute('data-anm-reveal-delay', INTRO_DELAY);
    [title, intro].filter(Boolean).forEach(function (el) {
      if (!el.hasAttribute('data-anm-reveal')) el.setAttribute('data-anm-reveal', '');
      initReveal(el);
      if (el.anmReveal) texts.push(el.anmReveal);
    });
  }

  // Portraits that start off screen in the row are on screen in the ring, so load them now.
  imgs.forEach(function (img) { img.loading = 'eager'; });

  var mm = gsap.matchMedia();
  mm.add(MEDIA, function () {
    var state = { p: 0 };
    var geo = null;
    gsap.set(items, { position: 'relative' });
    var flex = 0, lastAngle = null, lastT = 0, ticking = false, shown = false;

    // Text, played once the portraits have landed (and taken out again if you scroll back up).
    // The title and intro are on screen for the whole pin, so this decides when they play, not the scroll.
    texts.forEach(function (t) { t.held = true; t.reset(); });
    var reveal = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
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
    }

    function angleAt(p) { return SPIN_DEG * inOut(Math.min(1, p / LAND_END)); }

    function render() {
      if (!geo) return;
      var p = state.p, n = imgs.length;
      var stagger = n > 1 ? Math.min(LAND_STAGGER, STAGGER_BUDGET / (n - 1)) : 0;
      var angle = angleAt(p);
      var tx = gsap.getProperty(track, 'x') || 0;
      imgs.forEach(function (img, i) {
        var s = geo.slots[i];
        var ringScale = geo.hR / s.h;
        var order = n - 1 - i; // rightmost slot leaves the ring first, first slot last
        var each = LAND_END - SPIN_END - (n - 1) * stagger; // all landed by LAND_END
        var raw = clamp01((p - SPIN_END - order * stagger) / each);
        var t = inOut(raw);
        var a = ((360 * i) / n + angle) * Math.PI / 180;
        // portraits on their way to the row stay above the ones still circling
        items[i].style.zIndex = raw > 0 ? 2 : 1;
        var f = flex * (1 - t);
        var sx = gsap.utils.interpolate(ringScale, 1, t) * (1 + f);
        var sy = gsap.utils.interpolate(ringScale, 1, t) * (1 - f * 0.5);
        // ring spot (centre of the portrait) and its slot in the row, both in section coordinates
        var rx = geo.cx + geo.radius * Math.sin(a), ry = geo.cy - geo.radius * Math.cos(a);
        var lx = s.x + tx + s.w / 2, ly = s.y + s.h / 2;
        var mx = gsap.utils.interpolate(rx, lx, t), my = gsap.utils.interpolate(ry, ly, t);
        // The image sits inside the track, which the carousel may have slid by tx: take that off,
        // so the ring and the trip back to it are right wherever the carousel was left.
        gsap.set(img, {
          x: mx - s.w * sx / 2 - s.x - tx, y: my - s.h * sy / 2 - s.y,
          scaleX: sx, scaleY: sy, transformOrigin: '0 0', force3D: true,
        });
      });
      band.style.pointerEvents = p < LAND_END ? 'none' : '';
      var landed = p >= REVEAL_AT;
      if (landed !== shown) {
        shown = landed;
        texts.forEach(function (t) { if (landed) t.play(); else t.hide(); });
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
      texts.forEach(function (t) { t.held = false; t.finish(); });
      gsap.set(imgs, { clearProps: 'transform,transformOrigin' });
      gsap.set(items, { clearProps: 'position,zIndex' });
      gsap.set([btn, nav].concat(metas).filter(Boolean), { clearProps: 'opacity,visibility,transform' });
      band.style.pointerEvents = '';
      root.classList.remove('is-team-intro');
    };
  });
}

export function initTeamIntro() {
  if (!gsap || !ScrollTrigger) return;
  var run = function () {
    [].forEach.call(document.querySelectorAll('[data-anm-team]'), initOne);
    ScrollTrigger.refresh();
  };
  // The portraits' slots depend on how the text wraps, so wait for the real font.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
}
