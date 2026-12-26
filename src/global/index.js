// Runs on every page of the site.
// Add site-wide behaviour here (nav, footer, analytics events, smooth scroll...).
// Bigger features: put them in their own file in this folder and import them.
import { ready } from '../lib/dom.js';
import './global.css';
import '../lib/gradient-reveal.css';

ready(() => {
  document.documentElement.classList.add('js-ready');

  // Gradient reveal on any [data-anm-reveal] element. Loaded here, not imported at the top: this file
  // runs from the <head>, before Webflow's GSAP exists.
  if (document.querySelector('[data-anm-reveal]')) {
    import('../lib/gradient-reveal.js').then((m) => m.initGradientReveals());
  }
});
