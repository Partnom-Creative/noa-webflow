// Runs on every page of the site.
// Add site-wide behaviour here (nav, footer, analytics events, smooth scroll...).
// Bigger features: put them in their own file in this folder and import them.
import { ready } from '../lib/dom.js';
import './global.css';

ready(() => {
  document.documentElement.classList.add('js-ready');
});
