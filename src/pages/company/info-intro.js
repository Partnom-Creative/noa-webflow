// Company page, Portfolio Info section: how its text comes in.
//   .co_info_label, .co_info_value, .co_info_link_text   text scramble, one row after the other
//   .co_intro_copy, .co_intro_thesis                     the big text: a gradient wipe that runs straight down the
//                                                        whole block while its lines rise into place, staggered
//
// Nothing here sets a colour, font or size: those live on the classes in Webflow.
// Text resets once it is back below the screen, so it plays again on the way down. Scrolled past, it stays.
import { $$ } from '../../lib/dom.js';
import { gsap } from '../../lib/gsap-global.js';
import { DEFAULTS } from '../../lib/gradient-reveal.js';
import { onPageEnter } from '../../lib/page-enter.js';
import { scramble } from '../../lib/scramble.js';

const SCRAMBLE = 0.7;
const ROW_STAGGER = 0.09;
const ROWS_AT = 85;        // plays when the row list reaches this far down the screen (%)

const TEXT_AT = 75;
const SOFT = 0.45;         // height of the gradient, as a share of the block
const RISE = 1.1;          // how far each line travels, in line heights
const RISE_TIME = 1;
const WIPE_TIME = 1;       // plus LINE_TIME for every line
const LINE_TIME = 0.1;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// IntersectionObserver, so sections that change height above can't throw it off.
function watch(el, at, { play, reset, finish }) {
  let shown = false;
  new IntersectionObserver((entries) => {
    const e = entries[entries.length - 1];
    if (!e.isIntersecting || shown) return;
    shown = true;
    if (e.boundingClientRect.bottom <= 0) finish(); else play();
  }, { rootMargin: `100000px 0px -${100 - at}% 0px` }).observe(el);
  new IntersectionObserver((entries) => {
    const e = entries[entries.length - 1];
    if (e.isIntersecting || !shown || e.boundingClientRect.top <= 0) return;
    shown = false;
    reset();
  }, { rootMargin: '100000px 0px 0px 0px' }).observe(el);
}

function textNodes(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.textContent.trim()) nodes.push(walker.currentNode);
  return nodes;
}

function initRows() {
  const list = document.querySelector('.co_info_list');
  if (!list) return;
  const parts = $$('.co_info_row', list).flatMap((row, i) => $$('.co_info_label, .co_info_value, .co_info_link_text', row)
    .flatMap((el) => textNodes(el).map((node) => ({ el, node, text: node.textContent, delay: i * ROW_STAGGER }))));
  if (!parts.length) return;
  const els = [...new Set(parts.map((p) => p.el))];
  let stops = [];
  const settle = () => {
    stops.forEach((stop) => stop());
    stops = [];
    gsap.killTweensOf(els);
    parts.forEach((p) => { p.node.textContent = p.text; });
  };
  const reset = () => { settle(); gsap.set(els, { visibility: 'hidden' }); };
  reset();
  watch(list, ROWS_AT, {
    reset,
    finish: () => { settle(); gsap.set(els, { visibility: 'visible' }); },
    play: () => {
      settle();
      stops = parts.map((p) => scramble(p.node, p.text, { duration: SCRAMBLE, delay: p.delay }));
      parts.forEach((p) => gsap.set(p.el, { visibility: 'visible', delay: p.delay }));
    },
  });
}

// Words, not line boxes: the text keeps flowing round the small image, and wraps exactly as it does in Webflow.
// Words that share a top edge are one line and move together.
function splitLines(el, text) {
  el.textContent = '';
  const words = [];
  text.split(/(\s+)/).forEach((chunk) => {
    if (!chunk.trim()) { if (chunk) el.append(' '); return; }
    chunk.split(/(?<=[-–—])(?=.)/).forEach((word) => { // text may also wrap after a hyphen
      const span = document.createElement('span');
      span.setAttribute('data-anm-reveal-part', 'inline');
      span.textContent = word;
      el.append(span);
      words.push(span);
    });
  });
  const boxes = words.map((span) => ({ span, r: span.getBoundingClientRect() }));
  const top = Math.min(...boxes.map((b) => b.r.top));
  const height = Math.max(...boxes.map((b) => b.r.bottom)) - top;
  const lines = [];
  boxes.forEach(({ span, r }) => {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.top - r.top) < r.height / 3) last.words.push(span);
    else lines.push({ top: r.top, words: [span] });
    // One gradient for the whole block: each word gets the slice that crosses it.
    const lo = (top - r.top) / r.height;
    const span1 = height / r.height;
    gsap.set(span, {
      '--gr-a': '180deg', '--gr-lo': lo, '--gr-hi': lo + span1, '--gr-b': SOFT * span1, '--gr-c': DEFAULTS.color, '--gr-p': 0,
    });
  });
  // When the wipe's front edge reaches each line, as a share of its time (the inverse of sine.inOut).
  lines.forEach((line) => { line.at = Math.acos(1 - 2 * ((line.top - top) / (height * (1 + SOFT)))) / Math.PI; });
  return { words, lines };
}

function initBigText(el) {
  const text = el.textContent.trim();
  if (!text || el.classList.contains('w-dyn-bind-empty')) return;
  let tl = null;
  const plain = () => { tl?.kill(); tl = null; el.textContent = text; };
  const reset = () => { plain(); el.style.visibility = 'hidden'; };
  const finish = () => { plain(); el.style.visibility = ''; };
  reset();
  watch(el, TEXT_AT, {
    reset,
    finish,
    play: () => {
      plain();
      const { words, lines } = splitLines(el, text);
      const rise = parseFloat(getComputedStyle(el).lineHeight) * RISE || 48;
      const state = { p: 0 };
      const total = WIPE_TIME + LINE_TIME * lines.length;
      el.style.visibility = '';
      tl = gsap.timeline({ onComplete: finish }); // plain text again: sharp, selectable, free to re-wrap
      tl.to(state, {
        p: 1, duration: total, ease: 'sine.inOut', onUpdate: () => words.forEach((w) => w.style.setProperty('--gr-p', state.p)),
      }, 0);
      lines.forEach((line) => { // each line starts rising as the wipe gets to it, so the move is seen
        tl.fromTo(line.words, { y: rise }, { y: 0, duration: RISE_TIME, ease: 'power2.out' }, line.at * total);
      });
    },
  });
}

export function initInfoIntro() {
  if (!gsap || reduced()) return;
  const start = () => onPageEnter(() => {
    initRows();
    $$('.co_intro_copy, .co_intro_thesis').forEach(initBigText);
  });
  document.fonts?.ready ? document.fonts.ready.then(start) : start();
}
