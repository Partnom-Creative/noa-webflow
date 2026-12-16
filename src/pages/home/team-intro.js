// Home page only. Scroll intro for the team section (team.js builds the carousel it ends in).
// The section pins; the team portraits sit upright in a ring around the title and turn as you
// scroll, then each one flies into its slot in the carousel row. Scrubbed, so it runs backwards
// on scroll up. Tablet and up only: phones and reduced motion get the carousel straight away.
// Landing works like Flip: each portrait's real slot is measured, and the image is moved there
// from the ring with transforms, so it lands exactly on its place in the row.
// Motion is squish and stretch only: portraits stretch while the ring turns fast and ease back.
import { gsap, ScrollTrigger } from '../../lib/gsap-global.js';

var MEDIA = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
var PIN_LENGTH = '+=160%';   // scroll distance the pin lasts
var SCRUB = 0.6;
var SPIN_END = 0.55;         // share of the scroll spent only turning
var SPIN_DEG = 200;          // how far the ring turns over the whole intro
var LAND_STAGGER = 0.025;     // delay between portraits leaving the ring (share of the scroll)
var RING_H = 0.2;            // portrait height in the ring, share of the screen height
var EDGE = 24;
var COPY_GAP = 32;           // space kept between the ring and the title
var RING_H_MIN = 90;         // smallest portrait height in the ring, px
var TOP_SAFE = 80;           // room kept clear for the fixed nav at the top
var FLEX_MAX = 0.06;
var FLEX_FULL = 240;         // degrees per second that give the full stretch

var clamp01 = gsap.utils.clamp(0, 1);
var inOut = gsap.parseEase('power2.inOut');
var out = gsap.parseEase('power3.out');

function initOne(root) {
  var track = root.querySelector('[data-anm-team-track]');
  var band = root.querySelector('[data-anm-team-band]');
  var title = root.querySelector('.tm_title');
  if (!track || !band || !title) return;
  var items = [].slice.call(track.children);
  var imgs = items.map(function (it) { return it.querySelector('.tm_img'); });
  if (!items.length || imgs.some(function (i) { return !i; })) return;
  var fades = [].slice.call(root.querySelectorAll('.tm_side, .tm_nav'))
    .concat(items.map(function (it) { return it.querySelector('.tm_meta'); }).filter(Boolean));

  // Portraits that start off screen in the row are on screen in the ring, so load them now.
  imgs.forEach(function (img) { img.loading = 'eager'; });

  var mm = gsap.matchMedia();
  mm.add(MEDIA, function () {
    var state = { p: 0 };
    var geo = null;
    var flex = 0, lastAngle = null, lastT = 0, ticking = false;

    function measure() {
      gsap.set(imgs.concat(title), { clearProps: 'transform' });
      var r0 = root.getBoundingClientRect();
      var tx = gsap.getProperty(track, 'x') || 0;
      var vw = root.clientWidth, vh = window.innerHeight;
      var slots = imgs.map(function (img) {
        var r = img.getBoundingClientRect();
        return { x: r.left - r0.left - tx, y: r.top - r0.top, w: r.width, h: r.height };
      });
      var tr = title.getBoundingClientRect();
      // Portrait size and ring radius: the ring fits between the nav and the bottom of the
      // screen, and the side portraits always clear the title (shrinking if the screen is short).
      var ratio = slots[0].w / slots[0].h;
      var half = Math.min((vh - TOP_SAFE) / 2, vw / 2) - EDGE;
      var clear = Math.max(tr.width, tr.height) / 2 + COPY_GAP;
      var hR = Math.max(RING_H_MIN, Math.min(vh * RING_H, (half - clear) / (0.5 + ratio / 2)));
      var cy = TOP_SAFE + (vh - TOP_SAFE) / 2;
      var radius = Math.max(clear + hR * ratio / 2, half - hR / 2);
      geo = {
        cx: vw / 2, cy: cy, radius: radius, hR: hR, slots: slots,
        title: { x: vw / 2 - (tr.left - r0.left + tr.width / 2), y: cy - (tr.top - r0.top + tr.height / 2) },
      };
    }

    function angleAt(p) { return SPIN_DEG * inOut(p); }

    function render() {
      if (!geo) return;
      var p = state.p, n = imgs.length;
      var angle = angleAt(p);
      var tx = gsap.getProperty(track, 'x') || 0;
      imgs.forEach(function (img, i) {
        var s = geo.slots[i];
        var a = ((360 * i) / n + angle) * Math.PI / 180;
        var ringScale = geo.hR / s.h;
        var each = 1 - SPIN_END - (n - 1) * LAND_STAGGER - 0.08; // all landed a little before the end
        var t = inOut(clamp01((p - SPIN_END - i * LAND_STAGGER) / each));
        var f = flex * (1 - t);
        var sx = gsap.utils.interpolate(ringScale, 1, t) * (1 + f);
        var sy = gsap.utils.interpolate(ringScale, 1, t) * (1 - f * 0.5);
        // ring spot (centre of the portrait) and its slot in the row, both in section coordinates
        var rx = geo.cx + geo.radius * Math.sin(a), ry = geo.cy - geo.radius * Math.cos(a);
        var lx = s.x + tx + s.w / 2, ly = s.y + s.h / 2;
        var mx = gsap.utils.interpolate(rx, lx, t), my = gsap.utils.interpolate(ry, ly, t);
        gsap.set(img, {
          x: mx - s.w * sx / 2 - s.x, y: my - s.h * sy / 2 - s.y,
          scaleX: sx, scaleY: sy, transformOrigin: '0 0', force3D: true,
        });
      });
      var tt = inOut(clamp01((p - SPIN_END) / 0.3));
      gsap.set(title, { x: geo.title.x * (1 - tt), y: geo.title.y * (1 - tt) });
      gsap.set(fades, { autoAlpha: out(clamp01((p - 0.85) / 0.15)) });
      band.style.pointerEvents = p < 0.999 ? 'none' : '';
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
      onRefreshInit: function () { gsap.set(imgs.concat(title), { clearProps: 'transform' }); },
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
      gsap.set(imgs.concat(title), { clearProps: 'transform,transformOrigin' });
      gsap.set(fades, { clearProps: 'opacity,visibility' });
      band.style.pointerEvents = '';
      root.classList.remove('is-team-intro');
    };
  });
}

export function initTeamIntro() {
  if (!gsap || !ScrollTrigger) return;
  [].forEach.call(document.querySelectorAll('[data-anm-team]'), initOne);
}
