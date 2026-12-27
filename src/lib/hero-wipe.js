// Hero titles (About, Portfolio, Team, Stories): the site's gradient wipe (gradient-reveal), played once on load.
// The parts start one after another, so the sweep runs through the first and spreads into the next.
// Arriving through the page transition, it starts as the green hill clears the title; otherwise right away.
//   heroWipe([first, second])
import { gsap } from './gsap-global.js';
import { DEFAULTS, setSweep, toAngle } from './gradient-reveal.js';
import { onUncovered } from './page-enter.js';
import './hero-wipe.css';

const STAGGER = 0.5; // seconds between parts; the lead of one reaches its end about when the next begins

export function heroWipe(parts) {
  const els = parts.filter(Boolean);
  if (!els.length) return;
  const show = () => els.forEach((el) => el.setAttribute('data-hero-wipe-ready', ''));
  if (!gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(); return; }

  const boxes = els.map((el) => {
    const box = document.createElement('span');
    box.setAttribute('data-anm-reveal-part', '');
    box.append(...el.childNodes);
    el.append(box);
    return box;
  });
  show(); // the wipe itself keeps them invisible from here

  const play = () => boxes.forEach((box, i) => {
    setSweep(box, { angle: toAngle(DEFAULTS.dir), soft: DEFAULTS.soft, color: DEFAULTS.color });
    gsap.fromTo(box, { '--gr-p': 0 }, {
      '--gr-p': 1,
      duration: DEFAULTS.duration,
      delay: i * STAGGER,
      ease: DEFAULTS.ease,
      onComplete: () => box.setAttribute('data-anm-reveal-done', ''), // back to plain text
    });
  });
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  fonts.then(() => onUncovered(els[0], play));
}
