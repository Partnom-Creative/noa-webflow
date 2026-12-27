// Company page hero: how it comes in and how it scrolls. The layers and their styles are in Webflow (co_hero_*).
//   .co_hero_title     the company name comes in with the site's gradient wipe on load (lib/hero-wipe.js)
//   .co_hero_vertical  its vertical, on the line above the name: same wipe, at the same time,
//                      while its letters scramble and settle left to right behind the green edge (lib/scramble.js)
//   .co_hero_img       drifts down as the page scrolls, so it leaves more slowly than the page
//   .co_hero_contain   the name's row, moves up, so it leaves faster than the page
// The section crops the image, and the strip it leaves at the top is always already off screen.
import { $, $$ } from '../../lib/dom.js';
import { gsap, ScrollTrigger } from '../../lib/gsap-global.js';
import { DEFAULTS } from '../../lib/gradient-reveal.js';
import { heroWipe } from '../../lib/hero-wipe.js';
import { scramble } from '../../lib/scramble.js';

// How far each one travels while the hero scrolls away, as a share of the hero's height.
const IMAGE_DOWN = 0.3;
const TEXT_UP = 0.3;

// "The" and the vertical are two elements: each is timed by where it ends in the line, so they settle as one text.
function scrambleLabel(label) {
  if (!gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const parts = $$('.co_vertical_part', label).map((el) => ({ el, text: el.textContent }));
  const total = parts.reduce((n, p) => n + p.text.length, 0);
  let end = 0;
  parts.forEach(({ el, text }) => {
    end += text.length;
    scramble(el, text, { duration: DEFAULTS.duration * (0.3 + 0.7 * end / total) });
  });
}

export function initCompanyHero() {
  const hero = $('.co_hero_wrap');
  if (!hero) return;
  heroWipe([$('.co_hero_title', hero)]);
  const label = $('.co_hero_vertical', hero);
  if (label) heroWipe([label], () => scrambleLabel(label));

  if (!gsap || !ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const image = $('.co_hero_img:not(.w-dyn-bind-empty)', hero);
  const name = $('.co_hero_contain', hero);
  const tl = gsap.timeline({
    defaults: { ease: 'none', duration: 1 },
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
  });
  if (image) tl.to(image, { y: () => hero.offsetHeight * IMAGE_DOWN }, 0);
  if (name) tl.to(name, { y: () => -hero.offsetHeight * TEXT_UP }, 0);
}
