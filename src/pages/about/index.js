// Runs only on the About page (see src/routes.js).
import { ready } from '../../lib/dom.js';
import './about.css';
import { initAboutHero } from './about-hero.js';

ready(() => {
  document.querySelectorAll('[data-anm-about-hero]').forEach(initAboutHero);
});
