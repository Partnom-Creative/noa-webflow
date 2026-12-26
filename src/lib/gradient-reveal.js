// Gradient reveal: text fades in behind a soft gradient that sweeps across it, in any direction,
// when it comes into view. Works on every page (started from src/global/index.js).
//
// Markup: add the attribute  data-anm-reveal  to any element in the Designer.
// With no value (or "true") it uses the site's standard sweep, 125 degrees. Or give a direction:
//   right | left | down | up | diagonal | diagonal-up | or an angle in degrees
//   (90 = left to right, 180 = top to bottom, 135 = top left to bottom right)
// The sweep covers the whole block, so two lines or a paragraph come in as one shape.
// Optional attributes on the same element:
//   data-anm-reveal-duration  seconds (1.4)
//   data-anm-reveal-delay     300 or 300ms = milliseconds, 0.3 or 0.3s = seconds (0). A bare number of 10
//                             or more is read as milliseconds
//   data-anm-reveal-soft      how wide the gradient is, 0.05 to 2, as a share of the text (0.5)
//   data-anm-reveal-color     leading colour (#5f8a4a), or  none  for a plain fade
//   data-anm-reveal-ease      any GSAP ease (sine.inOut)
//   data-anm-reveal-start     how far down the screen it plays: 70 = 70% from the top (70)
//   data-anm-reveal-once      true = play once; otherwise it resets when it leaves the bottom of
//                             the screen on scroll up, and plays again on the way back down
// The final colour is the element's own, so it works on light and dark sections.
// Elements holding images, video, icons or buttons get the fade without the leading colour.
// From code:  el.anmReveal.play()  .reset()  .hide() (sweeps back out)  .finish() (attributes are read again
// on each play). Set el.anmReveal.held = true to stop scrolling from playing it (the pinned team section).
import { gsap } from './gsap-global.js';
import { onPageEnter } from './page-enter.js';

export var DEFAULTS = { dir: '125', duration: 1.4, delay: 0, soft: 0.5, color: '#5f8a4a', ease: 'sine.inOut', start: 70 };
var ANGLES = { right: 90, left: 270, down: 180, up: 0, diagonal: 135, 'diagonal-up': 45 };
var MEDIA = 'img, picture, video, canvas, svg, iframe, button, input';

function num(value, fallback) {
  var n = parseFloat(value);
  return isNaN(n) ? fallback : n;
}

function toSeconds(value, fallback) {
  var n = num(value, NaN);
  if (isNaN(n)) return fallback;
  if (/ms\s*$/i.test(value)) return n / 1000;
  return !/s\s*$/i.test(value) && n >= 10 ? n / 1000 : n;
}

export function toAngle(dir) {
  return dir in ANGLES ? ANGLES[dir] : num(dir, num(DEFAULTS.dir, 90));
}

function read(el) {
  var get = function (name) { return el.getAttribute('data-anm-reveal-' + name); };
  return {
    angle: toAngle((el.getAttribute('data-anm-reveal') || DEFAULTS.dir).trim()),
    duration: Math.max(0.01, num(get('duration'), DEFAULTS.duration)),
    delay: Math.max(0, toSeconds(get('delay'), DEFAULTS.delay)),
    soft: Math.min(2, Math.max(0.05, num(get('soft'), DEFAULTS.soft))),
    color: get('color') || DEFAULTS.color,
    ease: get('ease') || DEFAULTS.ease,
    start: Math.min(100, Math.max(0, num(get('start'), DEFAULTS.start))),
    once: get('once') != null && get('once') !== 'false',
  };
}

// Where the words really start and end along the sweep. A heading's box is often far wider than its
// words; without this the sweep would spend its time crossing empty space.
function extent(box, angle) {
  var b = box.getBoundingClientRect();
  var range = document.createRange();
  range.selectNodeContents(box);
  var rects = [].filter.call(range.getClientRects(), function (r) { return r.width && r.height; });
  var a = angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
  var length = Math.abs(b.width * dx) + Math.abs(b.height * dy);
  if (!rects.length || !length) return { lo: 0, hi: 1 };
  var lo = Infinity, hi = -Infinity;
  rects.forEach(function (r) {
    [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]].forEach(function (p) {
      var t = ((p[0] - b.left - b.width / 2) * dx + (p[1] - b.top - b.height / 2) * dy) / length + 0.5;
      lo = Math.min(lo, t); hi = Math.max(hi, t);
    });
  });
  return { lo: lo, hi: hi };
}

// whole: use the full box instead of measuring the words (the counter's hidden digits would skew it).
export function setSweep(box, config, whole) {
  var e = whole ? { lo: 0, hi: 1 } : extent(box, config.angle);
  gsap.set(box, {
    '--gr-a': config.angle + 'deg', '--gr-lo': e.lo, '--gr-hi': e.hi, '--gr-b': config.soft * (e.hi - e.lo),
    '--gr-c': config.color === 'none' ? 'currentColor' : config.color,
  });
}

export function initReveal(el) {
  if (el.anmReveal) return;
  // These have their own entrance on the same letters.
  if (el.matches('[data-anm-reveal="off"], [data-anm-text-fill], [data-anm-counter], [data-anm-count]')) {
    el.setAttribute('data-anm-reveal-ready', '');
    return;
  }
  var box = el;
  if (el.querySelector(MEDIA) || el.matches(MEDIA)) {
    el.setAttribute('data-anm-reveal-mask', '');
  } else {
    box = document.createElement('span');
    box.setAttribute('data-anm-reveal-part', getComputedStyle(el).display === 'inline' ? 'inline' : '');
    while (el.firstChild) box.appendChild(el.firstChild);
    el.appendChild(box);
  }

  var tween = null, shown = false, hiding = false;
  function finish() {
    if (tween) { tween.kill(); tween = null; }
    shown = true; hiding = false;
    box.setAttribute('data-anm-reveal-done', ''); // back to plain text: sharp, selectable, any nested colours
  }
  function reset() {
    if (tween) { tween.kill(); tween = null; }
    shown = false; hiding = false;
    box.removeAttribute('data-anm-reveal-done');
    gsap.set(box, { '--gr-p': 0 });
  }
  function progress() { return parseFloat(getComputedStyle(box).getPropertyValue('--gr-p')) || 0; }
  function play() {
    var from = hiding ? progress() : 0; // turned round halfway out: carry on from there
    reset();
    shown = true;
    var config = read(el);
    setSweep(box, config);
    tween = gsap.fromTo(box, { '--gr-p': from }, {
      '--gr-p': 1, duration: config.duration * (1 - from), delay: from ? 0 : config.delay, ease: config.ease, onComplete: finish,
    });
  }
  function hide() {
    if (!shown) return;
    var from = box.hasAttribute('data-anm-reveal-done') ? 1 : progress();
    reset();
    hiding = true;
    tween = gsap.fromTo(box, { '--gr-p': from }, { '--gr-p': 0, duration: read(el).duration * 0.4 * from, ease: 'sine.inOut', onComplete: reset });
  }
  var api = el.anmReveal = { play: play, reset: reset, hide: hide, finish: finish, held: false };
  reset();
  el.setAttribute('data-anm-reveal-ready', '');

  // IntersectionObserver, not ScrollTrigger: it reports what is really on screen, so pinned sections
  // above or around the element can't throw it off. The huge top margin counts "scrolled past" as in.
  var config = read(el);
  var enter = function (entry) {
    if (shown || api.held) return;
    if (entry.boundingClientRect.bottom <= 0) finish(); // already above the screen (page opened further down)
    else play();
  };
  new IntersectionObserver(function (entries) {
    var entry = entries[entries.length - 1];
    if (entry.isIntersecting) enter(entry);
  }, { rootMargin: '100000px 0px -' + (100 - config.start) + '% 0px' }).observe(el);

  new IntersectionObserver(function (entries) {
    var entry = entries[entries.length - 1], top = entry.boundingClientRect.top;
    if (!entry.isIntersecting) {
      if (shown && !api.held && !config.once && top > 0) reset();
      return;
    }
    // Close to the end of the page it may never reach the start line, so play as soon as it shows.
    var left = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (top - left > innerHeight * config.start / 100) enter(entry);
  }, { rootMargin: '100000px 0px 0px 0px' }).observe(el);
}

export function initGradientReveals(root) {
  var els = [].slice.call((root || document).querySelectorAll('[data-anm-reveal]'));
  if (!els.length || !gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach(function (el) { el.setAttribute('data-anm-reveal-ready', ''); });
    return;
  }
  var run = function () { onPageEnter(function () { els.forEach(initReveal); }); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
}
