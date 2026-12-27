// Page-load and scroll text reveals for the team profile hero.
// The name comes in with the site's gradient reveal (lib/gradient-reveal.js), the small lines under it
// with the site's text scramble (lib/scramble.js), and About / Quote with the company pages' big text effect
// (lib/big-text.js): a gradient wipe down the block while its lines rise.
//
//   [data-tp-title]   name, gradient reveal as soon as it is on screen
//   [data-tp-meta]    small lines (team group), scramble, start at 0.15s
//   [data-tp-tags]    small lines (role, LinkedIn), scramble, start at 0.25s
//   [data-tp-copy]    About / Quote, when the text reaches 75% of the viewport
//
// Any of these with data-anm-reveal set in the Designer gets the gradient reveal instead.
//
// Below 992px the photo comes first, so the small lines wait until they reach 90% of the viewport.
// Reveals play once. Only About / Quote reset, when they are back below the screen.
import { $$ } from '../../lib/dom.js';
import { gsap, ScrollTrigger } from '../../lib/gsap-global.js';
import { initBigText } from '../../lib/big-text.js';
import { initReveal } from '../../lib/gradient-reveal.js';
import { onPageEnter } from '../../lib/page-enter.js';
import { scramble } from '../../lib/scramble.js';

const SCRAMBLE = 0.8;

// Scroll position where the top of el reaches `line` (0.75 = 75% down the viewport). Text at the very
// end of a page may never get that high, so it plays at the bottom of the page instead.
// (ScrollTrigger's own clamp() only applies on a full refresh, which is too late here.)
function startAt(el, line) {
  const top = el.getBoundingClientRect().top + window.scrollY;
  // Negative = already in view on load, which plays right away (0 would wait for the first scroll).
  return Math.min(top - window.innerHeight * line, ScrollTrigger.maxScroll(window) - 2);
}

// Only the text scrambles: the LinkedIn arrow next to it stays still.
function scrambleIn(el, { delay = 0, start = null }) {
  const node = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
  const play = () => {
    if (node) scramble(node, node.textContent, { duration: SCRAMBLE, delay });
    gsap.set(el, { visibility: 'visible', delay });
  };
  if (start) ScrollTrigger.create({ trigger: el, start: () => startAt(el, start), once: true, onEnter: play });
  else play();
}

// The name sits near the bottom of the screen, below the reveal's usual start line (70), and plays once.
function revealName(el) {
  const defaults = { '': '', '-start': '95', '-once': 'true' };
  Object.entries(defaults).forEach(([key, value]) => {
    if (!el.hasAttribute(`data-anm-reveal${key}`)) el.setAttribute(`data-anm-reveal${key}`, value);
  });
  initReveal(el);
  el.style.visibility = 'visible';
}

export async function initProfileIntro() {
  const all = $$('[data-tp-title], [data-tp-meta], [data-tp-tags], [data-tp-copy]');
  if (!all.length) return;
  if (!gsap || !ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    all.forEach((el) => { el.style.visibility = 'visible'; });
    return;
  }

  const rises = (el) => !el.hasAttribute('data-anm-reveal');
  all.forEach((el) => { if (!rises(el)) el.style.visibility = 'visible'; }); // gradient-reveal.css hides these

  // Measure lines with the real fonts, but never hold the page back for a slow font.
  await Promise.race([document.fonts.ready, new Promise((r) => { setTimeout(r, 1200); })]);
  await new Promise((r) => { onPageEnter(r); }); // under the page transition: wait until the page shows

  const stacked = matchMedia('(max-width: 991px)').matches;
  const small = stacked ? 0.9 : null;
  $$('[data-tp-title]').forEach(revealName);
  $$('[data-tp-meta]').filter(rises).forEach((el) => scrambleIn(el, { delay: 0.15, start: small }));
  $$('[data-tp-tags]').filter(rises).forEach((el) => scrambleIn(el, { delay: 0.25, start: small }));
  $$('[data-tp-copy]').filter(rises).forEach(initBigText);
}
