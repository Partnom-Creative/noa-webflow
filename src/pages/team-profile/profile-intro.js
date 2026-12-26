// Page-load and scroll text reveals for the team profile hero.
// Every line rises out of its own mask: 1s, power2.out, no overshoot.
//
//   [data-tp-title]   name, lines 0.1s apart, starts at 0
//   [data-tp-meta]    small lines (team group), start at 0.15s
//   [data-tp-tags]    small lines (role, LinkedIn), start at 0.25s
//   [data-tp-copy]    About / Quote, lines 0.05s apart, when the text reaches 75% of the viewport
//
// Below 992px the photo comes first, so the small lines wait until they reach 90% of the viewport.
// Reveals play once: scrolling back up never hides text again.
import { $$ } from '../../lib/dom.js';
import { gsap, ScrollTrigger, SplitText } from '../../lib/gsap-global.js';

const DURATION = 1;
const EASE = 'power2.out';

// Scroll position where the top of el reaches `line` (0.75 = 75% down the viewport). Text at the very
// end of a page may never get that high, so it plays at the bottom of the page instead.
// (ScrollTrigger's own clamp() only applies on a full refresh, which is too late here.)
function startAt(el, line) {
  const top = el.getBoundingClientRect().top + window.scrollY;
  // Negative = already in view on load, which plays right away (0 would wait for the first scroll).
  return Math.min(top - window.innerHeight * line, ScrollTrigger.maxScroll(window) - 2);
}

function reveal(el, { stagger = 0.1, delay = 0, start = null }) {
  gsap.set(el, { visibility: 'visible' });
  // autoSplit re-splits when fonts load or the width changes, and carries the animation over.
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'tp_line',
    autoSplit: true,
    onSplit: (self) => gsap.from(self.lines, {
      yPercent: 125,
      duration: DURATION,
      ease: EASE,
      stagger,
      delay,
      scrollTrigger: start ? { trigger: el, start: () => startAt(el, start), once: true } : undefined,
      onComplete: () => self.revert(),
    }),
  });
}

export async function initProfileIntro() {
  const all = $$('[data-tp-title], [data-tp-meta], [data-tp-tags], [data-tp-copy]');
  if (!all.length) return;
  if (!gsap || !SplitText || !ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    all.forEach((el) => { el.style.visibility = 'visible'; });
    return;
  }

  // Measure lines with the real fonts, but never hold the page back for a slow font.
  await Promise.race([document.fonts.ready, new Promise((r) => { setTimeout(r, 1200); })]);

  const stacked = matchMedia('(max-width: 991px)').matches;
  const small = stacked ? 0.9 : null;
  $$('[data-tp-title]').forEach((el) => reveal(el, { stagger: stacked ? 0.08 : 0.1, start: stacked ? 0.95 : null }));
  $$('[data-tp-meta]').forEach((el) => reveal(el, { delay: 0.15, start: small }));
  $$('[data-tp-tags]').forEach((el) => reveal(el, { delay: 0.25, start: small }));
  $$('[data-tp-copy]').forEach((el) => reveal(el, { stagger: 0.05, start: 0.75 }));
}
