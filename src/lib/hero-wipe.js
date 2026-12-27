// Hero titles (About, Portfolio, Team, Stories, company pages): the site's gradient wipe (wipe.js), played once on load.
// The parts start one after another, so the sweep runs through the first and spreads into the next.
// Arriving through the page transition, it starts as the green hill clears the title; otherwise right away.
//   heroWipe([first, second], onStart)   onStart (optional) runs as the first sweep begins
import { onUncovered } from './page-enter.js';
import { createWipe } from './wipe.js';
import './hero-wipe.css';

const STAGGER = 0.5; // seconds between parts; the lead of one reaches its end about when the next begins

export function heroWipe(parts, onStart) {
  const els = parts.filter(Boolean);
  if (!els.length) return;
  const wipes = els.map((el) => createWipe(el));
  els.forEach((el) => el.setAttribute('data-hero-wipe-ready', '')); // the wipe itself keeps them invisible from here
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  fonts.then(() => onUncovered(els[0], () => {
    wipes.forEach((w, i) => w.show(i * STAGGER));
    onStart?.();
  }));
}
