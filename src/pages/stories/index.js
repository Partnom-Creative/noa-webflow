// Runs only on the Stories page, /stories (see src/routes.js).
import { ready } from '../../lib/dom.js';
import { heroWipe } from '../../lib/hero-wipe.js';
import { initFeaturedStories } from './featured.js';
import { initStoriesList } from './list.js';
import '../../lib/image-blur.css';
import '../portfolio/portfolio-list.css';
import './stories.css';
import './list.css';

ready(() => {
  initFeaturedStories();
  initStoriesList();
  heroWipe([document.querySelector('.sp_hero_title'), document.querySelector('.sp_hero_count')]); // after the count is filled in
});
