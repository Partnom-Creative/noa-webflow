// Home page only.
// "Decoding the physical world.": a row of story cards from the Stories CMS collection
// (newest first, set on the Collection List) that you page through with the arrows, the dashes or a swipe.
// Markup (built in the Designer):
//   [data-anm-stories]            section
//   [data-anm-stories-band]       the strip you swipe (holds the Collection List)
//   [data-anm-stories-track]      the Collection List's list element (moves sideways)
//   [data-st-slug] [data-st-ext]  on each card link, bound to Slug and External Link
//   [data-anm-stories-dots]       empty; one dash per position is added here
//   [data-anm-stories-prev/next]  the arrow buttons
// A card opens its External Link in a new tab when it has one, otherwise /stories/<slug>.
// Motion ends with an ease-out, never a bounce.
import { gsap } from '../../lib/gsap-global.js';

var reduced = function () { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

function initStories(root) {
  var band = root.querySelector('[data-anm-stories-band]');
  var track = root.querySelector('[data-anm-stories-track]');
  if (!band || !track) return;
  var prev = root.querySelector('[data-anm-stories-prev]');
  var next = root.querySelector('[data-anm-stories-next]');
  var dotsEl = root.querySelector('[data-anm-stories-dots]');
  var items = [].slice.call(track.children);

  // Links: External Link first, else the story page.
  [].forEach.call(track.querySelectorAll('[data-st-slug]'), function (a) {
    var ext = (a.getAttribute('data-st-ext') || '').trim();
    var slug = (a.getAttribute('data-st-slug') || '').trim();
    if (ext) {
      a.setAttribute('href', ext);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    } else if (slug) {
      a.setAttribute('href', '/stories/' + slug);
    }
  });

  band.setAttribute('role', 'region');
  band.setAttribute('aria-roledescription', 'carousel');
  band.setAttribute('aria-label', 'Stories');

  var index = 0, maxIndex = 0, dots = [];
  var setX = gsap.quickSetter(track, 'x', 'px');
  var x = 0, tween = null;

  function step() {
    if (!items[0]) return 0;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return items[0].getBoundingClientRect().width + gap;
  }
  function perView() {
    var s = step();
    return s ? Math.max(1, Math.round((band.clientWidth + (parseFloat(getComputedStyle(track).columnGap) || 0)) / s)) : 1;
  }
  function buildDots() {
    if (!dotsEl) return;
    dotsEl.innerHTML = '';
    dots = [];
    for (var i = 0; i <= maxIndex; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'st_dot';
      b.setAttribute('aria-label', 'Go to story ' + (i + 1));
      (function (n) { b.addEventListener('click', function () { go(n); }); })(i);
      dotsEl.appendChild(b);
      dots.push(b);
    }
    dotsEl.hidden = maxIndex === 0;
  }
  function update() {
    if (prev) prev.disabled = index <= 0;
    if (next) next.disabled = index >= maxIndex;
    dots.forEach(function (d, i) {
      d.classList.toggle('is-active', i === index);
      if (i === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
  }
  function target() {
    // The last position lines the final card up with the right edge.
    return Math.max(band.clientWidth - track.scrollWidth, -index * step());
  }
  function go(n, instant) {
    index = Math.max(0, Math.min(maxIndex, n));
    if (tween) tween.kill();
    var o = { v: x };
    tween = gsap.to(o, {
      v: target(),
      duration: instant || reduced() ? 0 : 0.9,
      ease: 'power3.out',
      onUpdate: function () { x = o.v; setX(x); },
    });
    update();
  }
  function measure() {
    var old = maxIndex;
    maxIndex = Math.max(0, items.length - perView());
    if (old !== maxIndex || !dots.length) buildDots();
    go(index, true);
  }

  if (prev) prev.addEventListener('click', function () { go(index - 1); });
  if (next) next.addEventListener('click', function () { go(index + 1); });
  root.addEventListener('keydown', function (e) {
    if (!band.contains(document.activeElement)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  });

  // Swipe / drag: follow the pointer, then settle on the nearest position.
  var dragging = false, moved = false, startX = 0, startPos = 0;
  band.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    dragging = true; moved = false;
    startX = e.clientX; startPos = x;
    if (tween) tween.kill();
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 6) { moved = true; band.classList.add('is-dragging'); }
    if (!moved) return;
    var min = band.clientWidth - track.scrollWidth;
    x = Math.max(min - 60, Math.min(60, startPos + dx));
    setX(x);
  });
  function end(e) {
    if (!dragging) return;
    dragging = false;
    band.classList.remove('is-dragging');
    if (!moved) return;
    var dx = e.clientX - startX, s = step() || 1;
    var n = Math.round(-x / s);
    if (n === index && Math.abs(dx) > 40) n += dx < 0 ? 1 : -1;
    go(n);
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  // A drag shouldn't open a card.
  band.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  band.addEventListener('dragstart', function (e) { e.preventDefault(); });

  // Tabbing to a card that's off to the side brings it into the row.
  items.forEach(function (item, i) {
    item.addEventListener('focusin', function () {
      var pv = maxIndex === 0 ? items.length : items.length - maxIndex;
      if (i < index) go(i);
      else if (i >= index + pv) go(i - pv + 1);
    });
  });

  measure();
  window.addEventListener('resize', measure);
}

export function initStoriesCarousel() {
  if (!gsap) return;
  [].forEach.call(document.querySelectorAll('[data-anm-stories]'), initStories);
}
