// Home page only.
// Scroll text fill: the heading starts dim; as you scroll, colour moves through it letter by
// letter, dim -> green -> black, so a soft green band leads the fill. Tied to scroll both ways.
// Markup (built in the Designer): add  data-anm-text-fill  to any text element.
// Optional attributes on that element:
//   data-anm-text-fill-from   start colour   (default mist #d5d9d3)
//   data-anm-text-fill-mid    leading band   (default #5f8a4a)
//   data-anm-text-fill-to     end colour     (default obsidian #181c16)
//   data-anm-text-fill-start  ScrollTrigger start (default "top 80%")
//   data-anm-text-fill-end    ScrollTrigger end   (default "bottom 50%")
//   data-anm-text-fill-band   width of the green band, 0-1 of the text (default 0.18)
import { gsap, ScrollTrigger, SplitText } from '../../lib/gsap-global.js';

var DEFAULTS = {
  from: '#d5d9d3',
  mid: '#5f8a4a',
  to: '#181c16',
  start: 'top 80%',
  end: 'bottom 50%',
  band: 0.18,
};

function opt(el, name, fallback) {
  var v = el.getAttribute('data-anm-text-fill-' + name);
  return v == null || v === '' ? fallback : v;
}

function initOne(el) {
  var from = opt(el, 'from', DEFAULTS.from);
  var mid = opt(el, 'mid', DEFAULTS.mid);
  var to = opt(el, 'to', DEFAULTS.to);
  var band = Math.min(0.9, Math.max(0.02, parseFloat(opt(el, 'band', DEFAULTS.band)) || DEFAULTS.band));

  var split = new SplitText(el, { type: 'words,chars', wordsClass: 'tf_word', charsClass: 'tf_char' });
  var chars = split.chars;
  if (!chars.length) return;

  gsap.set(chars, { color: from });

  // Each letter goes from -> mid, then mid -> to. The second wave starts `band` behind the
  // first, so letters near the front are green while the ones behind are already black.
  var step = 1 / chars.length; // whole text spans 1 unit of timeline
  var half = band / 2;
  var tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: el,
      start: opt(el, 'start', DEFAULTS.start),
      end: opt(el, 'end', DEFAULTS.end),
      scrub: 0.5,
    },
  });
  tl.to(chars, { color: mid, duration: half, stagger: step }, 0);
  tl.to(chars, { color: to, duration: half, stagger: step }, half);

  el.anmTextFill = { split: split, timeline: tl };
}

export function initTextFills() {
  var els = [].slice.call(document.querySelectorAll('[data-anm-text-fill]'));
  if (!els.length || !gsap || !ScrollTrigger || !SplitText) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var run = function () { els.forEach(initOne); ScrollTrigger.refresh(); };
  // Split after the web font is in, so the letters measure right.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
}
