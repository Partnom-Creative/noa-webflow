// Story header on page load: date and article type come in with the site's text scramble, like the small lines
// on team profiles. The title's gradient wipe is the site-wide data-anm-reveal, set on it in the Designer.
// Both wait for a page transition to finish, when there is one (lib/page-enter.js).
import { $$ } from '../../lib/dom.js';
import { gsap } from '../../lib/gsap-global.js';
import { onPageEnter } from '../../lib/page-enter.js';
import { scramble } from '../../lib/scramble.js';

const DURATION = 0.8;
const DELAYS = [0.15, 0.25];

export function initStoryIntro() {
  const items = $$('[data-sy-meta="date"], [data-sy-meta="category"]');
  const show = (el) => { el.style.visibility = 'visible'; };
  if (!gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) { items.forEach(show); return; }
  onPageEnter(() => items.forEach((el, i) => {
    const text = el.textContent.trim();
    gsap.delayedCall(DELAYS[i], () => { scramble(el, text, { duration: DURATION }); show(el); });
  }));
}
