// Company page, Portfolio Info section: how its text comes in.
//   .co_info_label, .co_info_value, .co_info_link_text   text scramble, one row after the other
//   .co_info_link                                        hovering or tabbing to it scrambles its text again
//   .co_intro_copy, .co_intro_thesis                     the big text: gradient wipe + rising lines (lib/big-text.js)
//
// Nothing here sets a colour, font or size: those live on the classes in Webflow.
// Text resets once it is back below the screen, so it plays again on the way down. Scrolled past, it stays.
import { $$ } from '../../lib/dom.js';
import { gsap } from '../../lib/gsap-global.js';
import { initBigText, watch } from '../../lib/big-text.js';
import { onPageEnter } from '../../lib/page-enter.js';
import { scramble } from '../../lib/scramble.js';

const SCRAMBLE = 0.7;
const ROW_STAGGER = 0.09;
const ROWS_AT = 85;        // plays when the row list reaches this far down the screen (%)

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  let entered = 0; // when the entrance is over: a hover before that would cut it short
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
      entered = gsap.ticker.time + SCRAMBLE + Math.max(...parts.map((p) => p.delay));
      stops = parts.map((p) => scramble(p.node, p.text, { duration: SCRAMBLE, delay: p.delay }));
      parts.forEach((p) => gsap.set(p.el, { visibility: 'visible', delay: p.delay }));
    },
  });

  $$('.co_info_link', list).forEach((link) => {
    const words = parts.filter((p) => link.contains(p.el));
    const run = () => {
      if (gsap.ticker.time < entered) return;
      settle();
      stops = words.map((p) => scramble(p.node, p.text));
    };
    link.addEventListener('mouseenter', run);
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) run(); });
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
