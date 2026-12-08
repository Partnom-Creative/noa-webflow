// Runs only on the home page (see src/routes.js).
import './home.css';
import { ready } from '../../lib/dom.js';
import { initGooeyPreloader } from './gooey-preloader.js';

ready(() => {
  initGooeyPreloader();
});
