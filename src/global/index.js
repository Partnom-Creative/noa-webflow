// Runs on every page of the site.
// Add site-wide behaviour here (nav, footer, analytics events, smooth scroll...).
// Bigger features: put them in their own file in this folder and import them.
import { ready } from '../lib/dom.js';
import './global.css';
import '../lib/gradient-reveal.css';
import './page-transition.css';
import { initPageTransition } from './page-transition.js';
import { initNavMenu } from './nav-menu.js';
import { initFooter } from './footer.js';

initPageTransition();

ready(() => {
  document.documentElement.classList.add('js-ready');

  // Nav ticker: the second half is always a copy of the first, so the loop has no jump and the
  // text only has to be edited once in Webflow. The movement itself is in global.css.
  document.querySelectorAll('.nav_ticker_track').forEach((track) => {
    const first = track.querySelector('[data-ticker-half="a"]');
    const second = track.querySelector('[data-ticker-half="b"]');
    if (first && second) second.replaceChildren(...first.cloneNode(true).childNodes);
  });

  initNavMenu();
  initFooter();

  // Gradient reveal on any [data-anm-reveal] element. Loaded here, not imported at the top: this file
  // runs from the <head>, before Webflow's GSAP exists.
  if (document.querySelector('[data-anm-reveal]')) {
    import('../lib/gradient-reveal.js').then((m) => m.initGradientReveals());
  }
});
