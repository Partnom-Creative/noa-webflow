// Runs only on the home page (see src/routes.js).
import './home.css';
import { ready } from '../../lib/dom.js';
import { initGooeyPreloader } from './gooey-preloader.js';
import './column-gallery.css';
import { initColumnGalleries } from './column-gallery.js';

ready(() => {
  initGooeyPreloader();
  initColumnGalleries();
});
