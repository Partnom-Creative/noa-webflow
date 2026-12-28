// Home page only.
// "The team behind noa": a row of portraits from the Team CMS collection that you drag, swipe
// or scroll sideways with a trackpad, with prev / next buttons, plus stat cards whose digits roll in on view (counter.js).
// Markup (built in the Designer):
//   [data-anm-team]            section
//   [data-anm-team-band]       the strip you drag (holds the Collection List)
//   [data-anm-team-track]      the Collection List's list element (moves sideways)
//   [data-order]               on each item, bound to the Order field (lower shows first)
//   [data-tm-slug]             hidden, on each item, bound to the Slug field: a click (not a drag) opens /team/<slug>
//   [data-anm-team-prev/next]  the arrow buttons
//   [data-anm-count]           a stat number, e.g. "7 years", "$500m+" (the digits roll)
// Motion is squish and stretch only: the glide ends with an ease-out, never a bounce.
import { gsap } from '../../lib/gsap-global.js';
import { initCounters } from './counter.js';

var reduced = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

function initRow(root) {
  var band = root.querySelector('[data-anm-team-band]');
  var track = root.querySelector('[data-anm-team-track]');
  if (!band || !track) return;
  var prev = root.querySelector('[data-anm-team-prev]');
  var next = root.querySelector('[data-anm-team-next]');

  // CMS sort by Order (the API can't set a Collection List sort, so it's done here).
  var items = [].slice.call(track.children);
  items.sort(function (a, b) {
    return (parseFloat(a.getAttribute('data-order')) || 0) - (parseFloat(b.getAttribute('data-order')) || 0);
  }).forEach(function (el) { track.appendChild(el); });

  band.setAttribute('tabindex', '0');
  band.setAttribute('role', 'region');
  band.setAttribute('aria-roledescription', 'carousel');
  band.setAttribute('aria-label', 'Team members, drag, scroll sideways or use the arrow keys');

  var x = 0, min = 0, glide = null;
  var setX = gsap.quickSetter(track, 'x', 'px');

  function measure() {
    min = Math.min(0, band.clientWidth - track.scrollWidth);
    x = clamp(x);
    setX(x);
    updateButtons();
  }
  function clamp(v) { return Math.max(min, Math.min(0, v)); }
  function updateButtons() {
    if (prev) prev.disabled = x >= -1;
    if (next) next.disabled = x <= min + 1;
  }
  function step() {
    var first = items[0];
    if (!first) return band.clientWidth * 0.8;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return first.getBoundingClientRect().width + gap;
  }
  function moveTo(target, duration) {
    target = clamp(target);
    if (glide) glide.kill();
    var o = { v: x };
    glide = gsap.to(o, {
      v: target,
      duration: reduced() ? 0 : duration,
      ease: 'power3.out',
      onUpdate: function () { x = o.v; setX(x); updateButtons(); },
    });
  }
  // Snap to the nearest card edge in the direction of travel, so a button press lands cleanly.
  function page(dir) {
    var s = step();
    var idx = Math.round(-x / s) + dir;
    moveTo(-idx * s, 0.8);
  }

  if (prev) prev.addEventListener('click', function () { page(-1); });
  if (next) next.addEventListener('click', function () { page(1); });
  band.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); page(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); page(-1); }
  });

  // Drag / swipe. touch-action: pan-y in CSS keeps vertical page scroll on phones.
  var dragging = false, startX = 0, startPos = 0, lastX = 0, lastT = 0, vel = 0, moved = false;
  var squish = { s: 0 };
  function applySquish() {
    // Stretch sideways and squash a touch vertically while moving fast.
    gsap.set(items, { scaleX: 1 + squish.s, scaleY: 1 - squish.s * 0.5 });
  }

  band.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    dragging = true; moved = false;
    startX = lastX = e.clientX; startPos = x; lastT = performance.now(); vel = 0;
    if (glide) glide.kill();
    band.setPointerCapture(e.pointerId);
    band.classList.add('is-dragging');
  });
  band.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - startX;
    if (Math.abs(dx) > 4) moved = true;
    x = clamp(startPos + dx);
    setX(x);
    var now = performance.now(), dt = Math.max(1, now - lastT);
    vel = (e.clientX - lastX) / dt; // px per ms
    lastX = e.clientX; lastT = now;
    if (!reduced()) {
      squish.s = Math.min(0.03, Math.abs(vel) * 0.012);
      applySquish();
    }
    updateButtons();
  });
  function end() {
    if (!dragging) return;
    dragging = false;
    band.classList.remove('is-dragging');
    // Carry the throw a little further, then ease out to rest.
    moveTo(x + vel * 260, 0.9);
    gsap.to(squish, { s: 0, duration: 0.35, ease: 'power2.out', onUpdate: applySquish });
  }
  band.addEventListener('pointerup', function (e) {
    var wasDrag = moved;
    end();
    // Pointer capture sends the click to the band, so find the card under the pointer here.
    if (wasDrag || e.button !== 0) return;
    var hit = document.elementFromPoint(e.clientX, e.clientY);
    var item = hit && hit.closest('[data-tm-href]');
    if (item && track.contains(item)) open(item, e);
  });
  band.addEventListener('pointercancel', end);
  // Trackpad: a sideways two-finger scroll moves the row 1:1 (the system adds its own momentum).
  // Up / down scrolls, and pinch zoom (ctrlKey), are left alone so the page behaves as normal.
  // preventDefault also stops a sideways scroll turning into the browser's back / forward swipe.
  band.addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    if (e.cancelable) e.preventDefault();
    if (dragging) return;
    if (glide) glide.kill();
    var unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? band.clientWidth : 1; // lines / pages to px
    x = clamp(x - e.deltaX * unit);
    setX(x);
    updateButtons();
  }, { passive: false });

  // A drag shouldn't count as a click on anything inside.
  band.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);

  // Each card opens its profile. Cards are focusable so Enter works from the keyboard too.
  function open(item, e) {
    var href = item.getAttribute('data-tm-href');
    if (e && (e.metaKey || e.ctrlKey)) window.open(href, '_blank', 'noopener');
    else if (window.noaTransition) window.noaTransition.go(href);
    else window.location.href = href;
  }
  items.forEach(function (item) {
    var slugEl = item.querySelector('[data-tm-slug]');
    var slug = slugEl ? slugEl.textContent.trim() : '';
    if (!slug) return;
    var name = item.querySelector('.tm_name');
    item.setAttribute('data-tm-href', '/team/' + slug);
    item.setAttribute('role', 'link');
    item.setAttribute('tabindex', '0');
    if (name) item.setAttribute('aria-label', name.textContent.trim());
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); open(item, e); }
    });
  });

  gsap.set(items, { transformOrigin: '50% 50%' });
  measure();
  window.addEventListener('resize', measure);
  [].forEach.call(track.querySelectorAll('img'), function (img) {
    if (!img.complete) img.addEventListener('load', measure, { once: true });
  });
}

// Stat numbers use the Counter component (counter.js). The text typed in the Designer, e.g. "$500m+",
// is split into its data-anm-* attributes, so the numbers stay editable there. Any data-anm-*
// attribute set by hand on the element wins over these defaults.
// cycles: 1 gives every digit a full turn; without it the zeros in "10" and "$500m+" never move.
var STAT = { mode: 'roll', start: 'top 85%', duration: '1.8', stagger: '0.15', cycles: '1' };

function prepareStat(el) {
  var m = el.textContent.trim().match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return;
  var attrs = Object.assign({}, STAT, {
    counter: m[2].replace(/,/g, ''),
    prefix: m[1],
    suffix: m[3],
    decimals: String((m[2].split('.')[1] || '').length),
    'no-comma': String(m[2].indexOf(',') < 0),
  });
  Object.keys(attrs).forEach(function (key) {
    var name = 'data-anm-' + key;
    if (!el.hasAttribute(name)) el.setAttribute(name, attrs[key]);
  });
}

export function initTeam() {
  if (!gsap) return;
  [].forEach.call(document.querySelectorAll('[data-anm-team]'), initRow);
  [].forEach.call(document.querySelectorAll('[data-anm-count]'), prepareStat);
  initCounters();
}
