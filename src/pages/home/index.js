// Runs only on the home page (see src/routes.js).
// Order matters: gsap-global must come first so the sphere hero finds window.gsap.
import '../../lib/gsap-global.js';
import './home.css';
import { ready } from '../../lib/dom.js';
import { initGooeyPreloader } from './gooey-preloader.js';
import './sphere-hero.js'; // starts itself on DOM ready

ready(() => {
  initGooeyPreloader();
});
